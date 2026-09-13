const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');
const config = require('./server/config');

// ========== 配置 ==========
const PORT = 3000;
const QOS_API_KEY = encodeURIComponent(config.QOS.API_KEY);  // 从 qos.hk 注册获取
const QOS_WS = config.QOS.WS_URL;

// 周期名称 -> QOS kt 整数（2.1节）
const KT_MAP = {
  '1m': 1,
  '5m': 5,
  '15m': 15,
  '30m': 30,
  '1h': 60,
  '2h': 120,
  '4h': 240,
};
// ==========================

const server = http.createServer((req, res) => {
  let filePath = req.url === '/' ? '/index.html' : req.url;
  filePath = path.join(__dirname, 'public', filePath);
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not Found'); return; }
    const ext = path.extname(filePath);
    const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript' }[ext] || 'text/plain';
    res.writeHead(200, { 'Content-Type': mime + '; charset=utf-8' });
    res.end(data);
  });
});

const wss = new WebSocket.Server({ server });

wss.on('connection', (browserWs) => {
  console.log('[Browser] 已连接');
  let qosWs = null;
  let heartbeatTimer = null;

  browserWs.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch (e) { return; }

    if (msg.type === 'subscribe') {
      const { symbol, interval } = msg;

      // 清理旧连接和心跳
      if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
      if (qosWs) {
        const state = qosWs.readyState;
        if (state === WebSocket.OPEN || state === WebSocket.CLOSING) {
          try { qosWs.close(); } catch (e) {}
        }
        qosWs = null;
      }

      // 认证：URL 参数传 key（5.0.1 节）
      const url = `${QOS_WS}?key=${encodeURIComponent(QOS_API_KEY)}`;
      console.log(`[QOS] 连接中...`);
      qosWs = new WebSocket(url);

      qosWs.on('open', () => {
        console.log(`[QOS] 已连接，订阅 ${symbol} ${interval}`);

        // 订阅 K 线（5.5 节）
        // 品种编码格式 CF:BTCUSDT（4.2 节）
        const kt = KT_MAP[interval] || 1;
        const code = symbol.toUpperCase().includes(':') ? symbol.toUpperCase() : `CF:${symbol.toUpperCase()}`;

        qosWs.send(JSON.stringify({
          type: 'K',
          codes: [code],
          kt: kt,
          reqid: 1,
        }));

        // 心跳：每 25 秒发一次（5.1 节，要求 10-30 秒）
        heartbeatTimer = setInterval(() => {
          if (qosWs && qosWs.readyState === WebSocket.OPEN) {
            qosWs.send(JSON.stringify({ type: 'H' }));
          }
        }, 25000);

        browserWs.send(JSON.stringify({ type: 'status', status: 'connected' }));
      });

      qosWs.on('message', (raw) => {
        let data;
        try { data = JSON.parse(raw.toString()); } catch (e) { return; }

        // 心跳响应
        if (data.type === 'H') {
          console.log('[QOS] 心跳 OK');
          return;
        }

        // 订阅确认
        if (data.type === 'K' && data.msg) {
          console.log(`[QOS] 订阅响应: ${data.msg}`);
          if (data.msg !== 'OK') {
            browserWs.send(JSON.stringify({ type: 'status', status: 'error', message: data.msg }));
          }
          return;
        }

        // K 线数据推送（5.5.6/5.5.7 节）
        if (data.tp === 'K') {
          browserWs.send(JSON.stringify({
            type: 'kline',
            time: data.ts * 1000,   // 秒转毫秒
            close: parseFloat(data.cl),  // 收盘价字段是 cl
          }));
        }
      });

      qosWs.on('error', (err) => {
        console.log(`[QOS] 错误: ${err.message}`);
        browserWs.send(JSON.stringify({ type: 'status', status: 'error', message: err.message }));
      });

      qosWs.on('close', () => {
        console.log('[QOS] 连接关闭');
        if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
        browserWs.send(JSON.stringify({ type: 'status', status: 'closed' }));
      });
    }
  });

  browserWs.on('close', () => {
    console.log('[Browser] 已断开');
    if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
    if (qosWs) {
      const state = qosWs.readyState;
      if (state === WebSocket.OPEN || state === WebSocket.CLOSING) {
        try { qosWs.close(); } catch (e) {}
      }
    }
  });
});

server.listen(PORT, () => {
  console.log(`服务已启动: http://localhost:${PORT}`);
});