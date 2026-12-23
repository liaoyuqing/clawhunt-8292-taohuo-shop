# 04-rubric · 30 条验收标准与错版校准

- `rubric.json`：机器可读的 30 条，视觉/功能/定量各 10；每条包含 `id`、`dimension`、`title`、`weight`、`passRule`、`expectation`（期待值）、`noEvidence`（否的证据）、`checkMethod`（检查法）、`evidence`（证据路径）。
- `rubric.md`：由 JSON 渲染的人工评审版，含完整期待/否证/检查法。
- `calibration/`：三种错版反例与校准器。

## 如何验收

1. 先读 `01-brief/merged-spec.md`、`conflict-resolution.md` 和 R3 原文，确认以 R3 为唯一功能基线。
2. 核对仓库内容已在交付根与远端 main：运行 `node tools/check-package.mjs`，再运行目录、单测、构建与 e2e（命令见仓库根 README）。
3. 对 FUN/FIN 的每条按 `checkMethod` 定位真实用例、代码或验证记录；不要以文件存在代替行为通过。
4. 对 VIS 的每条，以 `02-inputs/design/` 六张设计稿和 `verification/screenshots/` 同视口真实渲染对照人工审阅。本模型不能读图，因此交付没有代签视觉 10 条全部通过；机械部分（尺寸、DOM、字体、颜色令牌、截图来源与哈希）已校验。

## 判分约定

- 每条 1 分，共 30；期待全部满足且不存在 noEvidence 情况通过。任何一条有实质缺口，不按四舍五入记通过。
- 测试日志显示 91 单测与 16 个 e2e 通过，可支持 FUN-01～10、FIN-01～10 的机械验证部分；视觉项仍需人工最终审定。

## 错版校准摘要（真实运行）

```text
node 04-rubric/calibration/calibrate.mjs
```

| 反例 | 错误行为 | 必须判否的 rubric 项 | 正确基线 | 错版结果 | 判定 |
| --- | --- | --- | --- | --- | --- |
| CAL-01 | 折前额免运：用折扣前小计决定快递免运 | FIN-02 | 4件折后39375分、运费1200、应付40575分 | 折后39375分、运费0、应付39375分 | 错版被拒：基线 PASS，变异 FAIL |
| CAL-02 | 售罄仍可加购：库存0仍写入购物袋 | FUN-03 | B02-SW-01 售罄加入量0、items为空；C02-MG-02库存2最多加2 | 售罄B02加入量1，items含该SKU；低库存可超上限 | 错版被拒：基线 PASS，变异 FAIL |
| CAL-03 | 提交非幂等：同 requestKey 连续5次提交重复写单、重复扣库 | FIN-09 | orders=1、库存4、结果 ok+4 duplicate | orders=5、库存0、5次全部 ok | 错版被拒：基线 PASS，变异 FAIL |

实际输出：`RESULT PASS baseline=3/3 wrong-variants-rejected=3/3`，见 `calibration/evidence/calibration.log` 与 `calibration-result.json`。

校准器是独立的最小契约实现：基线函数与参考成品同规则，错误函数只翻转被校准的规则；同一判否谓词对基线与错版运行，基线通过、错版不通过才能证明该项能识别该缺陷。它不是将整个站点替换为三套错版的截图测试。真实成品除 rubric 证据外，另以真实浏览器用例直接证明对应行为（4件快递 ¥405.75、售罄按钮禁用不可加、5次提交1单库存扣一次），见 `verification/e2e-output.txt`。

