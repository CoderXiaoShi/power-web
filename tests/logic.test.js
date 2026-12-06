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
