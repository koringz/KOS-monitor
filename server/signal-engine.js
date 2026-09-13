/**
 * 交易信号引擎
 *
 * 基于多周期数据计算：
 *  - EMA 趋势方向
 *  - RSI 动量
 *  - ATR 波动率
 *  - 综合评分 -> 做多/做空/观望
 *  - 建议持仓时间
 */
class SignalEngine {
    constructor(options = {}) {
      // 多周期窗口
      this.shortWindow = options.shortWindow || 7;     // 短周期 EMA
      this.longWindow = options.longWindow || 25;      // 长周期 EMA
      this.rsiWindow = options.rsiWindow || 14;        // RSI 周期
      this.atrWindow = options.atrWindow || 14;        // ATR 周期
  
      // 评分权重
      this.weights = {
        trend: options.trendWeight || 0.5,
        momentum: options.momentumWeight || 0.3,
        volatility: options.volatilityWeight || 0.2,
      };
  
      // 数据缓冲
      this.klines = [];
      this.maxBuffer = 200;
  
      // 信号回调
      this.onSignal = options.onSignal || (() => {});
  
      // 上次信号，避免重复
      this.lastSignal = null;
      this.lastSignalTime = 0;
      this.signalCooldown = options.signalCooldown || 60000; // 1 分钟冷却
    }
  
    push(k) {
      this.klines.push(k);
      if (this.klines.length > this.maxBuffer) this.klines.shift();
  
      // 数据不够，不判断
      if (this.klines.length < this.longWindow + 5) return;
  
      const signal = this.calculate();
      if (!signal) return;
  
      // 信号变化或冷却期过了才推送
      const now = Date.now();
      const changed = this.lastSignal !== signal.action;
      const cooled = now - this.lastSignalTime > this.signalCooldown;
  
      if (changed || cooled) {
        this.lastSignal = signal.action;
        this.lastSignalTime = now;
        this.onSignal(signal);
      }
    }
  
    /**
     * 核心计算
     */
    calculate() {
      const closes = this.klines.map((k) => k.close);
      const highs = this.klines.map((k) => k.high);
      const lows = this.klines.map((k) => k.low);
  
      // 1. EMA 趋势
      const ema7 = this.ema(closes, this.shortWindow);
      const ema25 = this.ema(closes, this.longWindow);
      const trendScore = this.calcTrendScore(ema7, ema25, closes[closes.length - 1]);
  
      // 2. RSI 动量
      const rsi = this.rsi(closes, this.rsiWindow);
      const momentumScore = this.calcMomentumScore(rsi);
  
      // 3. ATR 波动率
      const atr = this.atr(highs, lows, closes, this.atrWindow);
      const volatilityScore = this.calcVolatilityScore(atr, closes[closes.length - 1]);
  
      // 4. 综合评分
      const totalScore =
        trendScore * this.weights.trend +
        momentumScore * this.weights.momentum +
        volatilityScore * this.weights.volatility;
  
      // 5. 决策
      let action, level, reason;
      if (totalScore >= 60) {
        action = 'strong_long';
        level = 'danger';
        reason = '强烈做多信号';
      } else if (totalScore >= 30) {
        action = 'long';
        level = 'warning';
        reason = '做多信号';
      } else if (totalScore <= -60) {
        action = 'strong_short';
        level = 'danger';
        reason = '强烈做空信号';
      } else if (totalScore <= -30) {
        action = 'short';
        level = 'warning';
        reason = '做空信号';
      } else {
        action = 'hold';
        level = 'info';
        reason = '观望';
      }
  
      // 6. 平仓时间估算
      const holdingTime = this.estimateHoldingTime(atr, closes[closes.length - 1]);
  
      return {
        action,
        level,
        reason,
        score: totalScore,
        indicators: {
          ema7: ema7.toFixed(2),
          ema25: ema25.toFixed(2),
          rsi: rsi.toFixed(1),
          atr: atr.toFixed(2),
        },
        trendScore: trendScore.toFixed(1),
        momentumScore: momentumScore.toFixed(1),
        volatilityScore: volatilityScore.toFixed(1),
        holdingTime,
        price: closes[closes.length - 1],
        time: Date.now(),
      };
    }
  
    /**
     * EMA 计算
     */
    ema(data, period) {
      if (data.length < period) return data[data.length - 1];
      const k = 2 / (period + 1);
      let ema = data.slice(0, period).reduce((a, b) => a + b, 0) / period;
      for (let i = period; i < data.length; i++) {
        ema = data[i] * k + ema * (1 - k);
      }
      return ema;
    }
  
