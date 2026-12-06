/* 折线图：chart={t:[],a[]}，punches=[{t,peak}] 红点标记 */
(function (root) {
  'use strict';
  function drawChart(canvas, chart, punches) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 300, h = canvas.clientHeight || 160;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const pad = { l: 30, r: 6, t: 8, b: 8 };
    const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
    const ts = chart.t, as = chart.a;
    ctx.font = '10px sans-serif';
    if (!ts || ts.length < 2) {
      ctx.fillStyle = '#666';
      ctx.fillText('没有数据', pad.l, h / 2);
      return;
    }
    const t0 = ts[0], t1 = ts[ts.length - 1];
    let maxA = 1;
    for (const a of as) if (Math.abs(a) > maxA) maxA = Math.abs(a);
    maxA *= 1.05;

    /* 网格与 y 轴刻度 */
    ctx.strokeStyle = '#2a2f3a'; ctx.fillStyle = '#7a8190'; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (ih * i) / 4;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      ctx.fillText((maxA * (1 - i / 4)).toFixed(0), 4, y + 3);
    }

    const x = function (t) { return pad.l + ((t - t0) / (t1 - t0)) * iw; };
    const y = function (a) { return pad.t + (1 - a / maxA) * ih; };

    ctx.strokeStyle = '#4da3ff'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < ts.length; i++) {
      const px = x(ts[i]), py = y(as[i]);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.fillStyle = '#ff5252';
    for (const p of punches || []) {
      ctx.beginPath(); ctx.arc(x(p.t), y(p.peak), 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  root.DrawChart = { drawChart: drawChart };
})(typeof self !== 'undefined' ? self : this);
