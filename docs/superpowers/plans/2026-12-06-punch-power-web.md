# 沙包力量统计网页 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline, user requested) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 手机固定在沙袋上，网页采集加速度数据统计出拳，停止后展示震动折线图并给出总力量估算（kg）。

**Architecture:** 纯静态单页应用，零依赖零构建。`logic.js` 为可单测的纯逻辑（UMD 双环境），`db.js`/`chart.js` 为浏览器模块，`app.js` 负责状态机、传感器降级接入与渲染。`?demo` 参数注入合成传感器，桌面可验证全流程。

**Tech Stack:** 原生 HTML/CSS/JS、Generic Sensor API（LinearAccelerationSensor→Accelerometer→devicemotion 降级）、Wake Lock API、IndexedDB、Canvas 2D、node:test。

**设计文档:** `docs/superpowers/specs/2026-12-06-punch-power-web-design.md`

---

### Task 1: 存档设计文档与计划

- [x] 写入 `docs/superpowers/specs/2026-12-06-punch-power-web-design.md`
- [x] 写入 `docs/superpowers/plans/2026-12-06-punch-power-web.md`（本文件）
- [x] Commit: `docs: punch-power-web 设计文档与实现计划`

### Task 2: 页面骨架 index.html + style.css

**Files:**
- Create: `power-web/index.html`
- Create: `power-web/style.css`

- [ ] **Step 1: 写 index.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no">
<title>沙包力量统计</title>
<link rel="stylesheet" href="style.css">
</head>
<body>
<div id="error-banner" class="hidden"></div>

<main id="view-idle">
  <h1>🥊 沙包力量统计</h1>
  <p class="tip">把手机固定在沙袋上，点开始后开打。<br>结束后查看震动曲线和力量估算。</p>
  <button id="btn-start" class="big-btn">开始测量</button>
  <section id="history">
    <h2>历史记录</h2>
    <ul id="history-list"></ul>
    <p id="history-empty" class="tip">还没有记录</p>
  </section>
</main>

<main id="view-measure" class="hidden">
  <p class="label">本次时长</p>
  <p id="m-elapsed" class="num">0:00</p>
  <p class="label">已出拳</p>
  <p id="m-count" class="num">0</p>
  <button id="btn-stop" class="big-btn stop">停止</button>
</main>

<main id="view-result" class="hidden">
  <button id="btn-back" class="link-btn">← 返回</button>
  <p class="label">总力量估算</p>
  <p id="r-total" class="num xl">--</p>
  <div class="stat-row">
    <div><p class="label">出拳数</p><p id="r-count" class="num">--</p></div>
    <div><p class="label">单拳最高</p><p id="r-max" class="num">--</p></div>
    <div><p class="label">时长</p><p id="r-dur" class="num">--</p></div>
  </div>
  <canvas id="chart"></canvas>
  <p class="tip">曲线为震动强度（m/s²），红点为识别到的出拳。<br>数值为估算，用于相对比较。</p>
  <button id="btn-again" class="big-btn">再来一组</button>
</main>

