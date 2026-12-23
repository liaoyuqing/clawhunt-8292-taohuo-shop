# 03-reference · 苔火陶社参考成品

可直接运行的纯前端手作陶器电商：React 19 + TypeScript 5.9 + Vite 8 + React Router 7，Vitest 单元测试与 Playwright Chromium 端到端测试。无后端、无支付、无外部接口、无密钥、无远程字体。

## 运行环境

- Node.js 22 LTS；本次实际验证 `v22.22.2`。`package.json` 的 `engines.node` 为 `>=22.12.0`。
- npm（随 Node 22 提供）。`package-lock.json` 已锁定 79 个安装依赖条目（含各平台可选二进制），`npm ci` 可复现。
- Playwright Chromium 由 `@playwright/test` 驱动；本机缓存已有浏览器时无需额外下载，新环境先执行 `npx playwright install chromium`。
- 不依赖任何运行时环境变量、API key 或网络服务；所有数据随源码打包。

## 命令

在本目录（`03-reference/`）执行：

| 命令 | 作用 |
| --- | --- |
| `npm ci` | 严格按 lock 干净安装；跳过脚本可用环境变量但本项目无需特殊参数 |
| `npm test` | Vitest 单测 6 文件 91 用例，`vitest run`，默认退出即结束 |
| `npm run typecheck` | `tsc --noEmit`，含 src、e2e 与配置文件 |
| `npm run build` | `tsc --noEmit && vite build`，产物在 `dist/` |
| `npm run preview` | Vite 静态预览；默认 4173，可追加 `-- --host <地址> --port <端口> --strictPort` |
| `npm run e2e` | Playwright 16 用例；自动启动本工程 `vite preview`（专用端口 4317，`reuseExistingServer: false`），退出后关闭；可用 `E2E_BASE_URL` 指向已运行的同类预览服务 |
| `npm run test:watch` | Vitest 监听模式，仅供开发 |
| `npm run sync:catalog` | 将 `../02-inputs/data/catalog.json` 复制到 `src/data/catalog.json`（两者当前逐字节一致） |
| `npm run dev` | Vite 开发服务，支持 history fallback；仅本地开发 |

Playwright 配置：Chromium headless、`zh-CN`、`Asia/Shanghai`、`reducedMotion: reduce`、桌面视口 1440×900、workers=1、retries=0；JSON 报告 `test-results/e2e-results.json`，失败 trace/截图在 `test-results/artifacts/`（运行产物不入库）。`e2e-run.log` 是运行记录，已在根 `.gitignore` 中排除，验证证据由交付根 `verification/` 保存。

## 路由与页面

| 路由 | 页面 | 关键行为 |
| --- | --- | --- |
| `/` | `CatalogPage` 目录（根即目录） | 原创叙事封面、搜索、器型/釉色多选、仅看有货、排序、结果计数、空态建议、分页? 无分页，全部匹配一次显示；URL 查询同步 |
| `/product/:slug` | `ProductPage` 详情 | 4×2 釉色×规格实时库存矩阵、售罄禁用原因、低库存、规格/价格联动、数量与加入购物袋；未知 slug 回退提示 |
| `/cart` | `CartPage` 购物袋 | 行明细、数量增减/移除/清空、同 SKU 合并且不超库存、快递/窑口自提切换、实时件数折扣与运费、空态与脏数据容错 |
| `/checkout` | `CheckoutPage` 结算 | 明细/合计、快递表单或自提取货信息、逐字段校验、库存冲突面板、提交锁/幂等 requestKey；空车显示空态 |
| `/order/:id` | `OrderPage` 确认页 | 从本地订单按 id 读取，显示订单号、行明细、计价快照、配送/脱敏手机、刷新/前进仍保留；不存在显示找不到订单 |
| 其他 | `NotFoundPage` | 明确提示并回目录 |

## 业务规则实现位置

