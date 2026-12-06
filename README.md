# 沙包力量统计（punch-power-web）

手机固定在沙袋上，网页通过加速度传感器统计震动，估算总出拳力量。
零依赖纯静态站点，仅支持 HTTPS 环境（传感器安全要求）。

## 使用

1. 手机（Android + Chrome）打开站点，点「开始测量」
2. 打沙包，结束后点「停止」，查看震动折线图与力量估算（总力量 / 拳数 / 单拳最高 / 时长）
3. 结果自动存入手机浏览器 IndexedDB，首页历史可回看（含曲线）与删除

URL 加 `?demo` = 演示模式：合成数据自动开始、20 秒后自动出结果，
无需传感器，桌面浏览器即可调试全流程。

## 部署（自有服务器）

```bash
# 把静态文件上传到服务器站点目录，例如：
scp -r index.html style.css js/ user@server:/var/www/punch/
```

nginx 站点示例（**必须 HTTPS**，可用 Let's Encrypt / certbot 签发）：

```nginx
server {
    listen 443 ssl;
    server_name punch.example.com;
    root /var/www/punch;
    index index.html;
}
```

无域名时可用 natapp 等隧道映射，隧道地址自带 HTTPS。

## 参数标定（js/logic.js 顶部 CONFIG）

| 参数 | 默认 | 说明 |
|---|---|---|
| `THRESHOLD_MPS2` | 2.5 | 击打判定阈值（m/s²），误判多→调高，漏判→调低 |
| `MERGE_MS` | 300 | 连击合并窗（ms），窗内再次超阈算同一拳 |
| `KGF_PER_MPS2` | 12 | 峰值加速度→公斤力换算系数，按手感微调 |

## 测试

```bash
# 单元测试（纯逻辑，12 个用例）
node --test tests/logic.test.js

# 端到端（需本机 Chrome，先起服务再跑）
npx serve -l 8377 .
node tests/e2e-cdp.js    # 真实时间驱动 demo 全流程 + 历史持久化 + 删除
```

桌面快速验证：`npx serve -l 8377 .` 后浏览器开 `http://localhost:8377/?demo`。

## 真机测试清单

- [ ] 手机 Chrome 打开 HTTPS 页面，无报错横幅
- [ ] 开始后计时走动，息屏被阻止（保持亮屏）
- [ ] 轻晃手机不出拳数，用力快速甩动出拳数 +1
- [ ] 打沙包 1~2 组，红点与实际击打节奏吻合
- [ ] 停止后总力量/拳数/曲线正常，切后台再回来有提示
- [ ] 刷新后历史记录还在

## 已知局限

数值为估算（K 系数假设），用于个人相对比较，不代表真实冲击力。
iOS Safari 未做适配（传感器权限机制不同），当前面向 Android Chrome。
