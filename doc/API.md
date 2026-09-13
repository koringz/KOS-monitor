# 接口文档

## 一、前端 ↔ 后端 WebSocket 协议

连接地址：`ws://localhost:3000`

### 1. 前端 → 后端：订阅

```json
{
  "type": "subscribe",
  "symbol": "BTCUSDT",
  "interval": "1m"
}

字段	类型	说明
type	string	固定为 subscribe
symbol	string	交易品种，如 BTCUSDT
interval	string	周期，如 1m、5m、1h


2. 后端 → 前端：K 线数据

{
  "type": "kline",
  "time": 1741910400000,
  "close": 83504.10
}

字段	类型	说明
type	string	固定为 kline
time	number	时间戳（毫秒）
close	number	收盘价

3. 后端 → 前端：状态变化
{
  "type": "status",
  "status": "connected",
  "message": ""
}
status 值	说明
connected	已连接 QOS
closed	QOS 连接断开
error	发生错误，message 含错误信息

二、后端 ↔ QOS WebSocket 协议
连接地址：wss://api.qos.hk/ws?key=YOUR_KEY

1. 心跳
发送：
{ "type": "H" }
响应：

json
{
  "type": "H",
  "msg": "OK",
  "time": 1742046368
}
要求每 10-30 秒发一次。

2. 订阅 K 线
发送：

json
{
  "type": "K",
  "codes": ["CF:BTCUSDT"],
  "kt": 1,
  "reqid": 1
}
字段	类型	说明
type	string	固定为 K
codes	array	品种列表，加密货币用 CF: 前缀
kt	integer	K 线类型，见下表
reqid	integer	请求 ID，服务端原值返回
K 线类型（kt）：

周期	kt 值
1m	1
5m	5
15m	15
30m	30
1h	60
2h	120
4h	240
日	1001
周	1007
月	1030
订阅确认：

json
{
  "type": "K",
  "msg": "OK",
  "time": 1731650860,
  "reqid": 1
}
3. K 线数据推送
json
{
  "tp": "K",
  "c": "CF:BTCUSDT",
  "o": "81085.50",
  "cl": "83504.10",
  "h": "83856.00",
  "l": "80772.00",
  "v": "103162.630",
  "ts": 1741910400,
  "kt": 1001
}
字段	类型	说明
tp	string	固定为 K
c	string	品种代码
o	string	开盘价
cl	string	收盘价
h	string	最高价
l	string	最低价
v	string	成交量
ts	integer	时间戳（秒）
kt	integer	K 线类型
三、品种编码规则
市场	前缀	示例
加密货币永续合约	CF:	CF:BTCUSDT
美股	US:	US:AAPL
港股	HK:	HK:700
A 股沪市	SH:	SH:600519
A 股深市	SZ:	SZ:000001
外汇	FX:	FX:USDJPY
指数	IX:	IX:JPN225
大宗商品	CM:	CM:XAUUSD
本项目默认使用加密货币，输入 BTCUSDT 会自动转成 CF:BTCUSDT。

四、QOS REST API（备用）
基础 URL：https://api.qos.hk

所有请求为 POST，认证方式为 URL 参数或请求头加 key 字段。

获取 K 线
地址：/kline

请求体：

json
{
  "kline_reqs": [
    {
      "c": "CF:BTCUSDT",
      "co": 100,
      "a": 0,
      "kt": 1
    }
  ]
}
字段	说明
c	品种代码
co	请求根数
a	复权类型，0 不复权，1 前复权
kt	K 线类型
获取快照
地址：/snapshot

请求体：

json
{
  "codes": ["CF:BTCUSDT"]
}
响应含当前价 lp、开盘 o、最高 h、最低 l、成交量 v 等。