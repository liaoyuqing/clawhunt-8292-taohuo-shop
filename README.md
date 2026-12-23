# 苔火陶社 · 手作陶器电商店铺

「苔火陶社」是原创虚构的手作陶器品牌。本仓库是 ClawHunt 任务 8292 的整套交付：从三轮需求演化到视觉设计输入、可运行的 React + TypeScript + Vite 参考成品、30 条验收 rubric、三种错版校准、来源授权与真实验证记录。

> 当前唯一有效的购物规则来自 R3：件数折扣先算，快递免运只比较**折后商品额**；窑口自提恒免运费。旧轮次已被取代的口头条款只保留在 `01-brief/r1-original.md`、`r2-original.md` 与 `conflict-resolution.md` 中供追溯，产品界面、测试与对外说明一律以 R3 为准。

## 交付包地图

| 目录 | 内容 | 从哪里读起 |
| --- | --- | --- |
| `01-brief/` | R1/R2/R3 原文、冲突裁决、合并规格、术语、读稿顺序 | `01-brief/README.md` → `merged-spec.md` → `conflict-resolution.md` |
| `02-inputs/` | 6 张原创设计稿（4 桌面 + 2 移动）、设计令牌、96 SKU 目录数据、JSON Schema 与生成/校验/截图脚本 | `02-inputs/design/design-manifest.json`、`data/catalog.json` |
| `03-reference/` | 可直接运行的 Vite 工程：源码、package-lock、种子数据、单元测试、Playwright e2e、字体与许可 | `03-reference/README.md` |
| `04-rubric/` | 视觉 10 + 功能 10 + 定量 10 的 rubric，及三错版校准脚本与证据 | `04-rubric/README.md`、`rubric.json`、`rubric.md` |
| `05-provenance/` | 原创与 AI 训练/评测授权原文、内容与代码许可、逐文件来源表、第三方许可清单 | `05-provenance/README.md`、`AUTHORIZATION.md`、`FILE-SOURCES.csv`、`THIRD-PARTY.csv` |
| `verification/` | check-package 与干净环境重装重跑日志、视口截图、真实运行摘要 | `verification/README.md`、`check-package-output.txt` |
| `tools/check-package.mjs` | 交付包机械自检（结构、数据、设计稿尺寸、rubric、来源、证据） | 在仓库根执行 `node tools/check-package.mjs` |

## 快速验证

需要 Node.js 22 LTS（本次验证使用 v22.22.2；`package.json` 要求 ≥22.12.0）。浏览器测试使用 Playwright Chromium。

```bash
# 1. 交付包机械自检（仓库根目录）
node tools/check-package.mjs
# 2. 数据契约独立校验（可选）
node 02-inputs/scripts/check-catalog.mjs
# 3. 参考成品：安装、单元测试、构建、真实浏览器端到端测试
npm --prefix 03-reference ci
npm --prefix 03-reference test
npm --prefix 03-reference run build
npm --prefix 03-reference run e2e
```

- 单测：6 个文件 / 91 个 Vitest 用例，覆盖计价整数分、目录 URL、购物袋规整、表单校验、幂等键/订单号、核心状态存储。
- e2e：Playwright Chromium，16 个用例，自动 `vite preview`；覆盖目录检索与 URL、售罄/低库存、加购合并持久化、5 个黄金计价场景、结算校验、自提与快递下单、库存冲突零写入、重复提交幂等、回退后再前进。
- 本交付包不包含 `node_modules`、构建产物、浏览器缓存或任何密钥；所有安装与运行结果均来自实际命令，日志位于 `verification/`。

## 业务规则速览（当前生效）

| 项目 | 规则 |
| --- | --- |
| 商品 | 12 器型 × 4 釉色 × 2 规格 ＝ 96 个唯一 SKU；杯/碗/盘/茶器各 3 款 |
| 折扣 | 0–2 件原价；3–4 件 9 折；≥5 件 85 折；`floor((小计分×保留百分比+50)/100)` 按分 half-up |
| 快递运费 | 折后商品额 ≥ ¥399.00 免运；不足收 ¥12.00；不得用折前额或应付额判定 |
| 窑口自提 | 运费恒 ¥0，可选苔火龙窑 · 青岚镇 / 苔火松风窑 · 云溪乡 |
| 应付 | 折后商品额 + 运费，全程整数分，订单保存同一快照 |
| 库存三态 | 0 售罄禁选并解释；1–2 件低库存可购；≥3 件充足；初始分布 32 / 9 / 55 |
| 结算 | 快递：收件人 1–30 字、11 位大陆手机号 `^1[3-9]\d{9}$`、地址 5–120 字；自提：取货窑口合法、取货人、手机；错误逐字段提示且不建单 |
| 提交 | 重读新鲜库存逐行复核；任一售罄/不足整单不成立且零写入；成功后一次写单、逐 SKU 扣库、清车、进确认页 |
| 幂等 | 同一次结算尝试重复双击/回车/多提交/后退前进只成一单、只扣一次库，确认页刷新/前进仍在 |
| 边界 | 纯前端、浏览器 localStorage、无真实支付、无后端/外链/密钥；姓名手机地址皆合成演示数据 |

## 技术结构与边界

- React 19 + TypeScript 5.9 + Vite 8 + React Router 7；状态与业务规则集中在 `03-reference/src/lib/`，界面只调用公开 API。
- 四类浏览器存储：`taohuo.cart.v1`、`taohuo.inventory.v1`、`taohuo.orders.v1`、`taohuo.delivery.v1`。
- 无远程字体/图片/接口：思源宋体、思源黑体按 OFL 1.1 自托管子集；器物插画为项目内原创 SVG 线稿。
- 已知边界：库存与订单为同源本地持久化，不跨设备同步；无后台、无支付、无物流。详见 `03-reference/README.md`。

## 原创、授权与证据

- 项目内容（需求、虚构品牌与文案、合成目录、设计稿、rubric、文档）以 CC BY 4.0 提供；源码、测试与构建脚本以 MIT 提供；字体保留 OFL 1.1。额外的 AI 训练评测与改写授权见 `05-provenance/AUTHORIZATION.md`。
- 逐文件来源见 `05-provenance/FILE-SOURCES.csv`；第三方包许可见 `05-provenance/THIRD-PARTY.csv` 及 `licenses/`。
- 验证事实与日志索引见 `verification/README.md`。本交付包由交付子代理整理，只待主会话复核后提交，不自称已提交。

