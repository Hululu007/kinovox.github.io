---
title: Official AI Skill (kinovox-source-dev)
description: Install the official kinovox-source-dev Agent Skill so Claude Code, Codex, Antigravity, and Cursor can write, port, and validate Kinovox sources accurately.
---

This repository ships the official **`kinovox-source-dev`** Agent Skill at [`skills/kinovox-source-dev`](https://github.com/kinovox/kinovox.github.io/tree/main/skills/kinovox-source-dev). Once installed, AI coding assistants automatically follow Kinovox's real Rust runtime contracts without hallucinating fields or unsupported APIs.

## 1. One-Line Install (Recommended)

Using the [`skills`](https://github.com/vercel-labs/skills) CLI (works across Claude Code, Codex, Antigravity, Cursor, Windsurf, and OpenCode):

```bash
npx skills add kinovox/kinovox.github.io
```

Manage installed skills anytime:

```bash
npx skills list
npx skills update
```

## 2. Manual Installation

```bash
git clone --depth 1 https://github.com/kinovox/kinovox.github.io.git /tmp/kinovox-docs
```

Copy `skills/kinovox-source-dev` into your tool's global or project directory:

| Tool | Global Path | Project Path |
| :--- | :--- | :--- |
| **Claude Code** | `~/.claude/skills/kinovox-source-dev` | `.claude/skills/kinovox-source-dev` |
| **Codex** | `~/.codex/skills/kinovox-source-dev` | `.codex/skills/kinovox-source-dev` |
| **Antigravity / Shared Agents** | `~/.agents/skills/kinovox-source-dev` | `.agents/skills/kinovox-source-dev` |
| **Cursor** | `~/.cursor/skills/kinovox-source-dev` | `.cursor/skills/kinovox-source-dev` |

## 3. What's Inside the Skill

Designed for progressive disclosure — `SKILL.md` stays concise with the driver matrix and non-negotiable runtime invariants, while full specifications and runnable templates live in focused modules:

```text
skills/kinovox-source-dev/
├── SKILL.md                                  # Driver matrix, runtime invariants & routing table
├── references/
│   ├── manifest-v1.md                        # Exhaustive kinovox.manifest/v1 spec, adRules & errors
│   ├── vod-scripting-and-examples.md         # KinovoxVod 8-method contract + 8 runnable examples
│   ├── live-angellive.md                     # AngelLive ZIP / plugins.json, 9 hooks & auth sessions
│   ├── danmaku.md                            # VOD 3-tier danmaku + Live WebSocket plugin_js_v1
│   ├── iptv-playlist.md                      # M3U / M3U8 directives & failover rules
│   ├── host-sdk.md                           # QuickJS sandbox quotas & complete Host.* APIs
│   └── migration-cheatsheet.md               # Python / drpy2 / MacCMS / T4 / SimpleLive mapping
└── assets/
    ├── kinovox-sdk.d.ts                     # Complete TypeScript SDK declarations
    └── kinovox.manifest.v1.schema.json      # kinovox.manifest/v1 JSON Schema
```

## 4. Prompt Recipes

- **Create a new source**: *"Using the `kinovox-source-dev` skill, create a `manifest.json` and QuickJS `script_js` plugin for `https://vod.example.com` with year filtering, search, and `player_aaaa` JSON extraction."*
- **Port a Python / `drpy` spider**: *"Using `kinovox-source-dev`, convert this legacy Python spider / `drpy` rule into a single-file `script_js` plugin and matching `manifest.json`."*
- **Add danmaku**: *"Using `kinovox-source-dev`, register my `danmu_api` instance in `manifest.json` and link it to existing VOD sources via `vod.danmakuIds`."*
