# 苔火陶社 · 验收 rubric（30 条）

> 苔火陶社 · Clawhunt 8292 验收 rubric · v1.0.0。30 条各 1 分，满分 30；二值判定：期待全部满足且无否证据列情形即通过；视觉评审人按截图独立判定并保留理由。

验收对象：`03-reference/` 参考成品与其证据；输入基线：`02-inputs/data/catalog.json` v1.0.0（seed 8292）。证据路径相对交付仓库根。

## 判分规则

- 30 条各 1 分：视觉设计 10（VIS-01～10）、功能行为 10（FUN-01～10）、定量验收 10（FIN-01～10）。
- 每条为二值判定：期待全部满足且不存在「否的证据」所列情况记通过（1），否则不通过（0）。部分满足按不通过处理并记录缺口。
- 视觉项由评审人对照设计稿与真实截图判定，保留通过/否理由；功能/定量项优先采用可复跑的单元测试、e2e 与独立脚本，再辅以人工抽查。
- 三种错版反例用于校准判定器：CAL-01 折前额免运挑战 FIN-02；CAL-02 售罄仍可加购挑战 FUN-03；CAL-03 非幂等提交挑战 FIN-09。校准结果见 `calibration/evidence/`，不计入 30 条分数。

## 汇总

| 维度 | 条目 |
| --- | --- |
| 视觉设计 | VIS-01 原创品牌识别与整体手作气质；VIS-02 色彩令牌落地与对比；VIS-03 字体层次、数字呈现与本地自托管；VIS-04 桌面目录首屏与四列器物卡；VIS-05 桌面详情构图、选项矩阵与选中状态；VIS-06 桌面购物袋行明细与金额摘要；VIS-07 桌面结算表单、错误态与摘要并列；VIS-08 390×844 移动目录可用与无溢出；VIS-09 390×844 移动详情矩阵、线稿与购买路径；VIS-10 一致的状态语言、焦点与空/错/确认态 |
| 功能行为 | FUN-01 路由与全量目录可访问；FUN-02 关键词/器型/釉色/有货筛选与排序；FUN-03 售罄组合禁选并给出原因，低库存可购；FUN-04 购物袋同 SKU 合并、限库存、持久化；FUN-05 购物袋增/减/移除/清空、空态与脏数据容错；FUN-06 配送方式与自提点选择、持久化与实时计价；FUN-07 快递/自提表单逐字段校验；FUN-08 提交逐行读取新鲜库存，冲突整单不成立且零写入；FUN-09 同一次结算的幂等与防双击/回车/回退重复成单；FUN-10 成功原子落单、清车、确认页与刷新/前进恢复 |
| 定量验收 | FIN-01 件数折扣分档与整数分 half-up 公式；FIN-02 免运基数只能是折后商品额（错版 CAL-01）；FIN-03 黄金场景与半分边界全部精确；FIN-04 金额恒等式、两位小数展示与订单快照精度；FIN-05 目录完整性、三态与在库数量可复算；FIN-06 同 SKU 合并与库存上限的数字边界；FIN-07 目录结果计数与排序的定量真值；FIN-08 库存冲突零变化与重提精确扣减（数值守恒）；FIN-09 幂等数值不变量：1单、1次扣减、0重复；FIN-10 成功下单的库存守恒与订单快照定量 |

## 视觉设计（10 条）

### VIS-01 · 原创品牌识别与整体手作气质

- **期待值（通过条件）**：目录、详情、购物车、结算与移动端维持「苔火陶社」同一识别：宋体大标题、陶土纸感底色、窑口编辑叙事与原创器物线稿构成安静的手作陶器品牌，而不是通用 SaaS 模板；页头品牌名与字样在目录/详情可辨。
- **否的证据（出现即判否）**：出现他牌/图库照片/水印；品牌名缺失或被模板套话取代；详情线稿与所售器型（杯/碗/盘/茶器）明显不符。
- **检查法**：将 02-inputs/design 六张 PNG 与浏览器 1440×900、390×844 真实渲染对照；查 DOM 品牌标题、页面角色与 VesselArt SVG 源；由视觉评审按清单记录通过/否。
- **证据入口**：02-inputs/design/01～06 PNG；03-reference/src/components/VesselArt.tsx；src/components/Header.tsx；verification/screenshots/

