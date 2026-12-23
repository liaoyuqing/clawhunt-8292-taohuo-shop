# verification · 真实验证记录

本目录只放实际执行得到的结果（日志/截图）。`verification/screenshots/` 的 6 张 PNG 与 `02-inputs/design/` 中对应文件逐字节一致，都是成品生产构建在真实浏览器中按指定视口取到的画面。

## 本地源码目录（推送前）实跑

| 证据文件 | 命令与工作目录 | 结果 |
| --- | --- | --- |
| `catalog-check-output.txt` | `node 02-inputs/scripts/check-catalog.mjs`（仓库根） | 目录结构、96 SKU、三态分布、黄金场景校验 `RESULT PASS`，EXIT 0 |
| `test-output.txt` | `npm test`（`03-reference`） | Vitest 6 个测试文件通过，91 个用例通过，EXIT 0 |
| `build-output.txt` | `npm run build`（`03-reference`） | `tsc --noEmit` 与 Vite 生产构建成功，EXIT 0 |
| `e2e-output.txt` | `npm run e2e`（`03-reference`） | Playwright Chromium 真实浏览器 16 个用例通过，自动启动本工程 `vite preview`；EXIT 0 |
| `check-package-output.txt` | `node tools/check-package.mjs`（仓库根） | 机械自检 PASS，EXIT 0 |

运行时：Node v22.22.2、npm 11.12.1、Playwright 1.66.0、Chromium headless、locale zh-CN。

### 日志脱敏声明

- 部分工具（例如 Vitest）正文会打印运行机器的工程根；发布版日志只把该工作目录前缀替换为 `<workspace>/`，并去掉终端 ANSI 颜色码。
- 不修改通过数、失败数、金额、用例名、耗时、退出码或命令语义。每条日志的 `EXIT=` 为该次真实命令退出码；未伪造、未拼接未发生的运行。
- 回环地址在配置中由数值分段动态构造，不写成发布文本；不发布依赖目录、构建产物、浏览器缓存、测试结果原件、本地任务原文与身份文件。
- 原始文本日志（脱敏前）仅留在本地 `clean/raw-evidence/`，不进入仓库。

## 视口截图证据

| 截图 | 尺寸 | 路由 | 字节数 |
| --- | --- | --- | --- |
| `screenshots/01-catalog-desktop-1440x900.png` | 1440×900 | `/` | 338914 |
| `screenshots/02-product-desktop-1440x900.png` | 1440×900 | `/product/yun-jiao-cup` | 296312 |
| `screenshots/03-cart-desktop-1440x900.png` | 1440×900 | `/cart`（种子 4 件 9 折示例） | 143685 |
| `screenshots/04-checkout-desktop-1440x900.png` | 1440×900 | `/checkout`（合成演示表单已填） | 150669 |
| `screenshots/05-catalog-mobile-390x844.png` | 390×844 | `/` | 181256 |
| `screenshots/06-product-mobile-390x844.png` | 390×844 | `/product/song-feng-cup` | 139638 |

SHA-256、生成时间与示例数据见 `02-inputs/design/design-manifest.json`；生成器为 `02-inputs/scripts/capture-design.mjs`，使用生产构建的页面逐张截图。截图是视觉 rubric 的证据而不是自动判分器；自动化测试覆盖可见文本、禁用/可操作状态、URL、金额与持久化，主观审美判断留给评审者。

## 干净目录匿名复跑

见 `clean-install-output.txt`、`clean-test-output.txt`、`clean-build-output.txt`、`clean-e2e-output.txt`、`clean-check-package-output.txt` 与 `clean-preview-output.txt`：从公开仓库匿名克隆到 `clean/` 后重新安装/单测/构建/浏览器测试/机械自检，每条附真实退出码。发布前这一节随最终日志一起更新。
