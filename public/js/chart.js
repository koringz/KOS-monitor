const Chart = {
  MAX_BUFFER: 500,
  visibleCount: 80,
  klines: [],
  ctx: null,
  canvas: null,
  intervalMinutes: 1,
  intervalName: '1m',

  offset: 0,
  dragging: false,
  dragStartX: 0,
  dragStartOffset: 0,

  // 悬停状态
  hoverIndex: -1,
  hoverX: 0,
  hoverY: 0,
  mouseInside: false,
  hoverTimer: null,

  COLORS: {
    up: '#0ecb81',
    down: '#f6465d',
    grid: '#1c2128',
    axisText: '#6e7681',
    lastPriceLine: '#58a6ff',
    targetLine: '#f0883e',
    bg: '#0d1117',
    volumeUp: 'rgba(14, 203, 129, 0.5)',
    volumeDown: 'rgba(246, 70, 93, 0.5)',
  },

  PADDING: { top: 20, right: 72, bottom: 24, left: 12 },
  VOLUME_RATIO: 0.2,

  init(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    window.addEventListener('resize', () => this.resize());
    this.bindEvents();
    this.resize();
  },

  setInterval(intervalName, minutes) {
    this.intervalName = intervalName;
    this.intervalMinutes = minutes;
    this.offset = 0;
    this.draw();
  },

  preload(bars) {
    this.klines = bars.map((b) => ({
      ...b,
      slot: this.alignTime(b.time),
    }));
    if (this.klines.length > this.MAX_BUFFER) {
      this.klines = this.klines.slice(-this.MAX_BUFFER);
    }
    this.offset = 0;
    this.draw();
  },

  bindEvents() {
    const c = this.canvas;
    if (!c) {
      console.error('[Chart] canvas 不存在，事件绑定失败');
      return;
    }

    // 鼠标按下，开始拖动
    c.addEventListener('mousedown', (e) => {
      this.dragging = true;
      this.dragStartX = e.offsetX;
      this.dragStartOffset = this.offset;
      c.style.cursor = 'grabbing';
    });

    // 拖动中
    window.addEventListener('mousemove', (e) => {
      if (!this.dragging) return;
      const rect = c.getBoundingClientRect();
      const dx = e.clientX - rect.left - this.dragStartX;
      const chartW = c.width / window.devicePixelRatio - this.PADDING.left - this.PADDING.right;
      const candleSpace = chartW / this.visibleCount;
      const deltaSlots = Math.round(-dx / candleSpace);
      this.offset = this.clampOffset(this.dragStartOffset + deltaSlots);
      this.draw();
    });

    // 鼠标松开
    window.addEventListener('mouseup', () => {
      if (!this.dragging) return;
      this.dragging = false;
      c.style.cursor = 'default';
    });

    // 鼠标悬停（节流 30ms）
    c.addEventListener('mousemove', (e) => {
      this.mouseInside = true;
      this.hoverX = e.offsetX;
      this.hoverY = e.offsetY;

      if (this.hoverTimer) return;
      this.hoverTimer = setTimeout(() => {
        this.hoverTimer = null;
        this.draw();
      }, 30);
    });

    // 鼠标离开
    c.addEventListener('mouseleave', () => {
      this.mouseInside = false;
      this.hoverIndex = -1;
      if (this.dragging) {
        this.dragging = false;
        c.style.cursor = 'default';
      }
      this.draw();
    });

    // 滚轮缩放
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      e.stopPropagation();

      const factor = e.deltaY > 0 ? 1.15 : 0.87;
      const newCount = Math.round(this.visibleCount * factor);
      this.visibleCount = Math.max(20, Math.min(300, newCount));
      this.offset = this.clampOffset(this.offset);
      this.draw();
    }, { passive: false });

    console.log('[Chart] 事件已绑定');
  },

  clampOffset(v) {
    const maxOffset = Math.max(0, this.klines.length - this.visibleCount);
    return Math.max(0, Math.min(maxOffset, v));
  },

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.canvas.width = rect.width * window.devicePixelRatio;
    this.canvas.height = rect.height * window.devicePixelRatio;
    this.canvas.style.width = rect.width + 'px';
    this.canvas.style.height = rect.height + 'px';
    this.ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
    this.draw();
  },

  alignTime(ts) {
    const name = this.intervalName || '1m';
    const d = new Date(ts);

    if (name === '1d') {
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    }
    if (name === '1w') {
      const day = d.getDay() || 7;
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - day + 1);
      return d.getTime();
    }
    if (name === '1M') {
      d.setHours(0, 0, 0, 0);
      d.setDate(1);
      return d.getTime();
    }

    const ms = this.intervalMinutes * 60 * 1000;
    return Math.floor(ts / ms) * ms;
  },

  addPoint(k) {
    const slot = this.alignTime(k.time);
    const lastIdx = this.klines.length - 1;

    if (lastIdx >= 0 && this.klines[lastIdx].slot === slot) {
      this.klines[lastIdx] = { ...k, slot };
    } else {
      this.klines.push({ ...k, slot });
      if (this.klines.length > this.MAX_BUFFER) this.klines.shift();
    }
    this.draw();
  },

  clear() {
    this.klines = [];
    this.offset = 0;
    this.draw();
  },

  formatPrice(p) {
    if (p >= 1000) return p.toFixed(2);
    if (p >= 1) return p.toFixed(4);
    return p.toFixed(6);
  },

  formatVolume(v) {
    if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
    if (v >= 1e6) return (v / 1e6).toFixed(2) + 'M';
    if (v >= 1e3) return (v / 1e3).toFixed(2) + 'K';
    return v.toFixed(2);
  },

  formatTime(ts) {
    const d = new Date(ts);
    const name = this.intervalName || '1m';

    if (name === '1d' || name === '1w') {
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${mm}-${dd}`;
    }
    if (name === '1M') {
      const yy = String(d.getFullYear()).slice(2);
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      return `${yy}-${mm}`;
    }

    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  },

  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width / window.devicePixelRatio;
    const h = this.canvas.height / window.devicePixelRatio;
    const P = this.PADDING;
    const C = this.COLORS;

    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, w, h);

    if (this.klines.length < 2) {
      ctx.fillStyle = C.axisText;
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('等待数据...', w / 2, h / 2);
      ctx.textAlign = 'start';
      return;
    }

    const total = this.klines.length;
    const endIdx = Math.max(this.visibleCount, total - this.offset);
    const startIdx = Math.max(0, endIdx - this.visibleCount);
    const visible = this.klines.slice(startIdx, endIdx);

    if (visible.length < 2) return;

    const totalW = w - P.left - P.right;
    const totalH = h - P.top - P.bottom;
    const volH = totalH * this.VOLUME_RATIO;
    const priceH = totalH - volH - 8;
    const priceTop = P.top;
    const priceBottom = priceTop + priceH;
    const volTop = priceBottom + 8;
    const volBottom = volTop + volH;

    const candleSpace = totalW / this.visibleCount;
    const candleWidth = Math.max(1, Math.floor(candleSpace * 0.75));
    const halfCandle = candleWidth / 2;

    const idxToX = (i) => {
      const offsetFromRight = this.visibleCount - visible.length;
      return P.left + (offsetFromRight + i + 0.5) * candleSpace;
    };

    // 价格范围
    const highs = visible.map((k) => k.high);
    const lows = visible.map((k) => k.low);
    let max = Math.max(...highs);
    let min = Math.min(...lows);

    const name = this.intervalName || '1m';
    let padRatio = 0.25;
    if (name === '1d' || name === '1w' || name === '1M') padRatio = 0.15;
    else if (name === '1h' || name === '4h') padRatio = 0.2;

    let pad = (max - min) * padRatio;
    if (pad === 0) pad = max * 0.005;

    const mid = (max + min) / 2;
    let minRangeRatio = 0.01;
    if (name === '1d' || name === '1w' || name === '1M') minRangeRatio = 0.03;
    else if (name === '1h' || name === '4h') minRangeRatio = 0.015;

    const minRange = mid * minRangeRatio;
    const currentRange = (max + pad) - (min - pad);

    if (currentRange < minRange) {
      const half = minRange / 2;
      max = mid + half;
      min = mid - half;
    } else {
      max += pad;
      min -= pad;
    }

    const range = max - min || 1;
    const priceToY = (p) => priceBottom - ((p - min) / range) * priceH;

    const maxVol = Math.max(...visible.map((k) => k.volume)) || 1;
    const volToY = (v) => volBottom - (v / maxVol) * volH;

    // 水平网格
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1;
    ctx.font = '11px "Consolas", monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const gridLines = 5;
    for (let i = 0; i <= gridLines; i++) {
      const y = priceTop + (priceH / gridLines) * i;
      ctx.beginPath();
      ctx.moveTo(P.left, y);
      ctx.lineTo(P.left + totalW, y);
      ctx.stroke();

      const price = max - (range / gridLines) * i;
      const label = this.formatPrice(price);
      const labelX = P.left + totalW + 6;
      ctx.fillStyle = C.bg;
      ctx.fillRect(labelX - 2, y - 8, P.right - 6, 16);
      ctx.fillStyle = C.axisText;
      ctx.fillText(label, labelX, y);
    }

    // 垂直网格 + 时间刻度
    const timeStep = this.visibleCount <= 60 ? 10 : this.visibleCount <= 150 ? 20 : 30;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    for (let i = visible.length - 1; i >= 0; i -= timeStep) {
      const k = visible[i];
      const x = idxToX(i);

      ctx.strokeStyle = C.grid;
      ctx.beginPath();
      ctx.moveTo(x, priceTop);
      ctx.lineTo(x, volBottom);
      ctx.stroke();

      ctx.fillStyle = C.axisText;
      ctx.fillText(this.formatTime(k.slot), x, volBottom + 6);
    }

    ctx.textAlign = 'start';
    ctx.textBaseline = 'alphabetic';

    // K 线
    visible.forEach((k, i) => {
      const xCenter = idxToX(i);
      const xLeft = Math.round(xCenter - halfCandle);
      const xRight = Math.round(xCenter + halfCandle);

      const isUp = k.close >= k.open;
      const color = isUp ? C.up : C.down;

      const yHigh = priceToY(k.high);
      const yLow = priceToY(k.low);
      const yOpen = priceToY(k.open);
      const yClose = priceToY(k.close);

      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xCenter + 0.5, yHigh);
      ctx.lineTo(xCenter + 0.5, yLow);
      ctx.stroke();

      ctx.fillStyle = color;
      const bodyTop = Math.min(yOpen, yClose);
      const bodyBottom = Math.max(yOpen, yClose);
      const bodyH = Math.max(1, bodyBottom - bodyTop);
      ctx.fillRect(xLeft, bodyTop, Math.max(1, xRight - xLeft), bodyH);

      const volY = volToY(k.volume);
      ctx.fillStyle = isUp ? C.volumeUp : C.volumeDown;
      ctx.fillRect(xLeft, volY, Math.max(1, xRight - xLeft), volBottom - volY);
    });

    // 目标价线
    const targetPrice = UI.state.targetPrice;
    if (targetPrice !== null && targetPrice >= min && targetPrice <= max) {
      const y = priceToY(targetPrice);
      ctx.strokeStyle = C.targetLine;
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(P.left, y);
      ctx.lineTo(P.left + totalW, y);
      ctx.stroke();
      ctx.setLineDash([]);

      const text = `目标 ${this.formatPrice(targetPrice)}`;
      ctx.font = '11px "Segoe UI", sans-serif';
      const tw = ctx.measureText(text).width;
      const tx = P.left + totalW - tw - 10;
      const ty = y - 16;
      ctx.fillStyle = C.targetLine;
      ctx.fillRect(tx - 4, ty, tw + 8, 16);
      ctx.fillStyle = '#0d1117';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, tx, ty + 8);
      ctx.textBaseline = 'alphabetic';
    }

    // 最新价线
    if (this.offset === 0) {
      const last = visible[visible.length - 1];
      const lastY = priceToY(last.close);

      ctx.strokeStyle = C.lastPriceLine;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(P.left, lastY);
      ctx.lineTo(P.left + totalW, lastY);
      ctx.stroke();
      ctx.setLineDash([]);

      const lastText = this.formatPrice(last.close);
      ctx.font = 'bold 11px "Consolas", monospace';
      const lw = ctx.measureText(lastText).width + 10;
      const lx = P.left + totalW + 2;
      const ly = lastY - 9;
      ctx.fillStyle = C.lastPriceLine;
      ctx.fillRect(lx, ly, lw, 18);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lastText, lx + lw / 2, lastY);
      ctx.textAlign = 'start';
      ctx.textBaseline = 'alphabetic';
    }

    // 成交量分隔线
    ctx.strokeStyle = C.grid;
    ctx.beginPath();
    ctx.moveTo(P.left, volTop - 4);
    ctx.lineTo(P.left + totalW, volTop - 4);
    ctx.stroke();

    ctx.font = '10px "Consolas", monospace';
    ctx.fillStyle = C.axisText;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.formatVolume(maxVol), P.left + totalW + 6, volTop + 6);
    ctx.textBaseline = 'alphabetic';

    // ---------- 悬停 tooltip ----------
    if (this.mouseInside && this.hoverX > P.left && this.hoverX < P.left + totalW) {
      const offsetFromRight = this.visibleCount - visible.length;
      const relX = this.hoverX - P.left;
      const idx = Math.floor(relX / candleSpace) - offsetFromRight;

      if (idx >= 0 && idx < visible.length) {
        const k = visible[idx];
        const xCenter = idxToX(idx);

        // 高亮垂直线
        ctx.strokeStyle = 'rgba(88, 166, 255, 0.4)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(xCenter, priceTop);
        ctx.lineTo(xCenter, volBottom);
        ctx.stroke();
        ctx.setLineDash([]);

        // Tooltip 内容
        const isUp = k.close >= k.open;
        const color = isUp ? C.up : C.down;
        const lines = [
          { label: '时间', value: this.formatTime(k.slot), color: C.axisText },
          { label: '开', value: this.formatPrice(k.open), color: color },
          { label: '高', value: this.formatPrice(k.high), color: C.up },
          { label: '低', value: this.formatPrice(k.low), color: C.down },
          { label: '收', value: this.formatPrice(k.close), color: color },
          { label: '量', value: this.formatVolume(k.volume), color: C.axisText },
        ];

        ctx.font = '11px "Consolas", monospace';
        const lineH = 16;
        const padX = 10;
        const padY = 8;
        let maxW = 0;
        lines.forEach((l) => {
          const tw = ctx.measureText(`${l.label}  ${l.value}`).width;
          if (tw > maxW) maxW = tw;
        });
        const tipW = maxW + padX * 2;
        const tipH = lines.length * lineH + padY * 2;

        // tooltip 位置：默认右下方，靠边时翻转
        let tipX = xCenter + 15;
        let tipY = this.hoverY + 15;
        if (tipX + tipW > P.left + totalW) tipX = xCenter - tipW - 15;
        if (tipY + tipH > priceBottom) tipY = priceBottom - tipH - 5;
        if (tipY < priceTop) tipY = priceTop + 5;

        // 背景
        ctx.fillStyle = 'rgba(22, 27, 34, 0.95)';
        ctx.fillRect(tipX, tipY, tipW, tipH);
        ctx.strokeStyle = '#30363d';
        ctx.lineWidth = 1;
        ctx.strokeRect(tipX, tipY, tipW, tipH);

        // 文字
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        lines.forEach((l, i) => {
          const ly = tipY + padY + i * lineH;
          ctx.fillStyle = '#6e7681';
          ctx.fillText(l.label, tipX + padX, ly);
          ctx.fillStyle = l.color;
          ctx.fillText(l.value, tipX + padX + 30, ly);
        });

        ctx.textAlign = 'start';
        ctx.textBaseline = 'alphabetic';
      }
    }

    // 暂停提示
    if (this.offset > 0) {
      ctx.font = '11px "Segoe UI", sans-serif';
      ctx.fillStyle = C.targetLine;
      ctx.textAlign = 'right';
      ctx.fillText('已暂停，拖动查看历史 | 右键重置', P.left + totalW - 10, priceTop + 12);
      ctx.textAlign = 'start';
    }
  },
};

window.addEventListener('contextmenu', (e) => {
  if (e.target && e.target.id === 'chart') {
    e.preventDefault();
    Chart.offset = 0;
    Chart.draw();
  }
});