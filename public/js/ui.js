const UI = {
    el: {
      canvas: document.getElementById('chart'),
      lastPrice: document.getElementById('lastPrice'),
      alertContent: document.getElementById('alertContent'),
      targetPrice: document.getElementById('targetPrice'),
      setTargetBtn: document.getElementById('setTargetBtn'),
      wsStatus: document.getElementById('wsStatus'),
      statusPrice: document.getElementById('statusPrice'),
      statusTarget: document.getElementById('statusTarget'),
      logContent: document.getElementById('logContent'),
      startBtn: document.getElementById('startBtn'),
      symbol: document.getElementById('symbol'),
      interval: document.getElementById('interval'),
    },
  
    state: {
      lastClose: null,
      targetPrice: null,
      direction: '>=',
    },
  
    addLog(msg) {
      const ts = new Date().toLocaleTimeString();
      const div = document.createElement('div');
      div.className = 'log-item';
      div.textContent = `[${ts}] ${msg}`;
      this.el.logContent.appendChild(div);
      this.el.logContent.scrollTop = this.el.logContent.scrollHeight;
      while (this.el.logContent.children.length > 50) {
        this.el.logContent.removeChild(this.el.logContent.firstChild);
      }
    },
  
    updateStatus() {
      this.el.statusPrice.textContent = this.state.lastClose !== null
        ? this.state.lastClose.toFixed(2) : '--';
      this.el.statusTarget.textContent = this.state.targetPrice !== null
        ? this.state.targetPrice : '--';
    },
  
    setWsStatus(text, color) {
      this.el.wsStatus.textContent = text;
      this.el.wsStatus.style.color = color;
    },
  };