- `src/lib/types.ts`：数据契约类型（Catalog、Item、Sku、Glaze、Rules、PricingBreakdown、Order、DeliveryInfo、StockConflict 等）。
- `src/lib/catalogView.ts`：默认查询、URL 解析/序列化、关键词/釉色/有货过滤、排序、有效库存与可选 SKU 计数；`parseCatalogQuery`/`serializeCatalogQuery` 同步 `q`、`form`、`glaze`、`stock=in`、`sort`。
- `src/lib/pricing.ts`：`roundHalfUpPercent`、`tierForPieces`、`computePricing`；整数分 half-up 折扣；快递只看折后商品额是否 ≥39900 分，自提恒 0。
- `src/lib/cart.ts`：`mergeOnAdd`（同 SKU 合并、库存上限）、`normalizeCart`（脏数据丢弃/截断）、`enrichCart`（行总额、低库存/到上限标记）。
- `src/lib/checkout.ts`：`validateCheckout(method, form, catalog)` 返回逐字段错误映射；手机 `^1[3-9]\d{9}$`；自提不校验地址。
- `src/lib/shop.ts`：`createShop(catalog, storage, deps)` 的唯一业务入口。`placeOrder({requestKey, lines, form, method})`：合并输入 → 从 storage 重读最新库存/订单 → 按 requestKey 幂等 → 表单校验 → 空车 → 逐行新鲜库存校验 → 一次性写库存、订单并移除购物袋 → 返回 `ok`/`duplicate`/`conflict`/`invalid`/`empty`。
- `src/lib/storage.ts`：浏览器 localStorage 适配与内存存储工厂；四键与 key 名。
- `src/lib/ids.ts`：`makeRequestKey`（crypto.randomUUID 或回退）与 `TF-YYYYMMDD-XXXX` 订单号。
- `src/lib/format.ts`：人民币分→`¥xx.xx`、本地时间格式化。
- `src/state/shop.tsx`：React Context 桥接 `createShop`，使全部页面共享同一 store 并订阅变化。

### 计价口径

```text
pieces = Σ 行数量
subtotalCents = Σ (单价分 × 行数量)
keepPercent: <3 件 100；3–4 件 90；≥5 件 85
discountedMerchandiseCents = floor((subtotalCents × keepPercent + 50) / 100)
discountCents = subtotalCents − discountedMerchandiseCents
shippingCents = express ? (discountedMerchandiseCents >= 39900 ? 0 : 1200) : 0
totalCents = discountedMerchandiseCents + shippingCents
```

示例（均有单测与 e2e）：2 件小计 38000 → 折后 38000 → 快递 39200 / 自提 38000；4 件小计 43750 → 折 4375 → 折后 39375 → 快递 40575 / 自提 39375；3 件小计 32850 → 折后 29565 → 快递 30765；5 件小计 54750 → 折后 46538 → 快递 46538（≥39900 免运）。

## 数据

- 权威输入：`../02-inputs/data/catalog.json`（35 KB 左右，JSON 结构说明见 `../02-inputs/schema/README.md`）。`src/data/catalog.json` 为同步副本；`scripts/sync-catalog.mjs` 与 `../02-inputs/scripts/check-catalog.mjs` 校验两份内容一致。
- 12 器型：杯 C01 云脚杯、C02 松风杯、C03 月白压手杯；碗 B01 苔痕饭碗、B02 霜降大碗、B03 山霭汤碗；盘 P01 溪石平盘、P02 莲瓣浅盘、P03 松烟圆盘；茶器 T01 鹤颈壶、T02 公道分茶杯、T03 藏茶罐。
- 4 釉色：SW 雪白、MG 苔绿、OC 赭石、IG 靛灰；每款 2 规格 01/02；SKU `TH-<item>-<glaze>-<spec>`。
- 初始库存三态：售罄（0）32 个、仅余 1–2 件 9 个、充足（≥3）55 个，总 96，在库 64。B02 全售罄，是整器售罄的固定例子。
- 目录含 `rules`（阈值、折扣档、手机正则）、`goldenScenarios`（5 个独立期望值）、`pickupPoints`（苔火龙窑 · 青岚镇、苔火松风窑 · 云溪乡）。

## 持久化与状态模型

| storage key | 形状 | 容错 |
| --- | --- | --- |
| `taohuo.cart.v1` | `[{ sku: string, qty: number }]` | 非数组→[]；非对象/未知 SKU/库存≤0 丢弃；qty 向下取整、正数合并、按库存截断；过滤后空则移除键 |
| `taohuo.inventory.v1` | `{ [skuCode]: number }` | 只接受已知 SKU；非负整数、不超过种子库存；非法忽略并回退种子 |
| `taohuo.orders.v1` | `Order[]` | 非数组→[]；只接受带 id/requestKey 的对象；确认页按订单 id 查询 |
| `taohuo.delivery.v1` | `{ method: 'express'\|'pickup', pickupPointId: string }` | 方法非法回退 express，未知窑口回退首个合法取货点 |

购物袋、库存、订单、配送选择更新后立即写入 localStorage；另一个标签页的库存扣减在提交时会被重新读取，因此旧结算页不能用旧值通过。状态变化通过订阅通知 React 重绘。

## 提交幂等与原子效果

