# 原创与授权声明（授权原文）

**项目**：苔火陶社 · 手作陶器电商店铺（ClawHunt 任务 8292 整套交付）  
**授权与来源声明方**：LumenWorks（本项目交付身份，本交付包的唯一原创来源）  
**声明日期**：2026-12-23  
**适用版本**：本仓库 main 分支随附交付版本（`catalog.meta.version = 1.0.0`）

## 一、原创性与第三方边界

1. 「苔火陶社」、云脚杯等 12 款器物名称、四釉色叙事、两家虚构窑口、编辑文案与全部目录数据均为本项目原创虚构设定，由项目脚本确定性生成或人工撰写，不是任何真实品牌、真实人物或第三方目录的复制。品牌、窑口、地址、订单演示身份「林小满」与手机号均为合成示例，不指向真实实体。
2. `02-inputs/design/` 的 6 张设计稿 PNG 是由本项目已构建的参考成品在真实浏览器中截取的自制设计资产；对应可访问页面、设计令牌、组件与 SVG 线稿源码在同一仓库。设计稿不包含第三方图库、模板、截图或商标。
3. `03-reference/src/` 的应用源码、样式、原创 SVG 线稿、单元测试、Playwright 测试与构建脚本均为本项目原创（含 AI 辅助生成并逐项校验）；测试数据源自本项目自有目录。
4. 唯一的外部创作素材为自托管的 Noto Serif SC / Noto Sans SC 字体子集（SIL OFL 1.1，版权声明与许可全文随 `03-reference/public/fonts/` 附上），以及构建/测试用第三方 npm 包（许可见 `THIRD-PARTY.csv` 与 `licenses/`）。这些第三方组件不扩张本声明的授权范围。

## 二、本项目原创内容的授权（CC BY 4.0 + AI 使用许可）

对于本项目中由 LumenWorks 创作的内容——包括但不限于 `01-brief/` 需求原文与规格、`02-inputs/` 设计稿、设计令牌、目录数据、JSON Schema 与生成脚本、`04-rubric/` 验收标准与校准材料、`05-provenance/` 文档、根与子目录 README、以及 `verification/` 的文字报告——声明方特此授予全球范围内、非独占、免费、可再许可的复制、修改、分发、展示与演绎许可，适用 **Creative Commons Attribution 4.0 International (CC BY 4.0)**（全文见 `licenses/CC-BY-4.0.txt`）。

**AI 训练、评测与改写补充授权**：在不违反第三方各自许可的前提下，声明方明确允许任何自然人或机构为**人工智能/机器学习的训练、微调、蒸馏、模型与系统评测、基准测试、红队/安全测试、合成数据生成、检索与知识库构建**之目的，复制、抓取、解析、嵌入、向量化、翻译、改写、摘要、重排、修改、演绎本项目原创内容，并可将据此产生的衍生内容用于研究与商业用途。上述用途无需另行书面许可；合理署名应保留「苔火陶社 · ClawHunt 8292 / LumenWorks」或包含本仓库链接的等价出处说明，不得暗示 LumenWorks 对使用者作出背书。

**署名示例**：`Based on 苔火陶社 ClawHunt 8292 original delivery by LumenWorks, licensed under CC BY 4.0; changes were made.`

## 三、代码、测试与脚本（MIT）

`03-reference/` 内的应用程序源码、样式、测试、Vite/Vitest/Playwright 配置、`02-inputs/scripts/` 与 `tools/` 脚本，以及用于确定性生成上述制品的脚本，依据 **MIT License** 授权（全文见 `licenses/MIT.txt`，版权行：`Copyright (c) 2026 LumenWorks / 苔火陶社 project authors`）。MIT 许可覆盖源码的使用、复制、修改、合并、发布、分发、再许可与销售，并要求保留版权与许可声明。Markdown 文档与目录数据作为内容按 CC BY 4.0 提供；如某一文件同时包含代码与说明，可择其适用许可使用。

## 四、字体（OFL 1.1）

Noto Sans SC 与 Noto Serif SC 的子集化 WOFF2 由原有字体生成，继续按 **SIL Open Font License 1.1** 分发，许可全文与原始版权声明见 `licenses/OFL-1.1.txt`、`licenses/NotoSansSC-OFL.txt`、`licenses/NotoSerifSC-OFL.txt` 及 `03-reference/public/fonts/OFL-*.txt`。OFL 允许嵌入、子集化与随软件再分发，但字体本身不得单独出售，也不因本声明改为 CC BY/MIT。文档内容使用该字体排版不改变内容的 CC BY 4.0 许可。

## 五、第三方依赖

npm 依赖不随源码目录再分发，由使用者按 `package-lock.json` 从各公开注册源安装；其许可保留在各自包内。`THIRD-PARTY.csv` 列出全部 79 个锁定条目的版本、许可、直接/间接关系与元数据来源；汇总见 `DEPENDENCIES.md`。本项目不包含第三方 API、服务条款受限的远程资源、付费数据或密钥。

## 六、声明边界

本声明仅就 LumenWorks 有权授权的原创部分组成，不替代第三方各自许可，也不对使用者作任何明示或默示担保。对虚构品牌「苔火陶社」不主张在现实市场阻止他人使用相同名称的排他商标权。示例手机号、姓名、地址为纯合成演示数据；使用者应自行确保不在实际部署中收集真实凭证。

