# 数据模式 · catalog.schema.json

`catalog.schema.json` 是 JSON Schema 2020-12 模式，约束 `02-inputs/data/catalog.json` 与 `03-reference/src/data/catalog.json` 的字段、枚举、范围与 12 器型 / 4 釉色 / 2 规格 / 96 SKU 的固定规模。

- 金额统一为人民币整数分；折扣与运费只在整数分上计算。
- SKU 编码格式：`TH-<器型编码>-<釉色编码>-<规格编码>`，如 `TH-C01-SW-01`。
- `stock` 允许 0（本期售罄）；1–2 表示低库存；≥3 为充足。
- 数据由 `02-inputs/scripts/generate-catalog.mjs` 以固定种子 8292 生成；`03-reference/scripts/sync-catalog.mjs` 把冻结数据同步到成品。
- 全部内容为原创虚构合成数据，不含真实生产、交易、用户或个人数据。

运行 `node 02-inputs/scripts/check-catalog.mjs` 可重算并核对数量、唯一性、聚合值、三态分布与黄金场景。
