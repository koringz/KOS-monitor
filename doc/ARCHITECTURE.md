
---

### D:\github\binance-monitor\docs\ARCHITECTURE.md

```markdown
# 架构设计

## 整体架构

┌─────────────┐ WebSocket ┌─────────────┐ WebSocket ┌─────────────┐
│ 浏览器 │ ◄────────────────► │ Node 后端 │ ◄────────────────► │ QOS API │
│ (前端) │ ws://localhost │ (server) │ wss://api.qos.hk │ (数据源) │
└─────────────┘ └─────────────┘ └─────────────┘

## 分层设计

### 后端分层

| 文件 | 职责 |
|------|------|
| `server/index.js` | 启动入口，组装 HTTP 和 WebSocket 服务 |
| `server/config.js` | 集中配置（端口、Key、周期映射） |
| `server/http-server.js` | 静态文件服务 |
| `server/ws-server.js` | 浏览器 WebSocket 连接管理 |
| `server/qos-client.js` | QOS 连接封装（订阅、心跳、数据解析） |
| `server/utils/logger.js` | 日志工具 |

**设计原则**：

- 每个模块只负责一件事
- `qos-client.js` 封装所有 QOS 协议细节，其他模块不直接接触 QOS 格式
- `ws-server.js` 只做转发，不做业务逻辑

### 前端分层

| 文件 | 职责 |
|------|------|
| `public/js/main.js` | 入口，初始化和事件绑定 |
| `public/js/ui.js` | DOM 引用和全局状态 |
| `public/js/chart.js` | Canvas 走势图绘制 |
| `public/js/alert.js` | 价格提醒逻辑 |
| `public/js/ws-client.js` | 浏览器端 WebSocket 封装 |

**设计原则**：

- `ui.js` 是唯一持有 DOM 引用的模块
- `chart.js` 只管画图，不关心数据来源
- `alert.js` 只管提醒逻辑
- `ws-client.js` 只管通信，收到数据后分发给 chart 和 alert

## 数据流
QOS 推送 K 线
↓
qos-client.js 解析
↓
ws-server.js 转发
↓
浏览器 ws-client.js 接收
↓
┌───────────────┬───────────────┐
│ chart.js │ alert.js │
│ 更新走势图 │ 检查价格提醒 │
└───────────────┴───────────────┘
↓
ui.js 更新状态面板



## 关键设计决策

### 为什么用 Node 后端中转，而不是浏览器直连 QOS？

1. **认证安全**：QOS Key 不暴露在前端
2. **跨域限制**：浏览器直连 QOS 可能被跨域策略拦截
3. **协议转换**：后端可以把 QOS 格式转成前端易用的格式
4. **连接复用**：多个浏览器标签可共享一个 QOS 连接（当前是每浏览器独立连接）

### 为什么用 Canvas 而不是图表库？

1. **零依赖**：不引入 ECharts/Chart.js 等库，减小体积
2. **实时性好**：Canvas 直接绘制，适合高频更新
3. **可控性强**：完全掌控绘制逻辑，方便定制

### 心跳机制

QOS 要求每 10-30 秒发送一次心跳 `{"type":"H"}`，否则连接会被断开。心跳在 `qos-client.js` 中通过 `setInterval` 实现，间隔 25 秒。