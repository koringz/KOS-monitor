
---

### D:\github\binance-monitor\docs\DEVELOPMENT.md

```markdown
# 开发指南

## 环境要求

- Node.js >= 14.18.0（推荐 18+）
- npm >= 6

## 本地开发

### 

1. 克隆项目

```bash
cd D:\github\binance-monitor
```

2. 安装依赖

npm install

3. 配置
编辑 server/config.js，填入 QOS Key：

QOS: {
  API_KEY: '你的QOS_KEY',
  // ...
}

4. 启动

npm start

5. 开发模式（可选）

如果需要自动重启，可以安装 nodemon：

bash
npm install -g nodemon
nodemon server/index.js

## 代码规范

### 命名
文件名：小写 + 连字符，如 qos-client.js

类名：大驼峰，如 QosClient

函数/变量：小驼峰，如 normalizeCode

常量：大写下划线，如 MAX_POINTS

### 模块划分原则
一个文件只做一件事

通过 module.exports 导出，避免全局变量

前端用全局对象组织模块（UI、Chart、Alert、WsClient）

### 注释
复杂逻辑加注释说明"为什么"，不是"做什么"

协议相关的代码标注文档章节，如 // 文档 5.5 节

### 常见开发任务
### 添加新的 K 线周期
编辑 server/config.js，在 KT_MAP 添加映射：

javascript
KT_MAP: {
  '1m': 1,
  // 添加新周期
  '1d': 1001,
}
编辑 public/index.html，在下拉框添加选项：

html
<option value="1d">1d</option>

### 添加新的交易品种
前端输入框直接改即可，后端会自动加 CF: 前缀。如果要支持其他市场（如美股），需要修改 qos-client.js 的 normalizeCode 方法。

### 添加新的提醒方式
编辑 public/js/alert.js 的 beep() 方法，或新增方法在 check() 中调用。例如发送浏览器通知：

javascript
if (Notification.permission === 'granted') {
  new Notification('价格提醒', { body: msg });
}
### 添加新的数据频道（成交明细）
在 qos-client.js 添加订阅方法：

javascript
subscribeTrade() {
  this.ws.send(JSON.stringify({
    type: 'T',
    codes: [this.normalizeCode(this.symbol)],
    reqid: this.reqid++,
  }));
}
在 handleMessage 处理 tp === 'T' 的数据

在 ws-server.js 添加转发逻辑

在 ws-client.js 处理新消息类型

调试技巧
查看 QOS 原始消息
在 qos-client.js 的 handleMessage 开头加：

javascript
console.log('QOS raw:', raw.toString());
查看前端收到的消息
在 ws-client.js 的 onmessage 开头加：

javascript
console.log('WS msg:', msg);
### 浏览器调试
按 F12 打开开发者工具：

Console：查看日志和错误

Network → WS：查看 WebSocket 帧

Application → Local Storage：查看本地存储