---
title: 官方 AI Skill：用 AI 自动编写与迁移 Kinovox 源
description: 安装 Kinovox 官方 Agent Skill（kinovox-source-dev），让 Claude Code、Codex、Antigravity、Cursor 等 AI 编程助手精准制作与调试订阅源。
---

Kinovox 在官方仓库内置了标准 **Agent Skill（[`skills/kinovox-source-dev`](https://github.com/kinovox/kinovox.github.io/tree/main/skills/kinovox-source-dev)）**。安装后，AI 助手无需胡乱猜测字段或伪造 API，就能严格按照 Kinovox 真实 Rust 实现的契约，帮你：

- 判断目标站点最适合使用 `cms`、`t4`、`script_js` 还是 `http_api`；
- 编写完整的 `kinovox.manifest/v1` 与 QuickJS `KinovoxVod` 插件，准确使用 `Host.http` / `Host.html` / `Host.crypto` / `Host.codec` / `Host.text`；
- 把现有的 **Python Spider / TVBox / `drpy` / 苹果 CMS / AngelLive** 扩展或规则批量迁移到 Kinovox；
- 避开真实运行时的常见坑（如 `RelayMode` 合法值、`kinovox-proxy://` 协议名、`timeout` 秒/毫秒单位差异、SSRF 与 `meta.nsfw` 规范）；
- 附带完整参考手册与 `kinovox-sdk.d.ts` 类型定义供静态检查。

## 1. 一键安装（推荐）

如果你的开发环境支持 [`skills`](https://github.com/vercel-labs/skills) CLI（兼容 Claude Code、Codex、Antigravity、Cursor、OpenCode、Windsurf 等 40+ 工具），直接在终端运行：

```bash
npx skills add kinovox/kinovox.github.io
```

安装完成后可查看或更新技能包：

```bash
# 查看已安装的 Skills
npx skills list

# 检查并更新到最新版本
npx skills update
```

## 2. 按客户端手动安装

如果你更习惯手动克隆并放入工具的全局或项目级 `skills` 目录：

```bash
git clone --depth 1 https://github.com/kinovox/kinovox.github.io.git /tmp/kinovox-docs
```

然后按你使用的 AI 工具复制 `skills/kinovox-source-dev` 文件夹：

| AI 工具 / 环境 | 全局安装路径（Windows / macOS & Linux） | 项目级路径 |
| :--- | :--- | :--- |
| **Claude Code** | `~/.claude/skills/kinovox-source-dev` | `.claude/skills/kinovox-source-dev` |
| **Codex** | `~/.codex/skills/kinovox-source-dev` | `.codex/skills/kinovox-source-dev` |
| **Antigravity / 通用 Agents** | `~/.agents/skills/kinovox-source-dev` | `.agents/skills/kinovox-source-dev` |
| **Cursor** | `~/.cursor/skills/kinovox-source-dev` | `.cursor/skills/kinovox-source-dev` |

示例（macOS / Linux）：

```bash
mkdir -p ~/.agents/skills
cp -R /tmp/kinovox-docs/skills/kinovox-source-dev ~/.agents/skills/
```

Windows PowerShell：

```powershell
Copy-Item -Recurse -Force "$env:TEMP\kinovox-docs\skills\kinovox-source-dev" "$HOME\.agents\skills\kinovox-source-dev"
```

## 3. Skill 内部结构

遵循渐进式披露规范，`SKILL.md` 仅保留核心决策矩阵与避坑契约，详细规格与完整可运行示例按专题拆分在 `references/` 与 `assets/` 中：

```text
skills/kinovox-source-dev/
├── SKILL.md                                  # 触发规则、Driver 矩阵与核心避坑契约
├── references/
│   ├── manifest-v1.md                        # kinovox.manifest/v1 全字段、继承、去广告与错误码
│   ├── vod-scripting-and-examples.md         # KinovoxVod 8 个接口契约 + 8 套可运行完整示例
│   ├── cloud-drive.md                        # 网盘源（Host.cloud、8 种槽位与续签中继）
│   ├── live-angellive.md                     # AngelLive ZIP / plugins.json、9 个方法与登录态
│   ├── danmaku.md                            # VOD 弹幕三层解析 + Live WebSocket plugin_js_v1
│   ├── iptv-playlist.md                      # M3U / M3U8 指令、请求头透传与容错合并规范
│   ├── host-sdk.md                           # QuickJS 沙箱配额与 Host.* 全量 API 签名
│   ├── debugging-and-packaging.md            # diagnostic.log 排障、SSRF 测试与 kinovox-verify 用法
│   └── migration-cheatsheet.md               # Python / drpy2 / MacCMS / T4 / SimpleLive 迁移对照
└── assets/
    ├── kinovox-sdk.d.ts                     # TypeScript SDK 完整类型声明
    └── kinovox.manifest.v1.schema.json      # kinovox.manifest/v1 JSON Schema 校验文件
```

> **校验工具说明**：静态预检与真实端到端运行时校验统一集成在主仓库 [`https://github.com/kinovox/kinovox`](https://github.com/kinovox/kinovox) 的 [`src/bin/kinovox-verify.rs`](https://github.com/kinovox/kinovox/blob/main/src/bin/kinovox-verify.rs)（支持 `--lint-only` 离线预检与实机调试）；安装 Rust 后执行 `git clone --depth 1 https://github.com/kinovox/kinovox.git && cd kinovox && cargo build --release --bin kinovox-verify` 即可使用。

## 4. 实战提问词模板

安装好 Skill 后，你可以直接这样对 AI 助手提问：

### 示例 A：从目标网站或接口开发新的点播源

```text
请使用 kinovox-source-dev 技能，为我创建一个可在 Kinovox 中导入的 manifest.json 和对应的 script_js 插件。
目标站点分类页是 https://example.com/type/{id}-{page}.html ，播放页 HTML 中包含 var player_aaaa={...} JSON。
要求支持年份筛选、搜索、多线路详情，并将播放请求头 Referer 设置为站点首页。
```

### 示例 B：迁移旧的 Python / drpy 爬虫

```text
使用 kinovox-source-dev 技能，把这个旧的 Python TVBox 爬虫（或 drpy rule.js）迁移成 Kinovox 的 script_js 单文件插件，并生成可直接导入测试的 manifest.json。
（附上旧代码或文件路径）
```

### 示例 C：添加弹幕源并关联到现有影视源

```text
使用 kinovox-source-dev 技能，在我的 manifest.json 中新增一个自部署的 danmu_api 弹幕源（地址 https://danmu.example.com），并通过 vod.danmakuIds 绑定到现有的点播条目上。
```

### 示例 D：检查并修复已有源的问题

```text
使用 kinovox-source-dev 技能检查我这份 manifest.json 和 script.js 为什么在 Kinovox 中报错/无法播放，对照真实源码规范给出修复补丁。
```