- Checkout 组件挂载时生成 `requestKey`；同步提交锁使同一帧内的双击、回车、多次 `requestSubmit()` 只有一个进入 `placeOrder`，重复者复用同一个请求键。
- `placeOrder` 对同一 requestKey 已存在订单直接返回 `duplicate` 与该订单，不改库存/购物袋/订单。
- 表单错误返回 `invalid`；购物袋合并后为空返回 `empty`；任一 SKU 未知/售罄/数量超库存返回 `conflict`，列出全部冲突与当前可用数。以上失败路径均不写入任何存储、不清车。
- 全部通过：同步计算新库存与订单；一次调用链内写 `taohuo.inventory.v1`、`taohuo.orders.v1`、移除 `taohuo.cart.v1`，更新内存状态并只通知一次；随后导航到订单确认页。
- 成功后按浏览器后退：`/cart` 从空存储显示空车；按前进回同一订单；访问 `/checkout` 无车可提交。订单页刷新从 localStorage 读回。

## 视觉实现

- `src/styles.css` 与 `../02-inputs/design-tokens.json` 共用 token：米白 #F5F0E6、纸白 #FAF7F0、墨 #26231D、苔绿 #47543C、火痕赭 #B4553A；四釉色样式与器物线稿配色一致。
- 字体：`public/fonts/taohuo-serif-sc.woff2`（显示标题）与 `taohuo-sans-sc.woff2`（正文/数字），为 Noto Serif SC / Noto Sans SC 的本地子集，OFL 1.1 文本随附；`@font-face` 只引用同源 `/fonts/`。
- 线条插画 `src/components/VesselArt.tsx` 全为原创内联 SVG，无外部图片；`Icons.tsx` 为原创线性图标。
- 断点：1120/980/820/620/370；目录桌面 4 列 → 宽屏以下 3 列 → 平板 2 列 → 移动 1 列；最小按钮高度约 48px，键盘 focus-visible 赭色轮廓，支持 reduced-motion。

## 测试结构

```text
src/lib/pricing.test.ts        21  折分档、half-up、运费基数、自提、参数校验
src/lib/catalogView.test.ts    18  URL 解析/序列化、过滤、排序、库存三态、计数
src/lib/cart.test.ts           12  合并、库存上限、脏数据规整、行小计/低库存
src/lib/checkout.test.ts        9  快递/自提校验、手机正则、字段标签
src/lib/ids-format.test.ts      9  订单号格式/唯一、请求键、金额/日期格式化
src/lib/shop.test.ts           22  加购合并上限、持久化、计价、幂等、库存冲突原子性、格式容错
合计                            91
```

`e2e/`：

- `catalog.spec.ts`（3）：全量 12 款/96 SKU/三态、搜索筛选排序 URL/刷新/后退/深链/空态与建议。
- `cart-pricing.spec.ts`（8）：详情矩阵售罄/低库存/禁选原因、加购合并/持久化、5 个黄金场景、非法本地数据清理、空车 CTA。
- `checkout-order.spec.ts`（5）：快递与自提字段校验、快递成功与回退、同帧 5 次提交幂等、自提回车成功、跨标签页库存冲突与调整重提。
- `helpers.ts`：仅测试辅助（种子状态、localStorage 读取、填表、卡片编码提取）；不包含藏起来的业务实现。

真实运行输出与干净重装重跑证据保存在交付根 `verification/`；生成脚本在 `scripts/`：

- `scripts/build-fonts.py`：可选维护脚本，记录官方 Noto TTF 子集化流程；不在安装或构建时执行，也不需网络。
- `scripts/sync-catalog.mjs`：权威目录复制到 src。

## 已知边界

- 购物袋、库存、订单与配送选择均在浏览器 localStorage 中，属于单源本地状态，不跨设备/浏览器配置同步；供视觉验收和功能演示，不构成真实交易系统。
- 不接真实支付、短信、物流或后台；姓名/手机/地址预填为合成演示数据。
- 商品列表无服务端分页（数据仅 12 款）；未知 slug/订单回退到明确提示，不静默崩溃。
- `src/data/catalog.json` 需与 `../02-inputs/data/catalog.json` 同步；若改输入，运行 `npm run sync:catalog` 与 `../02-inputs/scripts/check-catalog.mjs`。

## 许可

参考代码、测试与构建脚本为 MIT（交付根 `05-provenance/licenses/MIT.txt`）；自托管字体为 SIL OFL 1.1（同目录及 `public/fonts/` 内附文本）；第三方 npm 包许可见 `../05-provenance/THIRD-PARTY.csv`；内容与项目原创授权见 `../05-provenance/AUTHORIZATION.md`。