    /**
     * 趋势评分：EMA 差距越大，趋势越强
     * 返回 -100 到 +100
     */
    calcTrendScore(ema7, ema25, currentPrice) {
      const diff = (ema7 - ema25) / ema25;
      // 差距 1% 得满分 100
      let score = Math.max(-100, Math.min(100, diff * 10000));
  
      // 当前价在 EMA 上/下再加权
      if (currentPrice > ema7 && currentPrice > ema25) score += 20;
      else if (currentPrice < ema7 && currentPrice < ema25) score -= 20;
  
      return Math.max(-100, Math.min(100, score));
    }
  
    /**
     * RSI 动量评分
     * RSI < 30 超卖 -> 做多
     * RSI > 70 超买 -> 做空
     * 返回 -100 到 +100
     */
    calcMomentumScore(rsi) {
      if (rsi < 30) {
        // 超卖，做多信号
        return (30 - rsi) * 3.3;
      } else if (rsi > 70) {
        // 超买，做空信号
        return -(rsi - 70) * 3.3;
      } else if (rsi > 50) {
        // 中性偏多
        return (rsi - 50) * 2;
      } else {
        // 中性偏空
        return (rsi - 50) * 2;
      }
    }
  
    /**
     * 波动率评分
     * 波动太小 -> 不建议入场
     * 波动适中 -> 正常
     * 波动过大 -> 减分
     * 返回 -100 到 +100
     */
    calcVolatilityScore(atr, price) {
      const atrPercent = (atr / price) * 100;
  
      if (atrPercent < 0.1) return -30;  // 太小，扣分
      if (atrPercent < 0.5) return 50;   // 适中，加分
      if (atrPercent < 1.5) return 20;   // 偏大
      if (atrPercent < 3) return -20;    // 太大
      return -50;                        // 极端
    }
  
    /**
     * RSI 计算
     */
    rsi(closes, period) {
      if (closes.length < period + 1) return 50;
  
      let gains = 0;
      let losses = 0;
  
      for (let i = closes.length - period; i < closes.length; i++) {
        const diff = closes[i] - closes[i - 1];
        if (diff >= 0) gains += diff;
        else losses -= diff;
      }
  
      const avgGain = gains / period;
      const avgLoss = losses / period;
  
      if (avgLoss === 0) return 100;
      const rs = avgGain / avgLoss;
      return 100 - 100 / (1 + rs);
    }
  
    /**
     * ATR 计算
     */
    atr(highs, lows, closes, period) {
      if (closes.length < period + 1) return 0;
  
      const trs = [];
      for (let i = closes.length - period; i < closes.length; i++) {
        const tr = Math.max(
          highs[i] - lows[i],
          Math.abs(highs[i] - closes[i - 1]),
          Math.abs(lows[i] - closes[i - 1])
        );
        trs.push(tr);
      }
  
      return trs.reduce((a, b) => a + b, 0) / trs.length;
    }
  
    /**
     * 估算建议持仓时间
     * 基于 ATR 和周期，返回字符串
     */
    estimateHoldingTime(atr, price) {
      const atrPercent = (atr / price) * 100;
      const interval = this.intervalName || '1m';
  
      // 基础持仓时间（按周期）
      const base = {
        '1m': 15, '5m': 60, '15m': 120, '30m': 240,
        '1h': 480, '2h': 960, '4h': 1440,
        '1d': 4320, '1w': 10080, '1M': 43200,
      }[interval] || 30;
  
      // 波动越大，持仓时间越短
      let factor = 1.0;
      if (atrPercent > 2) factor = 0.5;
      else if (atrPercent > 1) factor = 0.7;
      else if (atrPercent < 0.3) factor = 1.5;
  
      const minutes = Math.round(base * factor);
      return this.formatDuration(minutes);
    }
  
    formatDuration(minutes) {
      if (minutes < 60) return `${minutes} 分钟`;
      if (minutes < 1440) return `${(minutes / 60).toFixed(1)} 小时`;
      return `${(minutes / 1440).toFixed(1)} 天`;
    }
  
    reset() {
      this.klines = [];
      this.lastSignal = null;
      this.lastSignalTime = 0;
    }
  }
  
  module.exports = SignalEngine;