<script src="js/logic.js"></script>
<script src="js/db.js"></script>
<script src="js/chart.js"></script>
<script src="js/app.js"></script>
</body>
</html>
```

- [ ] **Step 2: 写 style.css**

```css
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
  background: #12151c; color: #e8eaf0; min-height: 100vh;
  display: flex; flex-direction: column; align-items: center; padding: 16px;
}
main { width: 100%; max-width: 480px; display: flex; flex-direction: column; align-items: center; }
.hidden { display: none !important; }
h1 { font-size: 22px; margin: 24px 0 8px; }
.tip { color: #8a90a0; font-size: 13px; text-align: center; line-height: 1.6; margin: 8px 0 12px; }
.big-btn {
  margin-top: 24px; width: 200px; height: 200px; border-radius: 50%; border: none;
  background: #e5484d; color: #fff; font-size: 26px; font-weight: 700;
  box-shadow: 0 6px 24px rgba(229, 72, 77, .35);
}
.big-btn:active { transform: scale(.96); }
.big-btn.stop { width: 160px; height: 160px; font-size: 22px; background: #3b82f6; box-shadow: 0 6px 24px rgba(59, 130, 246, .35); }
.label { color: #8a90a0; font-size: 13px; margin-top: 18px; }
.num { font-size: 44px; font-weight: 700; font-variant-numeric: tabular-nums; }
.num.xl { font-size: 60px; color: #ffb224; }
.stat-row { display: flex; gap: 28px; margin-top: 4px; }
.stat-row > div { text-align: center; }
.stat-row .num { font-size: 22px; }
#chart { width: 100%; height: 180px; margin-top: 20px; background: #181c26; border-radius: 10px; }
#history { width: 100%; margin-top: 28px; }
#history h2 { font-size: 15px; color: #aab1c2; margin-bottom: 8px; }
#history-list { list-style: none; }
#history-list li {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px;
  background: #181c26; border-radius: 8px; margin-bottom: 6px; font-size: 13px;
}
.h-date { color: #e8eaf0; white-space: nowrap; }
.h-num { color: #8a90a0; flex: 1; }
.del { background: none; border: none; color: #6b7180; font-size: 14px; padding: 4px; }
#error-banner {
  position: fixed; top: 12px; left: 12px; right: 12px; z-index: 10;
  background: #7f1d1d; color: #fff; padding: 10px 14px; border-radius: 8px; font-size: 13px;
}
.link-btn { background: none; border: none; color: #4da3ff; font-size: 14px; padding: 8px 0; margin-bottom: 4px; align-self: flex-start; }
```

- [ ] **Step 3: 验证** — `ls power-web` 两个文件存在即可（纯静态无构建）。
- [ ] **Step 4: Commit** — `feat: 页面骨架与样式（三视图）`

### Task 3: logic.js 纯逻辑（TDD）

**Files:**
- Test: `power-web/tests/logic.test.js`
- Create: `power-web/js/logic.js`

- [ ] **Step 1: 写失败测试 tests/logic.test.js**

```js
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const L = require('../js/logic.js');

test('magnitude 计算三维向量长度', () => {
  assert.equal(L.magnitude(3, 4, 0), 5);
  assert.equal(L.magnitude(0, 0, 0), 0);
});

test('netFromRaw 静止时接近 0，失重时接近 g', () => {
  assert.ok(Math.abs(L.netFromRaw(0, 0, 9.81)) < 1e-6);
  assert.ok(Math.abs(L.netFromRaw(0, 0, 0) - 9.81) < 1e-6);
});

test('PunchDetector 忽略低于阈值的微小震动', () => {
  const d = new L.PunchDetector();
  for (let t = 0; t < 1000; t += 16) d.feed(t, 0.5 + Math.random() * 0.5);
  d.flush();
  assert.equal(d.count, 0);
});

test('PunchDetector 识别单次击打并取峰值', () => {
  const d = new L.PunchDetector();
  d.feed(0, 1.0);
  d.feed(16, 9); d.feed(32, 12.3); d.feed(48, 7);
  d.feed(400, 0.5);
  assert.equal(d.count, 1);
  assert.equal(d.punches[0].peak, 12.3);
  assert.equal(d.punches[0].t, 16);
});

test('PunchDetector 合并窗内的连续峰算一拳', () => {
  const d = new L.PunchDetector();
  d.feed(0, 10); d.feed(100, 15); d.feed(200, 8);
  d.feed(600, 0.5);
  assert.equal(d.count, 1);
  assert.equal(d.punches[0].peak, 15);
});

test('PunchDetector 分隔间隔足够的两次击打', () => {
  const d = new L.PunchDetector();
  d.feed(0, 10); d.feed(400, 0.5);
  d.feed(500, 12); d.feed(900, 0.5);
  assert.equal(d.count, 2);
});

test('flush 结算未完成的击打', () => {
  const d = new L.PunchDetector();
  d.feed(0, 8);
  const p = d.flush();
  assert.equal(d.count, 1);
  assert.equal(p.peak, 8);
});

test('estimateKgf 按系数换算并取整', () => {
  assert.equal(L.estimateKgf(20), 240);
  assert.equal(L.estimateKgf(8.4), 101);
});

test('summarizeSession 汇总拳数/总量/单拳最高', () => {
  const s = L.summarizeSession([{ t: 0, peak: 10 }, { t: 1000, peak: 30 }], 65000);
  assert.deepEqual(s, { punchCount: 2, totalKgf: 480, maxKgf: 360, durationMs: 65000 });
});

test('downsample 降采样且保留峰值', () => {
  const samples = [];
  for (let i = 0; i < 3000; i++) samples.push({ t: i, a: 0.3 });
  samples[1234] = { t: 1234, a: 33.3 };
  const out = L.downsample(samples, 1500);
  assert.ok(out.length <= 1500);
  assert.ok(out.some(p => p.a === 33.3));
});

test('downsample 数据不足时原样返回副本', () => {
  const samples = [{ t: 0, a: 1 }, { t: 1, a: 2 }];
  const out = L.downsample(samples, 1500);
  assert.deepEqual(out, samples);
  assert.notEqual(out, samples);
});

test('formatDuration 格式化 m:ss', () => {
  assert.equal(L.formatDuration(0), '0:00');
  assert.equal(L.formatDuration(5000), '0:05');
  assert.equal(L.formatDuration(65000), '1:05');
  assert.equal(L.formatDuration(600000), '10:00');
});
```

- [ ] **Step 2: 运行确认失败** — `cd power-web && node --test tests/`
  预期：FAIL（`Cannot find module '../js/logic.js'`）

- [ ] **Step 3: 实现 js/logic.js**

```js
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
```

- [ ] **Step 4: 运行确认通过** — `node --test tests/` 预期 12 个测试全绿。
- [ ] **Step 5: Commit** — `feat: 击打检测/降采样/力量换算纯逻辑(含单测)`

### Task 4: db.js 与 chart.js

**Files:**
- Create: `power-web/js/db.js`
- Create: `power-web/js/chart.js`

- [ ] **Step 1: 写 js/db.js（IndexedDB 封装，浏览器环境，Task 5 演示模式做行为验证）**

```js
/* IndexedDB 封装：库 punch-power / 表 sessions(keyPath id 自增) */
(function (root) {
  'use strict';
  const DB_NAME = 'punch-power', STORE = 'sessions', VERSION = 1;
  let _db = null;

  function open() {
    if (_db) return Promise.resolve(_db);
    return new Promise(function (resolve, reject) {
      const req = indexedDB.open(DB_NAME, VERSION);
      req.onupgradeneeded = function () {
        if (!req.result.objectStoreNames.contains(STORE)) {
          req.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
        }
      };
      req.onsuccess = function () { _db = req.result; resolve(_db); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function _tx(mode, fn) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = function () { resolve(req ? req.result : undefined); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }

  function addSession(record) { return _tx('readwrite', function (s) { return s.add(record); }); }

  function getSessions() {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        const out = [];
        const req = db.transaction(STORE).objectStore(STORE).openCursor(null, 'prev');
        req.onsuccess = function () {
          const c = req.result;
          if (c) { out.push(c.value); c.continue(); } else { resolve(out); }
        };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function deleteSession(id) { return _tx('readwrite', function (s) { return s.delete(id); }); }

  root.PowerDB = { open: open, addSession: addSession, getSessions: getSessions, deleteSession: deleteSession };
})(typeof self !== 'undefined' ? self : this);
```

- [ ] **Step 2: 写 js/chart.js（Canvas 折线图）**

```js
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
```

- [ ] **Step 3: 语法验证** — `node --check js/db.js && node --check js/chart.js`
- [ ] **Step 4: Commit** — `feat: IndexedDB 封装与 Canvas 折线图`

### Task 5: app.js 状态机 + 传感器 + demo 模式

**Files:**
- Create: `power-web/js/app.js`

- [ ] **Step 1: 写 js/app.js**

```js
/* UI 状态机 + 传感器接入 + WakeLock + 历史渲染 */
(function () {
  'use strict';
  const L = window.PowerLogic, DB = window.PowerDB, DrawChart = window.DrawChart;
  const C = L.CONFIG;
  const $ = function (id) { return document.getElementById(id); };
  const isDemo = function () { return /[?&]demo\b/.test(location.search); };

  const views = { idle: $('view-idle'), measure: $('view-measure'), result: $('view-result') };
  function showView(name) {
    for (const k in views) views[k].classList.toggle('hidden', k !== name);
  }
  function showError(msg) {
    const el = $('error-banner');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.add('hidden'); }, 6000);
  }

  /* ---- 传感器：统一接口 { start(onSample):Promise(首个数据), stop() } ---- */
  function genericWrapper(Ctor, toNet) {
    let sensor = null;
    return {
      start(onSample) {
        return new Promise(function (resolve, reject) {
          sensor = new Ctor({ frequency: 60 });
          let first = true;
          sensor.addEventListener('error', function (e) {
            reject(e.error || new Error('传感器启动失败'));
          });
          sensor.addEventListener('reading', function () {
            const a = toNet(sensor.x, sensor.y, sensor.z);
            onSample(performance.now(), a);
            if (first) { first = false; resolve(); }
          });
          try { sensor.start(); } catch (err) { reject(err); }
        });
      },
      stop() { if (sensor) { try { sensor.stop(); } catch (e) { /* ignore */ } sensor = null; } },
    };
  }

  function motionWrapper() {
    let handler = null;
    return {
      start(onSample) {
        return new Promise(function (resolve) {
          handler = function (e) {
            const r = e.accelerationIncludingGravity || e.acceleration;
            if (!r || r.x == null) return;
            onSample(performance.now(), L.netFromRaw(r.x, r.y, r.z));
          };
          window.addEventListener('devicemotion', handler);
          resolve();
        });
      },
      stop() { if (handler) { window.removeEventListener('devicemotion', handler); handler = null; } },
    };
  }

  function createSensor() {
    if ('LinearAccelerationSensor' in window) return genericWrapper(window.LinearAccelerationSensor, function (x, y, z) { return L.magnitude(x, y, z); });
    if ('Accelerometer' in window) return genericWrapper(window.Accelerometer, L.netFromRaw);
    if ('DeviceMotionEvent' in window) return motionWrapper();
    return Promise.reject(new Error('此设备/浏览器不支持加速度传感器'));
  }

  /* 演示传感器：底噪 + 每 1~2.2 秒一拳的正弦包络，20 秒后停 */
  function demoWrapper() {
    let timer = null;
    return {
      start(onSample) {
        return new Promise(function (resolve) {
          const t0 = performance.now();
          let nextPunch = 1200 + Math.random() * 800;
          timer = setInterval(function () {
            const t = performance.now();
            let a = (Math.random() - 0.5) * 0.6;
            const dt = t - t0 - nextPunch;
            if (dt >= 0 && dt < 260) {
              a = (18 + Math.random() * 16) * Math.sin((dt / 260) * Math.PI);
            } else if (dt >= 260) {
              nextPunch = t - t0 + 900 + Math.random() * 1300;
            }
            onSample(t, a);
            if (t - t0 > 20000) { clearInterval(timer); timer = null; }
          }, 16);
          resolve();
        });
      },
      stop() { if (timer) { clearInterval(timer); timer = null; } },
    };
  }

  /* ---- 会话 ---- */
  let session = null;
  let wakeLock = null;

  function releaseWakeLock() {
    if (wakeLock) { wakeLock.release().catch(function () {}); wakeLock = null; }
  }

  async function startSession() {
    if (session) return;
    if (!window.isSecureContext && !isDemo()) {
      showError('需要 HTTPS 环境（或 localhost）才能使用传感器');
      return;
    }
    let sensor;
    try {
      sensor = isDemo() ? demoWrapper() : await createSensor();
    } catch (e) {
      showError('传感器不可用：' + e.message);
      return;
    }
    const detector = new L.PunchDetector();
    session = { sensor: sensor, detector: detector, samples: [], tStart: 0, gotData: false, timer: null };
    $('m-count').textContent = '0';
    $('m-elapsed').textContent = '0:00';
    showView('measure');
    if (!isDemo() && navigator.wakeLock) {
      navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; }).catch(function () {});
    }
    try {
      await sensor.start(function (t, a) {
        if (!session || session.sensor !== sensor) return;
        if (!session.gotData) { session.gotData = true; session.tStart = t; }
        const tr = t - session.tStart;
        session.samples.push({ t: tr, a: a });
        detector.feed(tr, a);
        $('m-count').textContent = String(detector.count);
      });
    } catch (e) {
      session = null;
      showView('idle');
      showError('传感器启动失败：' + (e && (e.message || e.name) || '未知错误'));
      return;
    }
    session.timer = setInterval(function () {
      if (!session) return;
      $('m-elapsed').textContent = L.formatDuration(performance.now() - session.tStart);
    }, 500);
    setTimeout(function () {
      if (session && !session.gotData) showError('未收到传感器数据，请确认浏览器支持并允许传感器权限');
    }, 3000);
  }

  function stopSession() {
    if (!session) return;
    const s = session;
    session = null;
    clearInterval(s.timer);
    s.sensor.stop();
    releaseWakeLock();
    s.detector.flush();
    const durationMs = s.gotData ? s.samples[s.samples.length - 1].t : 0;
    const chart = L.downsample(s.samples, C.MAX_CHART_POINTS);
    const record = {
      date: new Date().toISOString(),
      durationMs: Math.round(durationMs),
      punchCount: s.detector.count,
      totalKgf: 0, maxKgf: 0,
      chart: { t: chart.map(function (p) { return Math.round(p.t); }), a: chart.map(function (p) { return Math.round(p.a * 100) / 100; }) },
      punches: s.detector.punches.map(function (p) { return { t: Math.round(p.t), peak: Math.round(p.peak * 100) / 100 }; }),
    };
    const sum = L.summarizeSession(s.detector.punches, durationMs);
    record.totalKgf = sum.totalKgf;
    record.maxKgf = sum.maxKgf;
    renderResult(record);
    DB.addSession(record).then(renderHistory).catch(function (err) { showError('保存失败：' + (err && err.message)); });
  }

  /* ---- 渲染 ---- */
  function renderResult(record) {
    $('r-total').textContent = record.totalKgf + ' kg';
    $('r-count').textContent = record.punchCount + ' 拳';
    $('r-max').textContent = record.maxKgf + ' kg';
    $('r-dur').textContent = L.formatDuration(record.durationMs);
    DrawChart.drawChart($('chart'), record.chart, record.punches);
    showView('result');
  }

  function renderHistory() {
    DB.getSessions().then(function (list) {
      const ul = $('history-list');
      ul.innerHTML = '';
      $('history-empty').classList.toggle('hidden', list.length > 0);
      list.forEach(function (rec) {
        const when = new Date(rec.date);
        const title = (when.getMonth() + 1) + '月' + when.getDate() + '日 ' +
          String(when.getHours()).padStart(2, '0') + ':' + String(when.getMinutes()).padStart(2, '0');
        const li = document.createElement('li');
        li.innerHTML = '<span class="h-date"></span><span class="h-num"></span><button class="del">✕</button>';
        li.querySelector('.h-date').textContent = title;
        li.querySelector('.h-num').textContent = rec.totalKgf + ' kg · ' + rec.punchCount + '拳 · ' + L.formatDuration(rec.durationMs);
        li.querySelector('.h-num').addEventListener('click', function () { renderResult(rec); });
        li.querySelector('.del').addEventListener('click', function () {
          DB.deleteSession(rec.id).then(renderHistory);
        });
        ul.appendChild(li);
      });
    });
  }

  /* ---- 事件绑定 ---- */
  $('btn-start').addEventListener('click', startSession);
  $('btn-stop').addEventListener('click', stopSession);
  $('btn-again').addEventListener('click', startSession);
  $('btn-back').addEventListener('click', function () { renderHistory(); showView('idle'); });

  document.addEventListener('visibilitychange', function () {
    if (!session) return;
    if (document.visibilityState === 'visible') {
      showError('切后台期间数据可能不完整');
      if (!isDemo() && navigator.wakeLock) {
        navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; }).catch(function () {});
      }
    }
  });

  renderHistory();
  if (isDemo()) showError('演示模式：合成数据，20 秒后自动停止');
})();
```

- [ ] **Step 2: 语法验证** — `node --check js/app.js`
- [ ] **Step 3: 桌面全流程手动验证** — 仓库根目录起服务 `npx serve power-web`（或 `python -m http.server`），浏览器开 `http://localhost:8000/?demo`：
  1. 首页显示错误横幅"演示模式"，历史为空
  2. 点开始 → 计时走动，出拳数增长（每 1~2 秒 +1）
  3. 20 秒后 demo 自动停 → 手动点停止也行 → 结果页出现总力量/拳数/红点折线图
  4. 刷新页面 → 历史出现该记录，点击可回看，✕ 可删除
- [ ] **Step 4: Commit** — `feat: 状态机/传感器接入/演示模式/历史渲染`

### Task 6: README 与部署说明

**Files:**
- Create: `power-web/README.md`

- [ ] **Step 1: 写 README.md**

````markdown
# 沙包力量统计（punch-power-web）

手机固定在沙袋上，网页通过加速度传感器统计震动，估算总出拳力量。
零依赖纯静态站点，仅支持 HTTPS 环境（传感器安全要求）。

## 使用

1. 手机（Android + Chrome）打开站点，点「开始测量」
2. 打沙包，结束后点「停止」，查看震动折线图与力量估算
3. 结果自动存入手机浏览器 IndexedDB，首页历史可回看/删除

`?demo` 参数 = 演示模式（合成数据，无需传感器，桌面可调试）。

## 部署（自有服务器）

```bash
# 把整个 power-web 目录（去掉 docs/ 可选）上传到服务器站点目录，例如：
scp -r index.html style.css js/ user@server:/var/www/punch/
```

nginx 站点示例（必须 HTTPS，可用 Let's Encrypt / certbot 签发）：

```nginx
server {
    listen 443 ssl;
    server_name punch.example.com;
    root /var/www/punch;
    index index.html;
}
```

无域名时可用 natapp 等隧道映射本地/内网站点，隧道地址自带 HTTPS。

## 参数标定（js/logic.js 顶部 CONFIG）

- `THRESHOLD_MPS2`：击打判定阈值（默认 2.5 m/s²），误判多→调高，漏判→调低
- `MERGE_MS`：连击合并窗（默认 300ms）
- `KGF_PER_MPS2`：力量换算系数（默认 12），用一个已知参照（如硬打一拳感受数值合理性）微调

## 真机测试清单

- [ ] 手机 Chrome 打开 HTTPS 页面，无报错横幅
- [ ] 开始后计时走动，息屏被阻止（保持亮屏）
- [ ] 轻晃手机不出拳数，用力快速甩动出拳数 +1
- [ ] 打沙包 1~2 组，红点与实际击打节奏吻合
- [ ] 停止后总力量/拳数/曲线正常，切后台再回来有提示
- [ ] 刷新后历史记录还在

## 已知局限

数值为估算（K 系数假设），用于个人相对比较，不代表真实冲击力。
````

- [ ] **Step 2: Commit** — `docs: README 使用与部署说明`

### Task 7: 最终验证

- [ ] `node --test tests/` 全绿
- [ ] `node --check` 所有 js 文件通过
- [ ] 演示模式桌面全流程通过（Task 5 Step 3 清单）
- [ ] Commit（如有收尾改动）

---

## Self-Review 记录

- 规格覆盖：三状态 UI→Task 2/5；传感器降级链→Task 5；阈值/合并窗/K 系数→Task 3 CONFIG；IndexedDB→Task 4/5；降采样保峰→Task 3；WakeLock/切后台/错误提示→Task 5；demo 可测性→Task 5；部署与真机清单→Task 6 ✓
- 占位符扫描：所有步骤含完整代码/命令，无 TBD ✓
- 类型一致性：`punches[{t,peak}]`、`chart{t[],a[]}`、`record` 字段在 Task 3/4/5 间一致；`PowerLogic/PowerDB/DrawChart` 全局名与 script 顺序一致 ✓
