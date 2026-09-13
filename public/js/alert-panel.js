const AlertPanel = {
    MAX_ITEMS: 50,
    alerts: [],
  
    init() {
      this.container = document.getElementById('alertList');
    },
  
    push(alert) {
      this.alerts.unshift(alert);
      if (this.alerts.length > this.MAX_ITEMS) this.alerts.pop();
      this.render();
    },
  
    render() {
      if (!this.container) return;
  
      const levelColor = {
        info: '#58a6ff',
        warning: '#f0883e',
        danger: '#f85149',
      };
  
      this.container.innerHTML = this.alerts.map((a) => {
        const color = levelColor[a.level] || '#8b949e';
        const time = new Date(a.time).toLocaleTimeString();
        return `
          <div class="alert-item" style="border-left-color:${color}">
            <div class="alert-time">${time}</div>
            <div class="alert-msg" style="color:${color}">${a.message}</div>
          </div>
        `;
      }).join('');
    },
  
    beep(level) {
      try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
  
        // 危险报警声音更急促
        const freq = level === 'danger' ? 1200 : level === 'warning' ? 880 : 660;
        const duration = level === 'danger' ? 300 : 150;
        osc.frequency.value = freq;
        gain.gain.value = 0.1;
        osc.start();
        setTimeout(() => osc.stop(), duration);
  
        if (level === 'danger') {
          setTimeout(() => {
            const osc2 = audioCtx.createOscillator();
            const gain2 = audioCtx.createGain();
            osc2.connect(gain2);
            gain2.connect(audioCtx.destination);
            osc2.frequency.value = freq;
            gain2.gain.value = 0.1;
            osc2.start();
            setTimeout(() => osc2.stop(), duration);
          }, 400);
        }
      } catch (e) {}
    },
  };