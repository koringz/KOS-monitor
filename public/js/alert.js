const Alert = {
    triggered: false,
  
    init() {
      UI.el.setTargetBtn.addEventListener('click', () => this.setTarget());
      UI.el.targetPrice.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this.setTarget();
      });
    },
  
    setTarget() {
      const num = parseFloat(UI.el.targetPrice.value);
      if (isNaN(num) || num <= 0) {
        UI.addLog(`无效价格: ${UI.el.targetPrice.value}`);
        return;
      }
      UI.state.targetPrice = num;
      this.triggered = false;
      UI.state.direction = document.querySelector('input[name="direction"]:checked').value;
  
      UI.el.alertContent.textContent =
        `目标价: ${num} | 方向: ${UI.state.direction} | 监控中`;
      UI.el.alertContent.classList.remove('triggered');
      UI.addLog(`设置目标价 ${num}，方向 ${UI.state.direction}`);
      UI.updateStatus();
      Chart.draw();
    },
  
    check(close) {
      const { targetPrice, direction } = UI.state;
      if (targetPrice === null || this.triggered) return;
  
      const hit =
        (direction === '>=' && close >= targetPrice) ||
        (direction === '<=' && close <= targetPrice);
  
      if (hit) {
        this.triggered = true;
        const arrow = direction === '>=' ? '突破' : '跌破';
        const msg = `价格 ${close.toFixed(2)} ${arrow} 目标 ${targetPrice}`;
        UI.el.alertContent.textContent = `⚠ ${msg}`;
        UI.el.alertContent.classList.add('triggered');
        UI.addLog(`[提醒] ${msg}`);
        this.beep();
      }
    },
  
    beep() {
      try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.frequency.value = 880;
        gain.gain.value = 0.1;
        osc.start();
        setTimeout(() => osc.stop(), 200);
      } catch (e) {}
    },
  };