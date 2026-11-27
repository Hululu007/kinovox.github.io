---
title: Official AI Skill (livedeck-source-dev)
description: Install the official livedeck-source-dev Agent Skill so Claude Code, Codex, Antigravity, and Cursor can write, port, and validate LiveDeck sources accurately.
---

This repository ships the official **`livedeck-source-dev`** Agent Skill at [`skills/livedeck-source-dev`](https://github.com/livedeck-app/livedeck-app.github.io/tree/main/skills/livedeck-source-dev). Once installed, AI coding assistants automatically follow LiveDeck's real Rust runtime contracts without hallucinating fields or unsupported APIs.

## 1. One-Line Install (Recommended)

Using the [`skills`](https://github.com/vercel-labs/skills) CLI (works across Claude Code, Codex, Antigravity, Cursor, Windsurf, and OpenCode):

```bash
npx skills add livedeck-app/livedeck-app.github.io
```

Manage installed skills anytime:

```bash
npx skills list
npx skills update
```

## 2. Manual Installation

```bash
git clone --depth 1 https://github.com/livedeck-app/livedeck-app.github.io.git /tmp/livedeck-docs
```

Copy `skills/livedeck-source-dev` into your tool's global or project directory:

| Tool | Global Path | Project Path |
| :--- | :--- | :--- |
| **Claude Code** | `~/.claude/skills/livedeck-source-dev` | `.claude/skills/livedeck-source-dev` |
| **Codex** | `~/.codex/skills/livedeck-source-dev` | `.codex/skills/livedeck-source-dev` |
| **Antigravity / Shared Agents** | `~/.agents/skills/livedeck-source-dev` | `.agents/skills/livedeck-source-dev` |
| **Cursor** | `~/.cursor/skills/livedeck-source-dev` | `.cursor/skills/livedeck-source-dev` |

## 3. What's Inside the Skill

```text
skills/livedeck-source-dev/
├── SKILL.md                          # Driver selection tree, runtime contracts & pitfalls
├── references/
│   ├── manifest-v1.md                # Compact livedeck.manifest/v1 schema reference
│   ├── host-sdk.md                   # QuickJS globals & Host.* API signatures
│   └── migration-cheatsheet.md       # Python / TVBox / drpy / CMS mapping tables
└── assets/
    └── livedeck-sdk.d.ts             # TypeScript SDK definitions
```

## 4. Prompt Recipes

- **Create a new source**: *"Using the `livedeck-source-dev` skill, create a `manifest.json` and QuickJS `script_js` plugin for `https://vod.example.com` with year filtering, search, and `player_aaaa` JSON extraction."*
- **Port a Python / `drpy` spider**: *"Using `livedeck-source-dev`, convert this legacy Python spider / `drpy` rule into a single-file `script_js` plugin and matching `manifest.json`."*
- **Add danmaku**: *"Using `livedeck-source-dev`, register my `danmu_api` instance in `manifest.json` and link it to existing VOD sources via `vod.danmakuIds`."*
