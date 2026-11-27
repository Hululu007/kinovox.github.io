"use client";

import React from "react";
import { Callout } from "@/components/Callout";
import { CodeBlock } from "@/components/CodeBlock";
import { DocsShell, type TocHeading } from "@/components/DocsShell";
import { usePrefs } from "@/components/Providers";

const TOC: TocHeading[] = [
  { id: "import", titleZh: "导入源与订阅管理", titleEn: "Importing Sources" },
  { id: "vod-danmaku", titleZh: "点播播放与时间轴弹幕", titleEn: "VOD & Timed Danmaku" },
  { id: "casting", titleZh: "DLNA / AirPlay 投屏", titleEn: "Casting & LAN Proxy" },
  { id: "sync", titleZh: "WebDAV 同步与数据迁移", titleEn: "WebDAV & Backups" },
  { id: "nsfw", titleZh: "NSFW 内容过滤与隐藏开关", titleEn: "NSFW Filtering Toggle" },
];

export default function UserGuidePage() {
  const { lang } = usePrefs();

  return (
    <DocsShell toc={TOC}>
      <section className="space-y-3">
        <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
          {lang === "zh" ? "使用手册" : "User Guide"}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          {lang === "zh" ? "LiveDeck 用户使用指南" : "LiveDeck User Guide"}
        </h1>
        <p>
          {lang === "zh"
            ? "覆盖订阅导入、点播时间轴弹幕、投屏中转、WebDAV 云同步，以及本机隐藏的 NSFW 内容开关。"
            : "Learn how to import sources, tune VOD timed danmaku, cast with LAN proxy, sync backups over WebDAV, and control NSFW visibility."}
        </p>
      </section>

      <section id="import" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "1. 导入源与自动识别" : "1. Importing Sources & Auto-Detection"}
        </h2>
        <p>
          {lang === "zh"
            ? "在客户端打开「扩展与源 → 添加订阅」，输入 HTTP/HTTPS 链接或选择本地文件后，LiveDeck 会自动探测识别输入类型："
            : "Open Extensions → Add Subscription and paste an HTTPS URL or pick a local file. LiveDeck probes and routes the resource automatically:"}
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          <li>
            <code className="font-mono text-[var(--ink)]">livedeck.manifest/v1</code>：
            {lang === "zh"
              ? "弹出「导入清单确认弹窗」，可自由勾选/反选需要的点播源、直播源或弹幕源后再导入。"
              : "Opens an interactive selection modal letting you toggle items before saving."}
          </li>
          <li>
            <code className="font-mono text-[var(--ink)]">AngelLive plugin_repo JSON</code>：
            {lang === "zh"
              ? "识别为直播插件仓库订阅，支持一键批量安装或单独安装。"
              : "Recognized as a live-plugin repository with batch and single install actions."}
          </li>
          <li>
            <code className="font-mono text-[var(--ink)]">M3U / M3U8 / #genre# TXT</code>：
            {lang === "zh"
              ? "识别为 IPTV 播放列表，预览频道与分组数量，并支持自定义 User-Agent。"
              : "Detected as IPTV playlist with channel/group preview and optional User-Agent."}
          </li>
        </ul>
      </section>

      <section id="vod-danmaku" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "2. 点播播放与时间轴弹幕" : "2. VOD Playback & Timed Danmaku"}
        </h2>
        <p>
          {lang === "zh"
            ? "播放器内置完整 VOD 交互：双击左右快进/快退（连续点击累加秒数）、长按自定义倍速、片头片尾自动跳过、多线路/音轨/字幕切换。弹幕控制条支持："
            : "VOD playback supports cumulative double-tap seeking, customizable long-press speed, intro/outro auto-skip, stream/audio/subtitle switching, and timed danmaku controls:"}
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          <li>
            {lang === "zh"
              ? "手动偏移微调（如 ±0.5s / ±2s / ±5s）快速对齐片源延迟；"
              : "Fine-grained timeline offset adjustment (±0.5s / ±2s / ±5s) to align sync drift;"}
          </li>
          <li>
            {lang === "zh"
              ? "内置弹幕轨道与外部弹幕源手动搜片重选，并持久化记住该剧集的手动绑定；"
              : "Manual search & track switching persisted per show;"}
          </li>
          <li>
            {lang === "zh"
              ? "在「设置 → 播放与弹幕」中可填写自定义 danmu_api / 弹弹Play 服务器地址，并随备份同步。"
              : "Optional custom danmu_api / DandanPlay endpoint configurable under Settings → Playback."}
          </li>
        </ul>
      </section>

      <section id="casting" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "3. 局域网 DLNA 投屏与 AirPlay" : "3. DLNA & AirPlay Casting"}
        </h2>
        <p>
          {lang === "zh"
            ? "若待投屏视频源校验 Referer、User-Agent、Cookie 或采用本地中继，请在投屏弹窗开启「局域网中转代理」。开启后电视只需拉取本机局域网代理流，由 LiveDeck 代为注入请求头转发，完美避免电视直接播放 403。"
            : "Enable LAN Relay Proxy in the cast sheet whenever a stream requires custom Referer, User-Agent, or Cookie headers that smart TVs cannot attach directly."}
        </p>
      </section>

      <section id="sync" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "4. 双轨配置与 WebDAV 云同步" : "4. Dual-Track Storage & WebDAV Sync"}
        </h2>
        <p>
          {lang === "zh"
            ? "所有配置拆分为本机独享（local/device.json，如窗口模式、主题、音量、allowNsfw）与可同步状态（synced/，如收藏、历史、订阅、清单与墓碑快照）。"
            : "Preferences are strictly separated into device-local settings (local/device.json) and syncable state (favorites, history, manifests, subscriptions & 90-day tombstones)."}
        </p>
        <CodeBlock
          language="text"
          filename="data_dir layout"
          code={`data_dir/
├── local/
│   ├── device.json              # 永不同步（主题/语言/allowNsfw 等）
│   └── webdav.json              # 仅本机保存的 WebDAV 凭据
├── synced/
│   ├── settings.json            # 播放倍率/跳过片头片尾/关键词屏蔽/弹幕 API
│   ├── manifests.json           # 清单快照 + 90 天 tombstones
│   ├── subscriptions.json       # 插件订阅 + tombstones
│   ├── playlists.json           # IPTV 实例 + tombstones
│   ├── live_favorites.json      # 直播收藏 + tombstones
│   ├── vod_favorites.json       # 点播收藏 + tombstones
│   └── vod_history.json         # 点播续播进度 + tombstones
└── local_manifests/             # 本地导入的 JSON 清单副本`}
        />
      </section>

      <section id="nsfw" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "5. NSFW 内容开关（连续点击 5 次版本号解锁）" : "5. Hidden NSFW Toggle (Tap Version 5 Times)"}
        </h2>
        <p>
          {lang === "zh"
            ? "清单条目的 meta.nsfw 字段设为 true 时，LiveDeck 默认在扩展列表、订阅导入勾选弹窗、点播主页、聚合搜索与 Rust 后端全部拦截并隐藏。"
            : "Manifest items tagged with meta.nsfw: true are hidden everywhere by default (Extensions, VOD home, search, and Rust backend dispatch)."}
        </p>
        <Callout variant="warning" title={lang === "zh" ? "如何显示「启用NSFW内容」开关" : "How to Reveal the NSFW Toggle"}>
          {lang === "zh"
            ? "前往「设置 → 通用 → 关于」，在 2.5 秒内连续点击版本号胶囊（例如 v0.0.1）5 次，即可显示「启用NSFW内容」开关。该状态仅保存于本机 local/device.json（allowNsfw），绝不会上传或导出到任何备份。"
            : "Open Settings → General → About and tap the version pill (e.g. v0.0.1) 5 times within 2.5 seconds to reveal the NSFW content switch. This flag stays strictly in local/device.json and is never synced."}
        </Callout>
      </section>
    </DocsShell>
  );
}
