module.exports = {
    PORT: 3000,
  
    QOS: {
      API_KEY: '你的key',
      WS_URL: 'wss://api.qos.hk/ws',
      HEARTBEAT_INTERVAL: 25000,
    },
  
    KT_MAP: {
      '1m': 1,
      '5m': 5,
      '15m': 15,
      '30m': 30,
      '1h': 60,
      '2h': 120,
      '4h': 240,
    },
  
    DEFAULT_SYMBOL: 'BTCUSDT',
    DEFAULT_INTERVAL: '1m',
  };