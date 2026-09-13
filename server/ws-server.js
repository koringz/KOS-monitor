const WebSocket = require('ws');
const QosClient = require('./qos-client');
const AlertEngine = require('./alert-engine');
const SignalEngine = require('./signal-engine');
const logger = require('./utils/logger');

function setupWsServer(server) {
  const wss = new WebSocket.Server({ server });

  wss.on('connection', (browserWs) => {
    logger.info('Browser', '已连接');
    let qos = null;

    const alertEngine = new AlertEngine({
      windowSize: 30,
      zScoreThreshold: 2.5,
      changePercentThreshold: 1.0,
      changeWindow: 5,
      volumeSpikeRatio: 3.0,
      cooldownMs: 60000,
      onAlert: (alert) => {
        if (browserWs.readyState !== WebSocket.OPEN) return;
        browserWs.send(JSON.stringify({ type: 'alert', alert }));
      },
    });

    const signalEngine = new SignalEngine({
      signalCooldown: 60000,
      onSignal: (signal) => {
        if (browserWs.readyState !== WebSocket.OPEN) return;
        browserWs.send(JSON.stringify({ type: 'signal', signal }));
      },
    });

    browserWs.on('message', (raw) => {
      let msg;
      try { msg = JSON.parse(raw); } catch (e) { return; }

      if (msg.type === 'subscribe') {
        const { symbol, interval } = msg;

        if (qos) {
          qos.close();
          qos = null;
        }
        alertEngine.reset();
        signalEngine.reset();
        signalEngine.intervalName = interval;

        qos = new QosClient({
          symbol,
          interval,
          onKline: (k) => {
            if (browserWs.readyState !== WebSocket.OPEN) return;

            browserWs.send(JSON.stringify({
              type: 'kline',
              time: k.time,
              open: k.open,
              high: k.high,
              low: k.low,
              close: k.close,
              volume: k.volume,
            }));

            alertEngine.push(k);
            signalEngine.push(k);
          },
          onStatus: (status, message) => {
            if (browserWs.readyState !== WebSocket.OPEN) return;
            browserWs.send(JSON.stringify({ type: 'status', status, message }));
          },
        });
        qos.connect();
      }
    });

    browserWs.on('close', () => {
      logger.info('Browser', '已断开');
      if (qos) {
        qos.close();
        qos = null;
      }
    });
  });
}

module.exports = setupWsServer;