/**
 * 价格波动报警引擎
 *
 * 维护一个滚动价格窗口，实时计算：
 *  - 标准差（波动率）
 *  - Z-Score（当前价格偏离均值的程度）
 *  - 短时涨跌幅
 *  - 成交量突增
 *
 * 触发条件满足时通过回调通知。
 */
class AlertEngine {
    constructor(options = {}) {
      // 滚动窗口大小（K 线根数）
      this.windowSize = options.windowSize || 30;
      // Z-Score 阈值，超过则报警
      this.zScoreThreshold = options.zScoreThreshold || 2.5;
      // 短时涨跌幅阈值（百分比）
      this.changePercentThreshold = options.changePercentThreshold || 1.0;
      // 短时窗口（用最近多少根 K 线计算涨跌幅）
      this.changeWindow = options.changeWindow || 5;
      // 成交量突增倍数
      this.volumeSpikeRatio = options.volumeSpikeRatio || 3.0;
      // 同类报警冷却时间（毫秒）
      this.cooldownMs = options.cooldownMs || 60000;
  
      // 数据缓冲
      this.prices = [];       // 收盘价
      this.volumes = [];      // 成交量
      this.klines = [];       // 完整 K 线
  
      // 冷却记录：{ type: timestamp }
      this.lastAlertTime = {};
  
      // 报警回调
      this.onAlert = options.onAlert || (() => {});
    }
  
    /**
     * 喂入一根新 K 线
     * @param {object} k { time, open, high, low, close, volume }
     */
    push(k) {
      this.klines.push(k);
      this.prices.push(k.close);
      this.volumes.push(k.volume);
  
      // 限制缓冲大小
      const maxBuffer = Math.max(this.windowSize, this.changeWindow) * 3;
      if (this.klines.length > maxBuffer) {
        this.klines.shift();
        this.prices.shift();
        this.volumes.shift();
      }
  
      // 数据不够，不判断
      if (this.prices.length < this.windowSize) return;
  
      this.checkZScore(k);
      this.checkChangePercent(k);
      this.checkVolumeSpike(k);
    }
  
    /**
     * 检查是否在冷却期内
     */
    inCooldown(type) {
      const last = this.lastAlertTime[type] || 0;
      return Date.now() - last < this.cooldownMs;
    }
  
    /**
     * 触发报警
     */
    fire(type, level, message, data) {
      if (this.inCooldown(type)) return;
      this.lastAlertTime[type] = Date.now();
      this.onAlert({
        type,
        level,      // 'info' | 'warning' | 'danger'
        message,
        data,
        time: Date.now(),
      });
    }
  
    /**
     * 算法 1：Z-Score 突变检测
     * 当前价格偏离滚动均值超过 K 倍标准差
     */
    checkZScore(k) {
      const window = this.prices.slice(-this.windowSize);
      const mean = window.reduce((a, b) => a + b, 0) / window.length;
      const variance = window.reduce((a, b) => a + (b - mean) ** 2, 0) / window.length;
      const std = Math.sqrt(variance);
  
      if (std === 0) return;
  
      const zScore = (k.close - mean) / std;
  
      if (Math.abs(zScore) >= this.zScoreThreshold) {
        const dir = zScore > 0 ? '向上' : '向下';
        const level = Math.abs(zScore) >= this.zScoreThreshold * 1.5 ? 'danger' : 'warning';
        this.fire(
          'zscore',
          level,
          `价格${dir}突变：Z-Score = ${zScore.toFixed(2)}（均值 ${mean.toFixed(2)}，标准差 ${std.toFixed(2)}）`,
          { zScore, mean, std, price: k.close }
        );
      }
    }
  
    /**
     * 算法 2：短时涨跌幅
     * 最近 N 根 K 线的涨跌百分比
     */
    checkChangePercent(k) {
      if (this.prices.length < this.changeWindow + 1) return;
  
      const oldPrice = this.prices[this.prices.length - 1 - this.changeWindow];
      const changePercent = ((k.close - oldPrice) / oldPrice) * 100;
  
      if (Math.abs(changePercent) >= this.changePercentThreshold) {
        const dir = changePercent > 0 ? '上涨' : '下跌';
        const level = Math.abs(changePercent) >= this.changePercentThreshold * 2 ? 'danger' : 'warning';
        this.fire(
          'change',
          level,
          `${this.changeWindow} 根内${dir} ${Math.abs(changePercent).toFixed(2)}%（${oldPrice.toFixed(2)} → ${k.close.toFixed(2)}）`,
          { changePercent, from: oldPrice, to: k.close }
        );
      }
    }
  
    /**
     * 算法 3：成交量突增
     * 当前成交量超过历史均值的 N 倍
     */
    checkVolumeSpike(k) {
      if (this.volumes.length < this.windowSize + 1) return;
  
      const history = this.volumes.slice(-this.windowSize - 1, -1);
      const avgVol = history.reduce((a, b) => a + b, 0) / history.length;
  
      if (avgVol === 0) return;
  
      const ratio = k.volume / avgVol;
  
      if (ratio >= this.volumeSpikeRatio) {
        this.fire(
          'volume',
          'warning',
          `成交量突增：当前是均值的 ${ratio.toFixed(1)} 倍`,
          { ratio, current: k.volume, average: avgVol }
        );
      }
    }
  
    /**
     * 重置
     */
    reset() {
      this.prices = [];
      this.volumes = [];
      this.klines = [];
      this.lastAlertTime = {};
    }
  }
  
  module.exports = AlertEngine;