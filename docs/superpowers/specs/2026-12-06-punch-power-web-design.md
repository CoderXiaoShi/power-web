# 沙包力量统计网页（punch-power-web）设计文档

日期：2026-12-06　状态：已确认（用户批准）

## 目标

手机固定在沙袋上，用网页读取加速度传感器统计一段时间内的震动，
估算总出拳力量。红米 10 Pro（Android）+ Chrome 浏览器，自有服务器部署（HTTPS）。

## 硬性约束

- 传感器 API 需 **HTTPS** 安全上下文（localhost 除外）
- 测量期间屏幕必须亮屏：使用 **Wake Lock API**，切后台回来自动补请求
- 传感器读数只是"沙袋+手机"系统的加速度 → 输出为**估算值，用于相对比较**

## 页面与交互（三个状态）

1. **待开始**：标题 + 圆形大按钮「开始测量」+ 底部历史记录列表（日期 / 总力量 / 拳数 / 时长，可点击回看、可删除）
2. **测量中**：大数字实时显示时长与已出拳次数，蓝色「停止」按钮
3. **结果页**：总力量（大数字，kg）+ 拳数 + 单拳最高 + 时长 + 全程震动折线图（Canvas 自绘，击打点标红点）+「再来一组」

## 传感器策略（降级链）

1. `LinearAccelerationSensor`（Generic Sensor API，已去重力，60Hz）→ 直接取幅值
2. `Accelerometer`（Generic Sensor API）→ 幅值减重力 9.81
3. `devicemotion` 事件 → 幅值减重力 9.81
4. 全部不可用 → 错误提示

启动后 3 秒未收到任何数据 → 提示"未收到传感器数据"。

## 击打识别与力量估算（logic.js 纯函数，可单测）

- 净加速度 > 阈值 `2.5 m/s²`（约 0.25g）才算有效击打候选；低于阈值视为微小震动忽略
- **300ms 合并窗**：结算前再次超阈合并为同一拳（取峰值）；窗内持续低于阈值达 300ms 即结算一拳
- 单拳力量：`kg = 峰值加速度(m/s²) × K`，`K = 12 kgf/(m/s²)`，代码常量可标定调整
- 汇总：拳数、总力量（所有拳之和）、单拳最高、时长
- 折线图数据降采样至 ≤1500 点，**逐桶保留 |a| 最大的样本**（保峰不失真）

## 存储与回放

- IndexedDB：库 `punch-power`，表 `sessions`（keyPath `id` 自增）
- 记录字段：`date, durationMs, punchCount, totalKgf, maxKgf, chart{t[],a[]}, punches[{t,peak}]`
- 历史列表倒序；点击回看结果页（含曲线）；单条可删除

## 可测性

- `js/logic.js` 纯逻辑 UMD 双环境（浏览器全局 `PowerLogic` / Node `module.exports`），`node --test` 单测
- `?demo` URL 参数 → 演示传感器（合成出拳数据），桌面浏览器即可验证全流程，无需真机

## 错误处理

- 非 HTTPS 环境点开始 → 提示需 HTTPS
- 传感器启动失败 / 不可用 → 错误横幅提示
- 测量中切后台 → 回到前台提示"数据可能不完整"

## 部署（用户自有服务器）

静态文件（html/css/js）上传服务器，nginx 提供 HTTPS 站点；目录见 README。

## 文件结构

```
power-web/
  index.html        页面结构（三视图容器）
  style.css         深色运动风样式
  js/logic.js       纯逻辑（阈值检测/降采样/换算/格式化）
  js/db.js          IndexedDB 封装
  js/chart.js       Canvas 折线图绘制
  js/app.js         状态机/传感器接入/WakeLock/历史渲染
  tests/logic.test.js  node:test 单元测试
  README.md         部署与真机测试说明
```
