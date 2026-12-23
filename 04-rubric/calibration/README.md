# calibration · 三种错版反例

| 文件 | 说明 |
| --- | --- |
| `wrong-variants.mjs` | 三组可执行基线/错版函数与对应判否谓词；导出纯函数，无界面、无存储、无网络 |
| `calibrate.mjs` | 运行三组对照，写 `evidence/calibration-result.json`，打印逐项实际值与 `RESULT PASS/FAIL`；全满足退出0，否则1 |
| `evidence/calibration.log` | Node v22.22.2 的原始终端输出与 EXIT 记录 |
| `evidence/calibration-result.json` | 结构化输入/输出/谓词结果，可复算 |

## 对应错版

- **CAL-01 折前额免运**：`wrongShippingBasisBeforeDiscount` 仍正确算折后商品额39375，但用折前小计43750≥39900判免运，因此运费变0、应付错成39375而非40575；`checkFin02` 为 FIN-02 的判否谓词返回 false。
- **CAL-02 售罄仍可加购**：`wrongAddSoldOut` 忽略有效库存，对库存0的 B02-SW-01 写入数量1且无拒绝原因；基线 `correctAdd` 返回 added=0 且不改购物袋；`checkFun03` 为 FUN-03 谓词返回 false。
- **CAL-03 提交非幂等**：`wrongSubmitNonIdempotent` 忽略 requestKey 并对每次提交重复扣减提交数量，5次后5单、库存6→0；基线 `correctSubmit` 返回首次 ok，后4次 duplicate 且订单/库存不再变；`checkFin09` 为 FIN-09 谓词返回 false。

运行：`node 04-rubric/calibration/calibrate.mjs`。这些反例只用于验证验收判定器敏感度，不属于成品运行路径，不会被站点引用或打包。

