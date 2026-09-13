
---

### D:\github\binance-monitor\docs\TROUBLESHOOTING.md

```markdown
# 故障排查

## 启动问题

### `Error: Cannot find module 'ws'`

**原因**：依赖未安装。

**解决**：

```bash
npm install
```

Error: listen EADDRINUSE: address already in use :::3000
原因：3000 端口被占用。

解决：

查找占用进程：

bash
# Windows
netstat -ano | findstr :3000

# Linux/macOS
lsof -i :3000
改端口：编辑 server/config.js，把 PORT 改成 3001。

Error: Cannot find module 'node:process'
原因：Node 版本太旧（低于 14.18.0）。

解决：升级 Node 到 18 或更高版本。

bash
node -v
# 如果低于 v14.18.0，去 https://nodejs.org 下载新版
连接问题
浏览器打开 http://localhost:3000 显示 Not Found
原因：public/index.html 不存在或路径不对。

解决：确认目录结构：

text
D:\github\binance-monitor\
├── server\
└── public\
    └── index.html
页面打开但一直显示"等待数据..."
排查步骤：

看终端输出，是否有 [QOS] 连接中... 和 [QOS] 订阅响应: OK

如果卡在"连接中"，检查网络能否访问 api.qos.hk

如果显示"订阅响应: 非 OK"，检查 Key 是否有效、品种编码是否正确

按 F12 打开浏览器 Console，看有无错误

[QOS] 连接关闭 频繁出现
可能原因：

心跳没发：检查 qos-client.js 的 startHeartbeat 是否被调用

Key 无效：QOS 返回错误后断开

订阅格式错误：检查 subscribe() 发送的 JSON 是否符合文档 5.5 节

超过限制：默认 10 个产品、1 个连接，检查是否超限

WebSocket was closed before the connection was established
原因：连接还在 CONNECTING 状态时调用了 close()。

解决：在 close() 前判断状态：

javascript
const state = this.ws.readyState;
if (state === WebSocket.OPEN || state === WebSocket.CLOSING) {
  this.ws.close();
}
本项目 qos-client.js 已经处理了这个问题。

数据问题
价格不更新
排查：

终端是否持续打印 [QOS] 心跳 OK？如果没有，心跳可能没发

是否收到 tp: "K" 的推送？在 handleMessage 里加日志确认

浏览器 Network → WS 是否能看到帧？

价格显示为 NaN
原因：parseFloat(data.cl) 失败，说明 cl 字段不是数字。

排查：打印原始数据：

javascript
console.log('QOS raw:', raw.toString());
图表不刷新
排查：

Chart.addPoint 是否被调用？在函数开头加日志

Chart.draw 是否报错？看 Console

canvas 尺寸是否为 0？检查 CSS 和 resize()

性能问题
页面卡顿
原因：数据点太多，Canvas 重绘频繁。

解决：

减小 MAX_POINTS（chart.js）

降低更新频率（QOS 推送频率是固定的，可以在前端节流）

内存占用高
原因：klines 数组无限增长。

解决：本项目已经用 MAX_POINTS 限制，确认 shift() 逻辑生效。

网络问题
国内能访问 QOS 吗？
可以。QOS 是国内服务，api.qos.hk 可直连，不需要代理。

公司网络连不上
可能原因：公司防火墙拦截了 WebSocket。

解决：

确认能访问 https://api.qos.hk

如果 HTTPS 能通但 WSS 不通，可能需要联系 IT 放行

用手机热点测试，排除公司网络问题

日志分析
正常日志
text
[10:30:00] [Server] 服务已启动: http://localhost:3000
[10:30:05] [Browser] 已连接
[10:30:05] [QOS] 连接中...
[10:30:06] [QOS] 已连接，订阅 BTCUSDT 1m
[10:30:06] [QOS] 订阅响应: OK
[10:30:31] [QOS] 心跳 OK
[10:31:01] [QOS] 心跳 OK
异常日志
日志	含义	处理
[QOS] 错误: ...	连接错误	检查网络和 Key
[QOS] 订阅响应: 非OK	订阅失败	检查品种编码和 kt 值
[QOS] 连接关闭 频繁	连接不稳定	检查心跳和网络
[Browser] 已断开 频繁	浏览器连接不稳定	检查浏览器代理设置