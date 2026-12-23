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
- 原始文本日志（脱敏前）与临时预览脚本仅留在交付工作目录之外的本地证据暂存区；不写入匿名克隆树，不进入仓库。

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

以下六份日志来自同一次匿名复跑：`git clone --depth 1 --branch main` 公开仓库到 `clean/`（初始发布树，追踪 109 个文件，HEAD 对应队列首次发布），在该克隆内执行；原始输出存于交付工作目录之外的本地证据暂存区，发布版只把克隆根前缀替换为 `<workspace>/clean/`、`03-reference` 内前缀替换为 `<workspace>/` 并去 ANSI，不改计数、金额、耗时或退出码。

| 干净克隆证据文件 | 命令（克隆内工作目录） | 真实运行结果 |
| --- | --- | --- |
| `clean-install-output.txt` | `npm ci`（`03-reference`） | `added 53 packages in 2s`；锁文件 79 条含跨平台可选包，Windows 实际安装 53 包；EXIT 0 |
| `clean-test-output.txt` | `npm test`（`03-reference`） | Vitest 6 文件、91 用例通过，Duration 799ms；EXIT 0 |
| `clean-build-output.txt` | `npm run build`（`03-reference`） | `tsc --noEmit` 通过；Vite 8.4.5 转换 45 模块，built in 725ms；EXIT 0 |
| `clean-e2e-output.txt` | `npm run e2e`（`03-reference`） | Playwright Chromium 真实浏览器 16 用例通过，16 passed (34.4s)，测试自动启动本工程预览；EXIT 0 |
| `clean-check-package-output.txt` | `node tools/check-package.mjs`（`clean`） | 对初始匿名克隆树机械自检 38 / 38 PASS，FAIL 0；EXIT 0 |
| `clean-preview-output.txt` | `node ../raw-evidence/preview-smoke.mjs`（`03-reference`；脚本启动 `npm run preview` 于动态构造的回环地址、端口 4327、strictPort） | `GET / -> HTTP_STATUS=200`，HTML 615 字节，`HTML_HAS_ROOT=1`，`HTML_HAS_BUILT_JS=1`，`PREVIEW_STDOUT_NONEMPTY=1`；EXIT 0 |

最终同步只新增这六份日志并更新自检记录、逐文件来源表与本说明，不改应用代码或测试。最终树在交付根再次运行机械自检，详见 `check-package-output.txt`。

提案点名的 `ac2-clean-run.txt` 是上述六份真实日志的逐字汇总（只加分隔标题与脱敏说明），不是一次额外运行；分文件与原命令对应关系仍以上表为准。
