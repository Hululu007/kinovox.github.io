---
title: Introduction to KinoDeck
description: Architecture, native media pipelines, orthogonal extension protocol kinodeck.manifest/v1, and documentation roadmap.
---

KinoDeck is a cross-platform native **live-streaming & VOD media client** built for **Windows, macOS, Linux, and Android** using **Rust + [`nsh`](https://github.com/longbridge/nsh)** — with **zero WebView, CEF, or Electron overhead**.

> [!IMPORTANT]
> **Zero Built-in Sources**: KinoDeck is an open-source player and extension host only. It includes zero preloaded live channels, VOD servers, or third-party repositories. All manifests, plugin repos, and playlists are imported by the user.

## Why Native Rust + `nsh`

Traditional cross-platform media apps suffer from WebView/browser rasterization or Dart VM thread overhead. KinoDeck delegates media decoding, networking, and sandbox execution directly to Rust:

- **Native Graphics & Decode Pipelines**: **Direct3D 11 + DirectComposition** zero-copy presentation on Windows; async **NDK `AMediaCodec` + `AAudio POWER_SAVING` + `SurfaceView (BLAST)`** on Android (without loading `libmpv` for normal FLV/HLS); native view pipelines on macOS and Linux.
- **Sandboxed QuickJS Engine**: Static ES2023 runtime (`rquickjs`) with a strict `64 MB` heap cap, `512 KB` stack limit, SSRF guard, and native Rust bridges for HTTP, CSS/XPath/drpy scraping, cryptography, codecs, and storage.
- **Deterministic Local HTTP Relay**: Injects upstream `Referer`/`User-Agent`/`Cookie` headers, strips fake PNG headers from MPEG-TS segments, and filters HLS M3U8 ad breaks cleanly.

## Why a Unified Enhanced JS Source Model

KinoDeck centers on a **unified, enhanced QuickJS source model** (alongside declarative `cms`, `t4`, `playlist`, and `http_api`) instead of layering fragmented legacy TVBox formats. Because clients implement `.jar`, Python, and custom rule dialects inconsistently, importing legacy configs often leads to confusing failures; with consistent native `Host.*` bridges, existing Python, `.jar`, and `drpy` sources can be ported cleanly to run reliably across every platform.

## Orthogonal Protocol: `driver` × `capabilities`

`kinodeck.manifest/v1` separates **how items execute (`driver`)** from **what features they expose (`capabilities`)**:

| `driver` | `vod` | `live` | `danmaku` | Typical Use |
| :--- | :---: | :---: | :---: | :--- |
| **`cms`** | ✓ | — | — | Standard MacCMS V10 JSON / XML endpoints (zero JS) |
| **`t4`** | ✓ | — | — | Remote paginated T4 endpoints (zero JS) |
| **`script_js`** | ✓ | ✓ | ✓ | QuickJS single `.js` or multi-module `.zip` plugins |
| **`http_api`** | — | — | ✓ | Declarative DandanPlay / `danmu_api` providers |
| **`playlist`** | — | ✓ | — | M3U / M3U8 IPTV playlists (standalone or inside `kinodeck.manifest/v1`) |
| **`angellive_zip`** | — | ✓ | ✓ | AngelLive `.zip` plugins & `plugin_js_v1` live danmaku |

> [!TIP]
> **Must-Ignore Forward Compatibility**: Older KinoDeck builds mark unknown future drivers or capabilities as `unsupported` or `upgrade_required` on that specific item without rejecting supported items in the same manifest.

## Key Downloads & Chapters

- TypeScript SDK types: [`kinodeck-sdk.d.ts`](/sdk/kinodeck-sdk.d.ts)
- Manifest JSON Schema: [`kinodeck.manifest.v1.schema.json`](/schemas/kinodeck.manifest.v1.schema.json)
- Start reading: [Quickstart](/docs/quickstart/) · [Official AI Skill](/docs/ai-skill/) · [Manifest v1 Spec](/docs/manifest-v1/) · [JS SDK Reference](/docs/js-sdk/)
