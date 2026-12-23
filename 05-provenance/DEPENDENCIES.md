# 依赖与许可汇总（锁定版本）

Node.js 运行/验证环境：v22.22.2（22 LTS）；npm 11.12.1；Git 2.54.0；Playwright 1.66.0 + Chromium（本机缓存）；Python 仅用于可选的离线字体子集维护脚本，不参与构建或测试。

## 直接声明依赖（11）

| 包 | 锁定版本 | 许可 | 用途 |
| --- | --- | --- | --- |
| react | 19.3.1 | MIT | 运行时 UI |
| react-dom | 19.3.1 | MIT | 运行时 DOM 渲染 |
| react-router-dom | 7.18.8 | MIT | 运行时客户端路由 |
| @playwright/test | 1.66.0 | Apache-2.0 | 开发：真实浏览器 e2e |
| @types/node | 22.19.1 | MIT | 开发：Node 类型 |
| @types/react | 19.3.4 | MIT | 开发：React 类型 |
| @types/react-dom | 19.3.0 | MIT | 开发：React DOM 类型 |
| @vitejs/plugin-react | 6.4.0 | MIT | 开发/构建：React 插件 |
| typescript | 5.9.3 | Apache-2.0 | 开发/构建：类型检查与编译 |
| vite | 8.4.5 | MIT | 开发/构建/预览 |
| vitest | 5.1.2 | MIT | 开发：单元测试 |

## 全部锁定条目许可分布（79 条，含其它平台可选二进制）

由 `node tools/generate-provenance.mjs` 实际统计：

| 许可 | 条目数 | 说明 |
| --- | --- | --- |
| MIT | 59 | 宽松许可，保留版权与许可声明 |
| Apache-2.0 | 6 | 包含版权/专利条款，保留 NOTICE（若有） |
| MPL-2.0 | 12 | 文件级弱 copyleft；作为独立构建/测试工具使用，不修改其源码 |
| ISC | 1 | 宽松许可 |
| BSD-3-Clause | 1 | 宽松许可，保留版权声明 |

未在本锁文件中发现 GPL/AGPL 类强 copyleft 条目；完整名称、版本、声明关系与元数据来源逐行见 `THIRD-PARTY.csv`。`@rolldown/binding-*` 等其它操作系统二进制未在本机安装，其许可取自 lockfile。所有包由 npm 按 lock 安装到 `node_modules/`，不提交进入源码；随附许可文本原文以各包自身及 `licenses/` 为准。

## 字体

| 资源 | 上游 | 许可 | 随附文本 |
| --- | --- | --- | --- |
| `03-reference/public/fonts/taohuo-serif-sc.woff2` | Noto Serif SC（上游版权声明 `Copyright 2012 Google Inc. All Rights Reserved.`） | SIL OFL 1.1 | `licenses/NotoSerifSC-OFL.txt`、`public/fonts/OFL-NotoSerifSC.txt` |
| `03-reference/public/fonts/taohuo-sans-sc.woff2` | Noto Sans SC（上游版权声明 `Copyright 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'`） | SIL OFL 1.1 | `licenses/NotoSansSC-OFL.txt`、`public/fonts/OFL-NotoSansSC.txt` |
| `03-reference/public/fonts/subset-chars.txt` | 本项目脚本生成的可读字符清单 | 随项目（CC BY 4.0） | `05-provenance/AUTHORIZATION.md` |

字体经项目内 `build-fonts.py` 子集化为 WOFF2（两文件合计约 668 KB），仅包含站点所需字形与可变字重轴；不依赖任何远程字体/样式源。字体许可全文未删改，子集文件重新命名以免与上游原文件混淆。

## 工具链许可提示

Node.js（MIT 等）、npm（Artistic-2.0）、Git（GPL-2.0）与 Playwright 浏览器二进制仅在验证环境使用，不随交付包再分发；其许可由使用者从官方发行取得。若再分发 Chromium 二进制，应同时遵守其 BSD 风格与第三方组件许可。

