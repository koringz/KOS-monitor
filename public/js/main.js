const INTERVAL_MINUTES = {
  '1m': 1, '5m': 5, '15m': 15, '30m': 30,
  '1h': 60, '2h': 120, '4h': 240,
  '1d': 1440, '1w': 10080, '1M': 43200,
};

const KT_MAP = {
  '1m': 1, '5m': 5, '15m': 15, '30m': 30,
  '1h': 60, '2h': 120, '4h': 240,
  '1d': 1001, '1w': 1007, '1M': 1030,
};

// 用 REST 预拉历史 K 线
async function preloadHistory(symbol, interval) {
  const code = symbol.toUpperCase().includes(':') ? symbol.toUpperCase() : `CF:${symbol.toUpperCase()}`;
  const kt = KT_MAP[interval] || 1;

  try {
    const resp = await fetch('/api/kline', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kline_reqs: [{
          c: code,
          co: 80,       // 拉 80 根
          a: 0,
          kt: kt,
        }],
      }),
    });
    const data = await resp.json();

    if (data.msg === 'OK' && data.data && data.data.length) {
      const item = data.data[0];
      if (item.k && item.k.length) {
        const bars = item.k.map((bar) => ({
          time: bar.ts * 1000,
          open: parseFloat(bar.o),
          high: parseFloat(bar.h),
          low: parseFloat(bar.l),
          close: parseFloat(bar.cl),
          volume: parseFloat(bar.v),
        }));
        // 按时间排序，从旧到新
        bars.sort((a, b) => a.time - b.time);
        Chart.preload(bars);
        UI.addLog(`已预加载 ${bars.length} 根历史 K 线`);
      }
    }
  } catch (e) {
    UI.addLog(`预加载失败: ${e.message}`);
  }
}

UI.el.startBtn.addEventListener('click', () => {
  const symbol = UI.el.symbol.value.trim().toUpperCase();
  const interval = UI.el.interval.value;
  WsClient.currentSymbol = symbol;
  WsClient.currentInterval = interval;
  Chart.setInterval(interval, INTERVAL_MINUTES[interval] || 1);
  Chart.clear();
  preloadHistory(symbol, interval);   // 先拉历史
  WsClient.subscribe(symbol, interval); // 再订阅实时
});

// 初始化
SignalPanel.init();
Chart.init(UI.el.canvas);
Alert.init();
AlertPanel.init();
Chart.setInterval('1m', 1);
UI.addLog('就绪，正在连接...');
WsClient.connect();

// 首次连接后预加载
setTimeout(() => {
  preloadHistory(WsClient.currentSymbol, WsClient.currentInterval);
}, 500);


// Chart.init(UI.el.canvas);
// Alert.init();
// AlertPanel.init();   // 新增

// const INTERVAL_MINUTES = {
//   '1m': 1,
//   '5m': 5,
//   '15m': 15,
//   '30m': 30,
//   '1h': 60,
//   '2h': 120,
//   '4h': 240,
// };

// UI.el.startBtn.addEventListener('click', () => {
//   const symbol = UI.el.symbol.value.trim().toUpperCase();
//   const interval = UI.el.interval.value;
//   WsClient.currentSymbol = symbol;
//   WsClient.currentInterval = interval;
//   Chart.setInterval(INTERVAL_MINUTES[interval] || 1);
//   Chart.clear();
//   WsClient.subscribe(symbol, interval);
// });

// // 初始化默认周期
// Chart.setInterval(1);

// UI.addLog('就绪，正在连接...');
// WsClient.connect();