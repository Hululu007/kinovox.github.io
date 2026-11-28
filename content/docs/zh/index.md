---
title: 认识 LiveDeck
description: 全平台原生直播与影视聚合客户端架构、正交扩展协议与文档路线图。
---

LiveDeck 是一个面向 **Windows、macOS、Linux 与 Android** 的高性能开源媒体聚合客户端，基于 **Rust + [`nsh`](https://github.com/longbridge/nsh)** 原生 UI 框架构建，**不内置 Electron、CEF 或 WebView2 渲染常驻进程**。

> [!IMPORTANT]
> **无内置源原则**：LiveDeck 本体不预装、不分发任何直播流地址、点播站点或第三方脚本插件。所有数据源（`livedeck.manifest/v1` 清单、AngelLive 插件仓库、M3U / M3U8 播放列表）均由用户自主导入。

## 为什么选择原生 Rust + `nsh` 架构

传统跨端媒体客户端通常受限于浏览器的 DOM 光栅重绘或 Flutter 引擎的线程开销。LiveDeck 将所有重负载管线完全下沉至 Rust 层：

- **图形与渲染管道**：Windows 采用 **Direct3D 11 + DirectComposition** 独立合成图层（零拷贝 `d3d11va`）；Android 常规直播直走 **NDK `AMediaCodec` 异步硬解 + `AAudio POWER_SAVING` + 独立 `SurfaceView (BLAST)`**，无需拉起 `libmpv`；macOS 与 Linux 直接接入系统原生视图管道。
- **插件沙盒运行时**：内置通过 `rquickjs` 静态编译的 QuickJS ES2023 引擎，每个插件拥有独立的 `32 MB` 堆上限与 `512 KB` 栈上限，并通过 Rust 原生桥接完成 HTTP、CSS/XPath 解析、加密解密与编码转换。
- **确定性本地中继（Relay）**：内置本地 HTTP 代理中继服务，负责注入受限制流的 `Referer`/`User-Agent`/`Cookie`、剥离伪装图片头部的 TS 切片，以及按规则净化 HLS M3U8 中的广告插播切片。

## 为什么以统一增强 JS 源为核心

LiveDeck 以**统一的增强 QuickJS 源**为核心（配合声明式 `cms` / `t4` / `playlist` / `http_api`），避免直接叠加传统 TVBox 的多套兼容格式。不同软件对 `.jar`、Python 及非标规则的支持程度不一，导入后容易因实现差异让用户困惑；基于统一的增强 `Host.*` 能力，现有 Python / `.jar` / `drpy` 源可快速移植，做到一份规范全端一致运行。

## 核心正交模型：`driver` × `capabilities`

LiveDeck 的统一扩展协议 **`livedeck.manifest/v1`** 将「如何执行代码（`driver`）」与「向应用提供哪些能力（`capabilities`）」彻底正交解耦：

| `driver` | `vod`（点播） | `live`（直播） | `danmaku`（弹幕） | 适用场景 |
| :--- | :---: | :---: | :---: | :--- |
| **`cms`** | ✓ | — | — | 标准苹果 CMS / MacCMS V10 JSON & XML 站点，零代码声明接入 |
| **`t4`** | ✓ | — | — | 服务端标准 T4 分页 / 筛选 / 播放接口 |
| **`script_js`** | ✓ | ✓ | ✓ | QuickJS 单文件 `.js` 或多模块 `.zip` 插件（支持点播爬虫、本地代理与自定义弹幕） |
| **`http_api`** | — | — | ✓ | 声明式标准弹幕 API（如弹弹Play / 自建 `danmu_api`），无需写一行脚本 |
| **`playlist`** | — | ✓ | — | M3U / M3U8 电视直播播放列表（可独立导入，也可在 `livedeck.manifest/v1` 中分发） |
| **`angellive_zip`** | — | ✓ | ✓ | AngelLive 兼容 `.zip` 直播扩展与 `plugin_js_v1` 实时弹幕 |

> [!TIP]
> **Must-Ignore 向前兼容保证**：当新版清单新增驱动或能力字段时，旧版客户端只会把无法识别的单个条目状态标为 `unsupported` 或 `upgrade_required`，不会影响同一清单中其它有效源正常加载。

## 规范文件与阅读路线

| 文件 / 章节 | 用途说明 | 链接 |
| :--- | :--- | :--- |
| **`livedeck-sdk.d.ts`** | QuickJS `Host.*` 完整 TypeScript 类型定义 | [`livedeck-sdk.d.ts`](/sdk/livedeck-sdk.d.ts) |
| **`manifest.v1.schema.json`** | `manifest.json` IDE 自动补全与校验 Schema | [`livedeck.manifest.v1.schema.json`](/schemas/livedeck.manifest.v1.schema.json) |
| **用户与快速上手** | 导入订阅、点播手势、DLNA 投屏、WebDAV 同步、5 连击解锁 NSFW | [快速上手](/docs/quickstart/) |
| **官方 AI Skill** | 一行命令安装 `livedeck-source-dev`，让 AI 辅助生成或迁移源 | [AI Skill 指南](/docs/ai-skill/) |
| **协议与实战** | `manifest.json` 规范、点播 JS 实战、迁移教程与 `Host.*` 详册 | [Manifest v1](/docs/manifest-v1/) · [JS SDK](/docs/js-sdk/) |
