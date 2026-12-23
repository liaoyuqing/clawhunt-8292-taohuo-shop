# 05-provenance · 来源、授权与许可

| 文件 | 用途 |
| --- | --- |
| `AUTHORIZATION.md` | 原创与授权声明原文：内容 CC BY 4.0，并明确覆盖 AI 训练/评测/改写；代码 MIT；字体 OFL；第三方边界 |
| `FILE-SOURCES.csv` | 逐文件来源表：每个入库的文本/源码/数据/图稿/二进制各自来源、生成方式、作者/权利人、许可、证据或核对方法 |
| `THIRD-PARTY.csv` | 由 `tools/generate-provenance.mjs` 从 `03-reference/package-lock.json` 与已安装包元数据生成的 79 个 npm 锁定条目许可清单（含传递依赖与其它平台可选包） |
| `DEPENDENCIES.md` | 直接依赖版本、许可汇总、字体与工具链版本说明 |
| `licenses/CC-BY-4.0.txt` | Creative Commons Attribution 4.0 International 正式许可全文 |
| `licenses/MIT.txt` | 本项目代码/测试/脚本的 MIT 许可全文与版权行 |
| `licenses/OFL-1.1.txt` | SIL Open Font License 1.1 通用全文 |
| `licenses/NotoSansSC-OFL.txt`、`licenses/NotoSerifSC-OFL.txt` | 上游 Noto 字体的原始版权与 OFL 文本，随自托管字体同附 |

## 来源分类速览

| 来源类别 | 典型文件 | 权利/许可 |
| --- | --- | --- |
| 需求原文与任务包说明 | `01-brief/r1-original.md`～`r3-original.md`、`REQUIREMENT.md`（本地不发布） | ClawHunt 委托要求，由 LumenWorks 原文整理；本项目交付文本按 CC BY 4.0 提供 |
| 规格与冲突裁决 | `01-brief/conflict-resolution.md`、`merged-spec.md`、`glossary.md`、`README.md` | LumenWorks 原创，CC BY 4.0 |
| 设计稿与设计令牌 | `02-inputs/design/*.png`、`design-manifest.json`、`design-tokens.json` | LumenWorks 自制；PNG 为 `capture-design.mjs` 对已构建参考成品真实截屏，CC BY 4.0 |
| 合成目录与契约 | `02-inputs/data/catalog.json`、`schema/*`、`scripts/generate-catalog.mjs`、`check-catalog.mjs` | 确定性生成脚本与人工设定原创；数据/文档 CC BY 4.0，脚本可选择 MIT |
| 参考成品 | `03-reference/src/**`、`index.html`、配置文件、`e2e/**`、`package.json`、`package-lock.json` | LumenWorks 原创；源码/测试/配置 MIT；JSON 依赖锁定清单按 npm 元数据 |
| 自托管字体 | `03-reference/public/fonts/*.woff2`、`OFL-*.txt`、`subset-chars.txt`、`scripts/build-fonts.py` | Google/Adobe Noto 字体 OFL 1.1；子集由构建脚本生成；子集字符清单项目原创 |
| 验收与校准 | `04-rubric/**` | LumenWorks 原创，CC BY 4.0；校准脚本可选 MIT |
| 来源与许可文档 | `05-provenance/**`、根 `README.md`、`tools/**` | LumenWorks 原创，文档 CC BY 4.0，脚本 MIT；保留第三方许可原文不改写 |
| 验证记录 | `verification/**`、`evidence/**` | LumenWorks 真实运行观察、日志与截图，CC BY 4.0；日志中软件名称/版本仅为事实引用 |

## 逐文件表说明

`FILE-SOURCES.csv` 的列：`path`（相对仓库根，不用本机绝对路径）、`kind`（doc/data/design/source/test/config/font/license/log/screenshot/other）、`origin`（original/generated/captured/upstream）、`author_or_holder`、`license`、`method_or_evidence`。每个最终入库的交付文件均有且只有一行；`REQUIREMENT.md`、`session-id.txt`、`REVIEW.md`、`assets.json`、`clean/`、`node_modules/`、`dist/`、`test-results/`、`e2e-run.log` 是本地工作/运行产物，不随仓库发布，故不在逐文件表中。

## 复算

- `FILE-SOURCES.csv` 由 `node tools/generate-file-sources.mjs` 从实际可发布文件树重新生成（含生成器自身和本表），不是手工枚举；清单完整性由 `node tools/check-package.mjs` 对照实际候选文件核验。
- 依赖清单由 `node tools/generate-provenance.mjs` 从锁文件与已安装元数据生成；版本变化时重跑并在新安装环境复验。
- 字体为官方 Noto 字体的子集化再分发，许可正文随附在成品静态资源与来源目录两处。

