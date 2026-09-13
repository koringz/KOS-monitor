const WebSocket = require('ws');
const config = require('./config');
const logger = require('./utils/logger');

class QosClient {
  constructor({ symbol, interval, onKline, onStatus }) {
    this.symbol = symbol;
    this.interval = interval;
    this.onKline = onKline || (() => {});
    this.onStatus = onStatus || (() => {});
    this.ws = null;
    this.heartbeatTimer = null;
    this.reqid = 1;
    this.closed = false;
  }

  normalizeCode(symbol) {
    const s = symbol.toUpperCase();
    return s.includes(':') ? s : `CF:${s}`;
  }

  connect() {
    if (this.closed) return;

    const url = `${config.QOS.WS_URL}?key=${encodeURIComponent(config.QOS.API_KEY)}`;
    logger.info('QOS', '连接中...');
    this.ws = new WebSocket(url);

    this.ws.on('open', () => {
      if (this.closed) return;
      logger.info('QOS', `已连接，订阅 ${this.symbol} ${this.interval}`);
      this.subscribe();
      this.startHeartbeat();
      this.onStatus('connected');
    });

    this.ws.on('message', (raw) => {
      if (this.closed) return;
      this.handleMessage(raw);
    });

    this.ws.on('error', (err) => {
      if (this.closed) return;
      logger.error('QOS', `错误: ${err.message}`);
      this.onStatus('error', err.message);
    });

    this.ws.on('close', () => {
      if (this.closed) return;
      logger.info('QOS', '连接关闭');
      this.stopHeartbeat();
      this.onStatus('closed');
    });
  }

  subscribe() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      logger.error('QOS', '订阅失败：连接未就绪');
      return;
    }
    const kt = config.KT_MAP[this.interval] || 1;
    const code = this.normalizeCode(this.symbol);
    this.ws.send(JSON.stringify({
      type: 'K',
      codes: [code],
      kt: kt,
      reqid: this.reqid++,
    }));
  }

  startHeartbeat() {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'H' }));
      }
    }, config.QOS.HEARTBEAT_INTERVAL);
  }

  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  handleMessage(raw) {
    let data;
    try { data = JSON.parse(raw.toString()); } catch (e) { return; }

    if (data.type === 'H') {
      logger.info('QOS', '心跳 OK');
      return;
    }

    if (data.type === 'K' && data.msg) {
      logger.info('QOS', `订阅响应: ${data.msg}`);
      if (data.msg !== 'OK') this.onStatus('error', data.msg);
      return;
    }

    if (data.tp === 'K') {
      this.onKline({
        time: data.ts * 1000,
        open: parseFloat(data.o),
        high: parseFloat(data.h),
        low: parseFloat(data.l),
        close: parseFloat(data.cl),
        volume: parseFloat(data.v),
      });
    }
  }

  close() {
    this.closed = true;
    this.stopHeartbeat();
    if (this.ws) {
      const state = this.ws.readyState;
      if (state === WebSocket.OPEN || state === WebSocket.CLOSING) {
        try { this.ws.close(); } catch (e) {}
      }
      this.ws = null;
    }
  }
}

module.exports = QosClient;