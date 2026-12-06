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

  /* 演示传感器：底噪 + 每 0.9~2.2 秒一拳的正弦包络，20 秒后停 */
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
      showError('传感器启动失败：' + ((e && (e.message || e.name)) || '未知错误'));
      return;
    }
    session.timer = setInterval(function () {
      if (!session) return;
      $('m-elapsed').textContent = L.formatDuration(performance.now() - session.tStart);
    }, 500);
    setTimeout(function () {
      if (session && !session.gotData) showError('未收到传感器数据，请确认浏览器支持并允许传感器权限');
    }, 3000);
    if (isDemo()) setTimeout(function () { if (session) stopSession(); }, 21000); // demo 21 秒后自动出结果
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
  if (isDemo()) {
    showError('演示模式：合成数据，20 秒后自动停止');
    setTimeout(startSession, 300); // demo 自动开始，便于无人工干预的端到端验证
  }
})();