### VIS-02 · 色彩令牌落地与对比

- **期待值（通过条件）**：背景、纸面、墨色、苔绿行动、火痕赭点睛与四釉色展示值和 02-inputs/design-tokens.json 一致；正文/按钮/错误在对应底色上清晰可辨，状态不只靠色差。
- **否的证据（出现即判否）**：出现未登记的霓虹/高饱和大面积色；CSS 与设计令牌关键色值不一致；正文或按钮低对比到难读；仅用颜色区分售罄/选中。
- **检查法**：解析 design-tokens.json 与 styles.css :root 对照关键色；视觉审阅设计稿/实测截图；读 DOM aria-pressed/disabled 与文本状态说明。
- **证据入口**：02-inputs/design-tokens.json；03-reference/src/styles.css；e2e cart-pricing/catalog 断言

### VIS-03 · 字体层次、数字呈现与本地自托管

- **期待值（通过条件）**：标题为 Noto Serif SC 的清晰字阶，正文/表单/价格为 Noto Sans SC；大标题与 lead/正文/eyebrow/按钮层次可感；价格、库存、合计使用 tabular numbers 对齐；woff2 由同源 /fonts/ 加载，无缺字方框与远程字体请求。
- **否的证据（出现即判否）**：标题回退为系统默认无衬线或字形溢出换行破碎；woff2 404/方框字；价格小数位跳动或数字不对齐；浏览器请求外部字体 CDN。
- **检查法**：document.fonts.ready 后检查 document.fonts.check('16px Noto Serif SC') 等；vite build 产物包含 WOFF2；Playwright 监听请求均同源；对照 6 张截图字阶；扫描源确认无远程字体 URL。
- **证据入口**：public/fonts/*；src/styles.css @font-face；verification/check-package-output.txt；verification/screenshots/

### VIS-04 · 桌面目录首屏与四列器物卡

- **期待值（通过条件）**：1440×900 下页头不拥挤，首屏有清楚的品牌/编辑主题，筛选区与结果计数可读，器物卡在约 1240px 容器内呈四列；卡片线稿、名称、起价、釉色/库存标签层级清楚且无裁切或横向滚动。
- **否的证据（出现即判否）**：卡片挤压、标题/按钮截断、网格少于四列或明显非等宽；页面出现横向滚动条；售卖状态/价格难以辨认。
- **检查法**：1440×900 真实浏览器截图与 01-catalog-design 同视口对照；测 main/catalog-grid 的 getBoundingClientRect、列数、scrollWidth≤clientWidth；视觉评审。
- **证据入口**：02-inputs/design/01-catalog-desktop-1440x900.png；verification/screenshots/；e2e/catalog.spec.ts

### VIS-05 · 桌面详情构图、选项矩阵与选中状态

- **期待值（通过条件）**：1440×900 详情页主图/线稿与文本信息层次分明，釉色与规格构成清楚的选择矩阵；三态（可选/低库存/售罄）在视觉上可区分且均有文字，选中项有边框/底面与 aria 状态，购买主按钮突出。
- **否的证据（出现即判否）**：线稿过大或过小失衡；选项挤成不可读的小字；选中只靠颜色或不可区分；售罄与可售外观相同且无解释。
- **检查法**：对照 02-product-desktop；检查两栏布局与实际元素坐标；视觉评审选中态；读按钮 aria-label/aria-pressed/disabled 与原因文本；e2e cart-pricing 详情断言。
- **证据入口**：02-inputs/design/02-product-desktop-1440x900.png；src/pages/ProductPage.tsx；e2e/cart-pricing.spec.ts

### VIS-06 · 桌面购物袋行明细与金额摘要

- **期待值（通过条件）**：1440×900 购物袋行信息按「器物/釉色/规格/单价/数量/行小计」排布，操作（步进/移除/清空）清楚；摘要中件数、小计、折扣、折后商品额、运费、应付层级分明，折扣/免运提示语境正确且不误导。
- **否的证据（出现即判否）**：行内容重叠或 SKU/规格被截断；折扣或运费藏起来无法与应付对上；空车仍显示无意义合计；按钮难以识别。
- **检查法**：对照 03-cart-desktop；视觉评审层级；DOM 核对每个行摘要字段齐全及金额文案；e2e cart-pricing 的 5 场景金额断言与截图。
- **证据入口**：02-inputs/design/03-cart-desktop-1440x900.png；src/pages/CartPage.tsx；e2e/cart-pricing.spec.ts

### VIS-07 · 桌面结算表单、错误态与摘要并列

- **期待值（通过条件）**：1440×900 结算页将收件人/手机/地址（或自提信息）组织成可读表单，标签、必填提示与内联错误在字段附近；侧边摘要与购物车金额口径一致；提交主按钮明显，空车/冲突态不显示误导性可提交动作。
- **否的证据（出现即判否）**：表单标签与输入脱节、错误仅弹窗或不可见；摘要遮挡主表单；错误红字对比过低或与字段不对应；空车仍显示有效提交按钮。
- **检查法**：对照 04-checkout-desktop；填错字段截图并检查 DOM aria-invalid/aria-describedby；视觉评审；e2e checkout-order 的校验/冲突用例。
- **证据入口**：02-inputs/design/04-checkout-desktop-1440x900.png；src/pages/CheckoutPage.tsx；e2e/checkout-order.spec.ts

### VIS-08 · 390×844 移动目录可用与无溢出

- **期待值（通过条件）**：390×844 目录视口无横向溢出，卡片按单列重排并保留足够内边距；标题不截断、筛选控件与卡片间距清楚；文字与触控目标无需放大即可读/点，主操作可达。
- **否的证据（出现即判否）**：出现横向滚动条或页面缩成桌面比例；控件互相覆盖、文字过小/出框；按钮/筛选目标难以点中。
- **检查法**：390×844 Chromium 截图与 05-catalog-mobile 对照；测 scrollWidth、卡片宽度、关键目标尺寸；视觉评审；可用 e2e 视口复跑关键检索流程。
- **证据入口**：02-inputs/design/05-catalog-mobile-390x844.png；verification/screenshots/；src/styles.css 媒体查询

### VIS-09 · 390×844 移动详情矩阵、线稿与购买路径

- **期待值（通过条件）**：390×844 详情保留器物辨识与叙事层次，线稿不压扁/溢出；8 个组合按钮可读可点，售罄禁用和低库存文案清楚；规格/釉色切换与主购买按钮顺序合理，无内容遮挡。
- **否的证据（出现即判否）**：线稿/标题出框；矩阵两列挤到字重叠或需要横向滑动；售罄原因消失；主按钮被挤出首屏或被遮挡无法操作。
- **检查法**：390×844 截图与 06-product-mobile 对照；读计算样式、边框盒与元素位置、触控尺寸；视觉评审；DOM 检查 aria-label 原因。
- **证据入口**：02-inputs/design/06-product-mobile-390x844.png；src/pages/ProductPage.tsx；src/styles.css

### VIS-10 · 一致的状态语言、焦点与空/错/确认态

- **期待值（通过条件）**：低库存/售罄/新作/选中/字段错误/库存冲突/订单确认复用同一套色彩与排版语言；键盘焦点持久可见、有跳至内容链接；空车/空结果/找不到订单有明确说明与返回动作；reduced-motion 下无干扰动效且内容不消失。
- **否的证据（出现即判否）**：某状态裸样式或破版；焦点不可见；空态只有空白或死路；冲突/错误只写控制台；减弱动效时主内容不可见。
- **检查法**：键盘 Tab 走查目录→详情→购物车→结算→确认，观察 focus-visible；模拟空结果/空车/非法订单 id/库存冲突并截图；DevTools reducedMotion=reduce 查看动画；对照 tokens states；视觉评审。
- **证据入口**：src/styles.css；src/components/Layout.tsx；各页面空错态；e2e/checkout-order.spec.ts 冲突用例

## 功能行为（10 条）

### FUN-01 · 路由与全量目录可访问

- **期待值（通过条件）**：根路径直接展示目录；/product/:slug、/cart、/checkout、/order/:id 可达且有内容；目录 12 款可逐一点开详情，每款详情提供 4 釉色×2 规格=8 个组合，共 96 个唯一 SKU；未知路径与未知 slug/订单 id 有说明页而不崩溃。
- **否的证据（出现即判否）**：根路径空白或重定向到非目录；任一详情报错/异常；组合数量不足 8 或 SKU 重复；未知路由白屏。
- **检查法**：运行单测与 e2e；遍历目录 .card-link href 并打开全部 12 个详情统计 SKU 按钮与 data；读 App.tsx 路由；访问未知路径。
- **证据入口**：03-reference/src/App.tsx；src/pages/*；verification/e2e-output.txt；02-inputs/scripts/check-catalog.mjs

### FUN-02 · 关键词/器型/釉色/有货筛选与排序

- **期待值（通过条件）**：搜索按器物名或任一釉色名不区分大小写包含匹配；器型、釉色多选取并集且不同维度交集；釉色/仅看有货只保留当前实际有库存的器物；四种排序稳定正确；无结果给出空态、清空动作与可用建议。
- **否的证据（出现即判否）**：搜「杯」不命中、组合筛选把无库存器物放出、排序次序错/价格比较错误；筛选控件与结果不符；空态是死路。
- **检查法**：Vitest catalogView 用例；Playwright 搜索「杯」+茶器→清空→釉色 SW/IG→price-asc→仅看有货→深链→空态建议「苔绿」的完整路径，核对卡片编码、顺序与计数。
- **证据入口**：src/lib/catalogView.ts 与 catalogView.test.ts；e2e/catalog.spec.ts；verification/e2e-output.txt

### FUN-03 · 售罄组合禁选并给出原因，低库存可购

- **期待值（通过条件）**：详情页库存为 0 的组合 disabled、不可加入且可见原因（售罄/整器售罄）；1–2 件组合仍可选并显示「仅余 N 件」；≥3 件充足；默认落到首个有库存组合；整器售罄不提供有效购买动作。售罄可加购错版 CAL-02 不能通过本项。
- **否的证据（出现即判否）**：售罄按钮仍 enabled 或可经程序/点击加入；无原因文本；低库存被误禁；整器售罄仍显示可买；默认选中售罄组合。
- **检查法**：读 ProductPage 与库存规则；e2e 断言 B02 整器售罄、T02 苔绿禁用、C02 MG-02 低库存可购上限2、C01 靛灰禁用；运行 CAL-02 校准变异确认售罄可加购会使本项不通过。
- **证据入口**：e2e/cart-pricing.spec.ts 详情用例；src/pages/ProductPage.tsx；src/lib/cart.ts；04-rubric/calibration/evidence

### FUN-04 · 购物袋同 SKU 合并、限库存、持久化

- **期待值（通过条件）**：对同一 SKU 多次加购合并为一行并累加数量，达到有效库存后拒绝再加并显示提示；购物袋件数角标等于所有行数量；刷新后购物袋仍保留；详情数量上限不超过实时库存；切换组合时选择状态合法。
- **否的证据（出现即判否）**：生成重复行或丢数量；可超过库存；达到上限无反馈；刷新丢失或回到种子；详情可提交超出库存。
- **检查法**：Vitest cart/shop 用例（mergeOnAdd 与 addToCart）；Playwright 将 C03-SW-01 加两次得一行4件、C02-MG-02 上限2再点报错、刷新保持，核对 localStorage 与角标。
- **证据入口**：src/lib/cart.ts、shop.test.ts；e2e/cart-pricing.spec.ts；taohuo.cart.v1

### FUN-05 · 购物袋增/减/移除/清空、空态与脏数据容错

- **期待值（通过条件）**：购物袋内每行可增减（减至0或移除动作删除）、整袋可清空；金额随行数与件数即时重算；空车展示空态与返回目录入口，不显示可提交结算；加载时非数组、未知 SKU、售罄/超库存条目会被清理/截断，页面不崩。
- **否的证据（出现即判否）**：数量变负/重复行/删了仍显示；合计不更新；空车仍有有效表单；恶意或旧 localStorage 导致白屏或保留售罄商品。
- **检查法**：Vitest normalizeCart/merge 边界；Playwright 加减/移除/清空并刷新；注入非法购物袋后 reload 断言空态与 CTA 去目录能恢复12卡；读取 localStorage。
- **证据入口**：src/lib/cart.ts、cart.test.ts、shop.ts；e2e/cart-pricing.spec.ts；verification/e2e-output.txt

### FUN-06 · 配送方式与自提点选择、持久化与实时计价

- **期待值（通过条件）**：购物袋与结算均能切换快递/窑口自提；自提可选且仅可选两家虚构窑口并显示地址时间；切换后摘要与应付立即按当前运费规则更新；选择在刷新后保留；自提不要求收货地址必填。
- **否的证据（出现即判否）**：切换后运费不变或算错；只有一种自提点；刷新回到默认；自提仍强制地址；自提运费非0。
- **检查法**：Playwright 切换自提、选松风窑、刷新核对选中态与金额；unit computePricing pickup；读 catalog pickupPoints；e2e 自提下单断言。
- **证据入口**：src/pages/CartPage.tsx、CheckoutPage.tsx；src/lib/pricing.ts；e2e/cart-pricing.spec.ts、checkout-order.spec.ts

### FUN-07 · 快递/自提表单逐字段校验

- **期待值（通过条件）**：快递：收件人 trim 后 1–30 字、手机 ^1[3-9]\d{9}$、地址 5–120 字，全部必填；自提：合法取货窑口、取货人 1–30 字、手机同规则，地址不参与；错误逐字段显示并关联，焦点可到错误；修正后该错误消失；校验失败不建单、不扣库、不清车。
- **否的证据（出现即判否）**：空提交通过或导航；手机 12800001234、短地址通过；自提要求地址；只弹总错误不标字段；失败仍改库存/订单；旧错误残留。
- **检查法**：Vitest checkout 用例（空白、错手机、短地址、自提、trim 边界）；Playwright 空白提交3项、错手机2项、改正后减少、自提隐藏地址、清空必填报2项、填好后错误清空且无写入。
- **证据入口**：src/lib/checkout.ts、checkout.test.ts；src/pages/CheckoutPage.tsx；e2e/checkout-order.spec.ts

### FUN-08 · 提交逐行读取新鲜库存，冲突整单不成立且零写入

- **期待值（通过条件）**：placeOrder 提交时从 storage 重读最新库存/订单；任一 SKU 未知、售罄或数量超过新鲜库存则返回冲突并列出每行原因与可用量；整单不写订单、不扣任何 SKU、不自动改或清空购物袋与表单；跨标签页扣库能被发现；回购物袋调整后可按新件数重新计价并再次提交一单。
- **否的证据（出现即判否）**：用挂载时旧库存放行；部分行先写入或先扣库；冲突后订单或库存变化、购物袋被清；不标冲突行；调整重提失败或重提多单。
- **检查法**：Vitest shop.test 冲突后状态深度比较、未知 SKU、售罄、部分扣减；Playwright 第二页面写 taohuo.inventory.v1 将 C02-SW-01 改为2，结算显示冲突、orders/库存/购物袋不变，adjust-cart 后改数量重提成功并只扣最终数量。
- **证据入口**：src/lib/shop.ts；shop.test.ts；e2e/checkout-order.spec.ts 库存冲突用例；verification/e2e-output.txt

### FUN-09 · 同一次结算的幂等与防双击/回车/回退重复成单

- **期待值（通过条件）**：同一 requestKey 无论同步双击、连续回车、同帧多次 requestSubmit，还是成功后浏览器后退/前进，只产生一单并只扣一次库存；重复调用返回既有订单而非新建；已成单后 /cart 空、/checkout 无车可提交。非幂等错版 CAL-03 不能通过本项。
- **否的证据（出现即判否）**：5 次提交出现多单或多倍扣库；按钮防抖只是视觉仍重复；后退/前进再次提交；重复请求返回错误而不是既有订单；成功后车仍在。
- **检查法**：Vitest shop.test 同 requestKey 连续调用与状态不变；Playwright 对同一 C01-SW-02×2 连发5次 form.requestSubmit，断言只1单、库存6→4、/cart 空、刷新订单、goBack/goForward 后仍只1单。运行 CAL-03 校准变异确认重复扣库/多单会使本项不通过。
- **证据入口**：src/lib/shop.ts placeOrder；src/pages/CheckoutPage.tsx 提交锁；e2e/checkout-order.spec.ts 幂等用例；04-rubric/calibration/evidence

### FUN-10 · 成功原子落单、清车、确认页与刷新/前进恢复

- **期待值（通过条件）**：全部校验通过后一次同步写订单、逐 SKU 扣对应数量、清空购物袋并进 /order/:id；确认页显示订单号、逐行 SKU/名称/釉色/规格/数量/单价/行小计、件数、小计、折扣、折后额、运费、应付、配送与收件信息（手机脱敏）；刷新不丢，新开直接访问同 id 可读；后退空车、前进同单。
- **否的证据（出现即判否）**：确认页字段缺项或金额不一致、手机未脱敏；刷新后订单消失或显示通用找不到页；扣库失败但订单出现；清车失败；前进生成新单。
- **检查法**：单元 shop.test 成功状态与落盘；Playwright 快递、自提（Enter）各下单核对确认页字段、localStorage、库存；刷新、goBack、goForward 与访问空 /checkout；保存截图或日志。
- **证据入口**：src/pages/OrderPage.tsx、src/lib/shop.ts、src/lib/ids.ts；e2e/checkout-order.spec.ts；verification/e2e-output.txt

## 定量验收（10 条）

### FIN-01 · 件数折扣分档与整数分 half-up 公式

- **期待值（通过条件）**：件数等于所有行数量之和：0–2 件保留100%、3–4件保留90%、≥5件保留85%，互斥不叠加；折扣额=小计−floor((小计分×保留百分比+50)/100)。边界2与3、4与5切换精确；输入为整数分，不使用浮点四舍五入。
- **否的证据（出现即判否）**：按行数或SKU种数而非总件数；分档重叠（5件仅9折）；用浮点乘0.85/big.js 前 Math.round 导致半分不一致；折扣取整到元。
- **检查法**：pricing.test 21 用例逐档断言 percentOff/tierLabel/discountCents；代码审查 roundHalfUpPercent 纯整数；以表独立复算；非整数/负数输入抛错。
- **证据入口**：src/lib/pricing.ts、src/lib/pricing.test.ts；02-inputs/data/catalog.json rules；verification/test-output.txt

### FIN-02 · 免运基数只能是折后商品额（错版 CAL-01）

- **期待值（通过条件）**：快递运费=折后商品额≥39900分时为0，否则1200分；自提恒0。不得用折前小计或含运费应付判定。关键4件例：小计43750→折后39375小于39900→快递1200、应付40575、自提应付39375；5件例折后46538≥39900→运费0、应付46538。若错版按折前额免运，4件快递将错误为0运费、应付39375。
- **否的证据（出现即判否）**：发现对4件商品免征快递费、应付写39375；阈值按折前小计或应付额判断；自提被收费；CAL-01 变异结果没有被 rubric 判否。
- **检查法**：独立按公式重算 catalog goldenScenarios；pricing.test/e2e 对4件与5件断言 shippingCents/totalCents；运行 CAL-01 错误变体并确认折前额免运检查返回不通过。
- **证据入口**：src/lib/pricing.ts:computePricing；e2e/cart-pricing.spec.ts 与 checkout-order.spec.ts；04-rubric/calibration/evidence/calibration-result.json

### FIN-03 · 黄金场景与半分边界全部精确

- **期待值（通过条件）**：catalog 的5个 goldenScenarios：2件小计¥380.00→折扣¥0、快递应付¥392.00、自提¥380.00；4件小计¥437.50→折扣¥43.75、折后¥393.75、快递运费¥12.00、应付¥405.75，自提应付¥393.75；5件小计¥547.50→折扣¥82.12、折后¥465.38、快递免运¥0、应付¥465.38；3件小计¥328.50→折扣¥32.85、折后¥295.65、运费¥12.00、应付¥307.65。独立半分例：10分保留85%得9分；101分保留85%得86分；折扣分=小计−折后额。
- **否的证据（出现即判否）**：任一黄金场景差额≥1分；5件折后46539（错舍入）或8211；自提重复算运费；折扣分不等于小计减折后额。
- **检查法**：check-catalog.mjs 独立整数重算5场景；单测或 Playwright 参数化比对每个 expected 字段；另加边界算式(10,85)→9、(101,85)→86；读输出 RESULT PASS。
- **证据入口**：02-inputs/scripts/check-catalog.mjs；src/lib/pricing.test.ts；e2e/cart-pricing.spec.ts；verification/catalog-check-output.txt

### FIN-04 · 金额恒等式、两位小数展示与订单快照精度

- **期待值（通过条件）**：任意有效状态：折前小计−折扣=折后商品额；折后商品额+运费=应付；所有金额以整数分进入 order.pricing，页面 ¥ 后固定两位小数（如¥405.75、¥0.00）；零折扣可省略视觉行但快照仍为0；订单金额与结算当时一致，无浮点尾差。
- **否的证据（出现即判否）**：页面出现405.749999或405.7500001；¥405.8或¥405.7少一位；订单保存浮点；四舍五入显示与写入金额不一致；折扣、运费、应付恒等式破。
- **检查法**：pricing/shop.test 检查整数值与关系；checkout-order.spec 读取 localStorage orders 每字段 Number.isInteger；DOM 正则核对¥两位小数；format 单测。
- **证据入口**：src/lib/pricing.ts、format.ts、shop.test.ts；e2e/cart-pricing.spec.ts、checkout-order.spec.ts；verification/e2e-output.txt

### FIN-05 · 目录完整性、三态与在库数量可复算

- **期待值（通过条件）**：catalog 恰12器型、4釉色、每类3款、每款8 SKU、共96唯一SKU；库存三态：售罄（0）32个、仅余1–2件9个、充足（≥3）55个；在库SKU 64个；全售罄器型恰1款B02；每釉24 SKU且 SW/MG/OC/IG 在库分别19/16/15/14。
- **否的证据（出现即判否）**：SKU少或多、重复编码；三态计数不符（例如把库存2归充足）；B02非全0或另有未说明整器售罄；在库数不等于库存>0个数。
- **检查法**：node 02-inputs/scripts/check-catalog.mjs 的 schema、唯一性与统计；读2份 catalog SHA 相等；e2e 目录断言结果计数12、96 SKU文本与 B02 售罄。
- **证据入口**：02-inputs/data/catalog.json、schema/catalog.schema.json、scripts/check-catalog.mjs；e2e/catalog.spec.ts

### FIN-06 · 同 SKU 合并与库存上限的数字边界

- **期待值（通过条件）**：同 SKU 连续加购合并后 qty=min(请求总量,有效库存)，不产生第二行，不超卖；例 C03-SW-01×2连续两次→1行4件；C02-MG-02库存2，加入2后再加→仍为2并提示上限；数量0或负的非法输入不增加；库存为0加入失败且行数不变。
- **否的证据（出现即判否）**：允许 qty 大于 stock（哪怕只超1）；同SKU仍多行；加入0或负被当有效；达上限后仍新增行；切换或刷新后数量与本地库存不一致。
- **检查法**：cart.test mergeOnAdd 边界（0库存、超量、合并）；shop.test addToCart/setQty；e2e 实际两次加购并读 localStorage、角标与错误提示；读库存输出。
- **证据入口**：src/lib/cart.ts、cart.test.ts、shop.ts；e2e/cart-pricing.spec.ts

### FIN-07 · 目录结果计数与排序的定量真值

- **期待值（通过条件）**：无筛选12款、可选规格64；仅雪白且有货→11款、可选规格19；器型杯加茶器且釉色SW/IG→3款、可选规格10且器型为T01/T02/T03；仅看有货排除B02→11款；价格升序真值[B01,C03,C02,T02,P01,B02,P02,B03,P03,T03,C01,T01]；编辑推荐与上新排序符合固定目录与日期。
- **否的证据（出现即判否）**：结果计数不是N款加可选规格M件；仅雪白有货仍12款或计数不等于所选釉色在库SKU数；茶器SW/IG计数错；价格或上新排序不稳定、相等时次序错。
- **检查法**：Vitest catalogView 对默认查询、SW/IG、排序数组断言；check-catalog 统计各釉在库与有货器型数；e2e 深链 /?form=bowl&glaze=IG&stock=in&sort=newest→B03,B01；读 e2e 输出。
- **证据入口**：src/lib/catalogView.test.ts；e2e/catalog.spec.ts；02-inputs/scripts/check-catalog.mjs 输出

### FIN-08 · 库存冲突零变化与重提精确扣减（数值守恒）

- **期待值（通过条件）**：新鲜库存 C02-SW-01=2、C03-SW-01=10，购物袋含C02×3加C03×1时提交：orders保持0、两SKU库存保持2与10、购物袋保持原行；改C02数量为2后总3件重提：成功恰1单、库存变{0,9}（分别扣2与1）、购物袋清空；新金额：小计32800−折扣3280=折后29520，加运费1200=应付30720分（页面¥307.20）。
- **否的证据（出现即判否）**：冲突后任一库存或订单数变化，或出现部分扣减；重提仍用旧4件折扣或旧金额；C03被扣错或未扣；成功库存不是0与9；重复提交再扣。
- **检查法**：shop.test 冲突不变量、调整后成功；Playwright 第二页面写库存2→提交冲突并逐项读 localStorage→改数量为2→提交成功→断言库存精确0与9、订单单数1、页面应付¥307.20；按整数分对账。
- **证据入口**：src/lib/shop.ts、shop.test.ts；e2e/checkout-order.spec.ts 冲突用例；verification/e2e-output.txt

### FIN-09 · 幂等数值不变量：1单、1次扣减、0重复

- **期待值（通过条件）**：初始 TH-C01-SW-02 库存6；对同一 requestKey 携带2件连续5次提交并经历刷新、后退与前进：orders 长度始终1、该SKU库存始终4（恰好扣2，不是扣10或4）、购物袋数量0、应付按2件原价小计49600、折扣0、快递免运0、应付49600分。非幂等变体会出现 orders 大于1或库存小于4，rubric 必须拒绝（CAL-03）。
- **否的证据（出现即判否）**：提交5次后 orders 长度大于1、库存被扣到2或0等；重复请求又扣一次；刷新或前进后库存或订单多一份；或防重实现直接拒绝重复而不返回既有订单。
- **检查法**：shop.test 同键两次返回 duplicate:true 与同 order；e2e 连续 requestSubmit 5次后读 localStorage 计数并断言库存为4；刷新与 goBack/goForward 后复核；运行 CAL-03 错版检查判否。
- **证据入口**：src/lib/shop.ts placeOrder；e2e/checkout-order.spec.ts 幂等用例；04-rubric/calibration/evidence/calibration-result.json

### FIN-10 · 成功下单的库存守恒与订单快照定量

- **期待值（通过条件）**：任一成功订单：每个被购 SKU 扣减量恰等于该订单对应 SKU 行数量合计（同SKU合并后仅一次），未被订单涉及的 SKU 库存不变；总扣减件数=Σ订单行 qty=order.pricing.pieces；新订单数=1；购物袋件数=0；订单保存小计、折扣、折后、运费、应付以及逐行原目录单价与行小计。快递4件例：库存 C02-SW-01 9→6、C03-SW-01 10→9，其他不变，合计扣4件。
- **否的证据（出现即判否）**：某SKU扣两次或漏扣、扣错SKU；总扣减不等于订单件数；订单 pricing.pieces 与行数量不等；订单不保存关键金额，或行单价/小计与目录不符；成功后购物袋未清。
- **检查法**：shop.test 成功前后深度比较库存与订单；Playwright 对快递4件及自提4件用例逐SKU对账（C02 9→6、C03 10→9）；从 localStorage 读回 order.pricing/lines 与 catalog 复算；查 E2E 日志。
- **证据入口**：src/lib/shop.ts placeOrder；shop.test.ts；e2e/checkout-order.spec.ts；verification/e2e-output.txt

## 与校准例的关系

| 校准例 | 错版行为 | 必须判否的 rubric 项 | 证据 |
| --- | --- | --- | --- |
| CAL-01 | 折前额免运：用折扣前小计判定快递免运 | FIN-02 | calibration/evidence/calibration-result.json、calibration.log |
| CAL-02 | 售罄仍可加购：库存0的 SKU 仍能进入购物袋 | FUN-03 | calibration/evidence/calibration-result.json、calibration.log |
| CAL-03 | 提交非幂等：同一 requestKey 连续提交重复成单并重复扣库 | FIN-09 | calibration/evidence/calibration-result.json、calibration.log |

注：视觉 10 条需要有图像阅读能力或人工目视条件下的最终审美确认；本机自动化只确认渲染、尺寸、字体、DOM 等可机械测量部分，未得到人工视觉评分时不代签「视觉全员通过」。