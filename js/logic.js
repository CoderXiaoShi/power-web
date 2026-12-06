/* 纯逻辑：不依赖 DOM，浏览器(全局 PowerLogic)与 Node(module.exports) 双环境可用 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PowerLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CONFIG = {
    THRESHOLD_MPS2: 2.5,  // 净加速度超过此值(m/s²)才算有效击打
    MERGE_MS: 300,        // 此时间内再次超阈合并为同一拳
    KGF_PER_MPS2: 12,     // 峰值加速度→公斤力 估算系数(标定可调)
    MAX_CHART_POINTS: 1500,
    GRAVITY: 9.81,
  };

  function magnitude(x, y, z) {
    return Math.sqrt(x * x + y * y + z * z);
  }

  function netFromRaw(x, y, z) {
    return Math.abs(magnitude(x, y, z) - CONFIG.GRAVITY);
  }

  /* 增量式击打检测：feed(t, a)；超阈值开拳并记录峰值，
     持续低于阈值达 mergeMs 后结算。flush() 立即结算未完成的拳。 */
  class PunchDetector {
    constructor(opts) {
      const o = opts || {};
      this.threshold = o.threshold != null ? o.threshold : CONFIG.THRESHOLD_MPS2;
      this.mergeMs = o.mergeMs != null ? o.mergeMs : CONFIG.MERGE_MS;
      this.punches = [];
      this.active = null;
      this._lastAbove = 0;
    }
    feed(t, a) {
      let finished = null;
      if (a > this.threshold) {
        if (!this.active) this.active = { t: t, peak: a };
        else if (a > this.active.peak) this.active.peak = a;
        this._lastAbove = t;
      } else if (this.active && t - this._lastAbove >= this.mergeMs) {
        finished = this._close();
      }
      return finished;
    }
    _close() {
      const p = this.active;
      this.punches.push(p);
      this.active = null;
      return p;
    }
    flush() {
      return this.active ? this._close() : null;
    }
    get count() { return this.punches.length; }
  }

  function estimateKgf(peakMps2) {
    return Math.round(peakMps2 * CONFIG.KGF_PER_MPS2);
  }

  function summarizeSession(punches, durationMs) {
    let total = 0, max = 0;
    for (const p of punches) {
      const kgf = estimateKgf(p.peak);
      total += kgf;
      if (kgf > max) max = kgf;
    }
    return { punchCount: punches.length, totalKgf: total, maxKgf: max, durationMs: Math.round(durationMs) };
  }

  /* 等宽分桶，每桶保留 |a| 最大的样本（保峰） */
  function downsample(samples, maxPoints) {
    const n = samples.length;
    if (n <= maxPoints) return samples.slice();
    const out = [];
    const bucket = Math.ceil(n / maxPoints);
    for (let i = 0; i < n; i += bucket) {
      let best = samples[i];
      const end = Math.min(i + bucket, n);
      for (let j = i + 1; j < end; j++) {
        if (Math.abs(samples[j].a) > Math.abs(best.a)) best = samples[j];
      }
      out.push(best);
    }
    return out;
  }

  function formatDuration(ms) {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return m + ':' + String(s).padStart(2, '0');
  }

  return { CONFIG, magnitude, netFromRaw, PunchDetector, estimateKgf, summarizeSession, downsample, formatDuration };
});
