
---

### D:\github\binance-monitor\docs\CONFIGURATION.md

```markdown
# 配置说明

所有后端配置集中在 `server/config.js`。

## 配置项

### PORT

- 类型：number
- 默认：3000
- 说明：HTTP 和 WebSocket 服务监听的端口

```javascript
PORT: 3000,
```

如果 3000 端口被占用，改成其他值，如 3001。

QOS.API_KEY
类型：string

必填

说明：QOS 行情 API 的 Key

javascript
QOS: {
  API_KEY: 'your_qos_key',
}
从 https://qos.hk 注册获取。

QOS.WS_URL
类型：string

默认：wss://api.qos.hk/ws

说明：QOS WebSocket 地址

一般不需要改。

QOS.HEARTBEAT_INTERVAL
类型：number

默认：25000（毫秒）

说明：心跳发送间隔

QOS 要求 10-30 秒发一次。默认 25 秒，在安全范围内。

KT_MAP
类型：object

说明：周期名称到 QOS kt 整数的映射

javascript
KT_MAP: {
  '1m': 1,
  '5m': 5,
  '15m': 15,
  '30m': 30,
  '1h': 60,
  '2h': 120,
  '4h': 240,
}
添加新周期时，需要同时在 public/index.html 的下拉框添加对应选项。

DEFAULT_SYMBOL
类型：string

默认：BTCUSDT

说明：默认交易品种

DEFAULT_INTERVAL
类型：string

默认：1m

说明：默认周期

前端配置
前端配置目前硬编码在 public/js/ws-client.js：

javascript
currentSymbol: 'BTCUSDT',
currentInterval: '1m',
如果需要修改默认值，改这里。同时建议同步修改 public/index.html 里输入框的 value。

使用环境变量（推荐）
生产环境建议用环境变量，避免 Key 泄露。

修改 server/config.js：

javascript
module.exports = {
  PORT: process.env.PORT || 3000,
  QOS: {
    API_KEY: process.env.QOS_API_KEY || '',
    WS_URL: process.env.QOS_WS_URL || 'wss://api.qos.hk/ws',
    HEARTBEAT_INTERVAL: 25000,
  },
  // ...
};
启动：

bash
# Linux/macOS
export QOS_API_KEY=your_key
export PORT=8080
npm start

# Windows CMD
set QOS_API_KEY=your_key
set PORT=8080
npm start

# Windows PowerShell
$env:QOS_API_KEY="your_key"
$env:PORT="8080"
npm start