const path = require('path');
const https = require('https');
const config = require('./config');
const createHttpServer = require('./http-server');
const setupWsServer = require('./ws-server');
const logger = require('./utils/logger');

const publicDir = path.join(__dirname, '..', 'public');
const server = createHttpServer(publicDir);

// 拦截 /api/kline，代理到 QOS REST
const originalListeners = server.listeners('request').slice();
server.removeAllListeners('request');
server.on('request', (req, res) => {
  if (req.url.startsWith('/api/kline') && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      const options = {
        hostname: 'api.qos.hk',
        path: '/kline',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'key': config.QOS.API_KEY,
        },
      };
      const proxyReq = https.request(options, (proxyRes) => {
        res.writeHead(proxyRes.statusCode, {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        });
        proxyRes.pipe(res);
      });
      proxyReq.on('error', (err) => {
        res.writeHead(500);
        res.end(JSON.stringify({ error: err.message }));
      });
      proxyReq.write(body);
      proxyReq.end();
    });
    return;
  }
  originalListeners.forEach((fn) => fn(req, res));
});

setupWsServer(server);

server.listen(config.PORT, () => {
  logger.info('Server', `服务已启动: http://localhost:${config.PORT}`);
});