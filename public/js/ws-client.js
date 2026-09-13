const WsClient = {
  ws: null,
  reconnectTimer: null,
  currentSymbol: 'BTCUSDT',
  currentInterval: '1m',

  connect() {
    if (this.ws) {
      this.ws.onclose = this.ws.onmessage = this.ws.onerror = null;
      try { this.ws.close(); } catch (e) {}
    }

    this.ws = new WebSocket(`ws://${location.host}`);

    this.ws.onopen = () => {
      UI.addLog('已连接后端');
      this.subscribe(this.currentSymbol, this.currentInterval);
    };

    this.ws.onmessage = (event) => {
      let msg;
      try { msg = JSON.parse(event.data); } catch (e) { return; }

      if (msg.type === 'status') {
        this.handleStatus(msg);
      } else if (msg.type === 'kline') {
        this.handleKline(msg);
      } else if (msg.type === 'alert') {
        this.handleAlert(msg.alert);
      } else if (msg.type === 'signal') {
        this.handleSignal(msg.signal);
      }
    };

    this.ws.onclose = () => {
      UI.addLog('后端连接断开，3秒后重连');
      if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
      this.reconnectTimer = setTimeout(() => this.connect(), 3000);
    };
  },

  subscribe(symbol, interval) {
    if (this.ws && this.ws.readyState === 1) {
      this.ws.send(JSON.stringify({ type: 'subscribe', symbol, interval }));
      UI.addLog(`订阅 ${symbol} ${interval}`);
    }
  },

  handleStatus(msg) {
    if (msg.status === 'connected') {
      UI.setWsStatus('已连接', '#3fb950');
    } else if (msg.status === 'closed') {
      UI.setWsStatus('已断开', '#f85149');
      UI.addLog('QOS 连接断开');
    } else if (msg.status === 'error') {
      UI.setWsStatus('错误', '#f85149');
      UI.addLog(`错误: ${msg.message}`);
    }
  },

  handleAlert(alert) {
    AlertPanel.push(alert);
    AlertPanel.beep(alert.level);
  },
  
  handleSignal(signal) {
    SignalPanel.update(signal);
    if (signal.level === 'danger') {
      AlertPanel.beep('danger');
    }
  },
  handleKline(msg) {
    const prevClose = UI.state.lastClose;
    UI.state.lastClose = msg.close;

    UI.el.lastPrice.textContent = msg.close.toFixed(2);
    if (prevClose !== null && prevClose !== 0) {
      const pct = ((msg.close - prevClose) / prevClose) * 100;
      const color = pct >= 0 ? '#26a69a' : '#ef5350';
      UI.el.lastPrice.style.color = color;
      const pctEl = document.getElementById('changePercent');
      if (pctEl) {
        pctEl.textContent = `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`;
        pctEl.style.color = color;
      }
    }

    Chart.addPoint(msg);
    Alert.check(msg.close);
    UI.updateStatus();
  },

  handleAlert(alert) {
    AlertPanel.push(alert);
    AlertPanel.beep(alert.level);
  },
};