const SignalPanel = {
  current: null,
  lastAction: null,
  lastBeepTime: 0,

  init() {
    this.el = document.getElementById('signalPanel');
    this.requestNotificationPermission();
  },

  requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  },

  update(signal) {
    const prevAction = this.lastAction;
    this.current = signal;
    this.lastAction = signal.action;

    this.render(signal);

    // 信号变化时报警
    if (prevAction !== null && prevAction !== signal.action) {
      this.alert(signal);
    }
  },

  render(signal) {
    if (!this.el) return;

    const actionText = {
      strong_long: '🚀 强烈做多',
      long: '📈 做多',
      hold: '⏸ 观望',
      short: '📉 做空',
      strong_short: '🔻 强烈做空',
    }[signal.action] || '观望';

    const color = {
      strong_long: '#0ecb81',
      long: '#0ecb81',
      hold: '#8b949e',
      short: '#f6465d',
      strong_short: '#f6465d',
    }[signal.action] || '#8b949e';

    this.el.innerHTML = `
      <div class="signal-action" style="color:${color}">${actionText}</div>
      <div class="signal-score">综合评分：<b style="color:${color}">${signal.score.toFixed(1)}</b></div>
      <div class="signal-holding">建议持仓：${signal.holdingTime}</div>
      <div class="signal-indicators">
        <div>EMA7: ${signal.indicators.ema7}</div>
        <div>EMA25: ${signal.indicators.ema25}</div>
        <div>RSI: ${signal.indicators.rsi}</div>
        <div>ATR: ${signal.indicators.atr}</div>
      </div>
      <div class="signal-detail">
        趋势 ${signal.trendScore} | 动量 ${signal.momentumScore} | 波动 ${signal.volatilityScore}
      </div>
    `;

    // 强烈信号加特殊类
    if (signal.action.includes('strong')) {
      this.el.classList.add('strong-signal');
    } else {
      this.el.classList.remove('strong-signal');
    }
  },

  alert(signal) {
    const now = Date.now();

    // 冷却：同类信号 30 秒内不重复报警
    if (now - this.lastBeepTime < 30000) return;
    this.lastBeepTime = now;

    // 声音报警
    this.beep(signal.action);

    // 浏览器通知
    this.notify(signal);

    // 日志
    if (window.UI) {
      UI.addLog(`[信号] ${this.getActionText(signal.action)} 评分 ${signal.score.toFixed(1)}`);
    }

    // 闪烁效果
    this.flash(signal);
  },

  getActionText(action) {
    return {
      strong_long: '强烈做多',
      long: '做多',
      hold: '观望',
      short: '做空',
      strong_short: '强烈做空',
    }[action] || action;
  },

  beep(action) {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

      // 做多：上升音；做空：下降音；观望：单音
      if (action === 'strong_long' || action === 'long') {
        this.playTone(audioCtx, 660, 0, 150);
        this.playTone(audioCtx, 880, 180, 150);
        if (action === 'strong_long') {
          this.playTone(audioCtx, 1100, 360, 200);
        }
      } else if (action === 'strong_short' || action === 'short') {
        this.playTone(audioCtx, 880, 0, 150);
        this.playTone(audioCtx, 660, 180, 150);
        if (action === 'strong_short') {
          this.playTone(audioCtx, 440, 360, 200);
        }
      } else {
        this.playTone(audioCtx, 550, 0, 200);
      }
    } catch (e) {}
  },

  playTone(audioCtx, freq, delay, duration) {
    setTimeout(() => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.value = freq;
      gain.gain.value = 0.1;
      osc.start();
      setTimeout(() => osc.stop(), duration);
    }, delay);
  },

  notify(signal) {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const actionText = this.getActionText(signal.action);
    const title = `交易信号：${actionText}`;
    const body = `评分 ${signal.score.toFixed(1)} | 建议持仓 ${signal.holdingTime} | 当前价 ${signal.price}`;

    try {
      const n = new Notification(title, {
        body,
        tag: 'trading-signal',
        requireInteraction: signal.action.includes('strong'),
      });
      setTimeout(() => n.close(), 10000);
    } catch (e) {}
  },

  flash(signal) {
    if (!this.el) return;

    const isStrong = signal.action.includes('strong');
    const color = signal.action.includes('long')
      ? 'rgba(14, 203, 129, 0.3)'
      : signal.action.includes('short')
        ? 'rgba(246, 70, 93, 0.3)'
        : 'rgba(139, 148, 158, 0.2)';

    const times = isStrong ? 4 : 2;
    let count = 0;

    const interval = setInterval(() => {
      this.el.style.background = count % 2 === 0 ? color : 'transparent';
      count++;
      if (count >= times * 2) {
        clearInterval(interval);
        this.el.style.background = 'transparent';
      }
    }, 200);
  },
};