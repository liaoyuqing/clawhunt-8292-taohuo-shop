# 02 · 设计输入与冻结数据

本目录是成品与验收共同引用的设计/数据输入，全部为 LumenWorks 原创虚构内容（合成演示数据，不含真实顾客数据）。

| 路径 | 内容 |
| --- | --- |
| `design/` | 6 张真实 PNG 设计稿：1440×900 的目录、详情、购物袋、结算 4 张；390×844 的目录、详情 2 张。由 `scripts/capture-design.mjs` 对已构建成品实际渲染截屏。 |
| `design/design-manifest.json` | 每张设计稿的路由、视口、字节数、SHA-256、截图示例购物袋/配送/脱敏演示表单。 |
| `design-tokens.json` | 色彩、字体、排版、栅格、圆角、阴影、断点与组件令牌；运行时变量见成品 `src/styles.css`。 |
| `data/catalog.json` | 4 釉色、4 器型分类、12 器物、每器 8 SKU 共 96 SKU；含编码、列表价（整数分）、规格价、库存与生效 R3 规则。 |
| `schema/catalog.schema.json` | JSON Schema 2020-12 数据模式；说明见 `schema/README.md`。 |
| `scripts/generate-catalog.mjs` | 固定种子 8292 的确定性目录生成脚本；`sync-catalog.mjs` 把冻结数据同步到成品。 |
| `scripts/check-catalog.mjs` | 独立不变量/聚合/黄金场景校验器（真实输出见 `verification/catalog-check-output.txt`）。 |

## 数据速览

- SKU 编码：`TH-<器型编码>-<釉色编码>-<规格编码>`，例如 `TH-C01-SW-01`；一器型 4 釉 × 2 规格（01 标准 / 02 大号）。
- 初始库存三态：售罄（0）32 个；仅剩 1–2 件 9 个；充足（≥3）55 个；在库 64 个。霜降大碗 B02 整器售罄；部分器物个别釉色整釉售罄。
- 金额全部为整数分；目录只声明规则数值与黄金场景，真正的计价与提交逻辑位于 `03-reference/src/lib/`。
- 设计稿为自制资产，随内容采用 CC BY 4.0 并附加 AI 训练/评测与改写许可；脚本采用 MIT。见 `05-provenance/AUTHORIZATION.md`。
- 生成/截图命令需先安装参考工程；截图脚本启动本工程生产预览专用端口并从成品实际渲染取图，不改动商品或订单存储。
