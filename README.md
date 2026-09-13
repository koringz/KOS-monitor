# QOS 实时监控

基于 QOS 行情 API 的实时价格监控工具，支持走势图展示、价格提醒、多周期切换。

## 特性

- 实时 K 线数据推送（QOS WebSocket）
- Canvas 绘制的实时走势图
- 目标价格提醒（向上突破 / 向下跌破）
- 多周期切换（1m / 5m / 15m / 30m / 1h / 2h / 4h）
- 国内直连，无需代理
- 前后端分离，模块化架构

## 快速开始

```bash
# 安装依赖
npm install

# 修改配置（填入你的 QOS Key）
# 编辑 server/config.js

# 启动
npm start