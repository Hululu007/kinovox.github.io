"use client";

import React from "react";
import { Callout } from "@/components/Callout";
import { CodeBlock } from "@/components/CodeBlock";
import { DocsShell, type TocHeading } from "@/components/DocsShell";
import { usePrefs } from "@/components/Providers";

const TOC: TocHeading[] = [
  { id: "import", titleZh: "1. 导入源与订阅识别", titleEn: "1. Importing Sources" },
  { id: "vod-playback", titleZh: "2. 点播操控、手势与弹幕", titleEn: "2. VOD Controls & Danmaku" },
  { id: "casting", titleZh: "3. DLNA 代理投屏与 AirPlay", titleEn: "3. Casting & LAN Proxy" },
  { id: "sync", titleZh: "4. 双轨配置与 WebDAV 同步", titleEn: "4. Storage & WebDAV Sync" },
  { id: "nsfw", titleZh: "5. 隐藏 NSFW 内容开关", titleEn: "5. Hidden NSFW Toggle" },
  { id: "faq", titleZh: "6. 常见问题排查", titleEn: "6. FAQ & Troubleshooting" },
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
          {lang === "zh" ? "LiveDeck 完整用户使用指南" : "LiveDeck User Guide"}
        </h1>
        <p>
          {lang === "zh"
            ? "从导入第一份清单、播放手势与时间轴弹幕微调，到 DLNA 局域网中转投屏、WebDAV 跨设备同步、隐藏 NSFW 开关与常见异常排查。"
            : "Everything from importing your first manifest and using VOD gestures to DLNA LAN proxy casting, WebDAV tombstone sync, NSFW isolation, and troubleshooting."}
        </p>
      </section>

      <section id="import" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "1. 导入源与自动嗅探识别" : "1. Importing Sources & Auto-Detection"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "打开侧边栏「扩展与源 → 添加订阅」，支持粘贴 HTTPS 订阅链接或导入本地文件，LiveDeck 会自动识别 3 类格式："
            : "Open Extensions → Add Subscription and paste a URL or pick a local file. LiveDeck classifies inputs automatically:"}
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          <li>
            <code className="font-mono text-[var(--ink)]">livedeck.manifest/v1</code>：
            {lang === "zh"
              ? "展示清单内容勾选列表，支持按条目单独启用/停用或批量全选反选。本地导入时会托管一份副本至 local_manifests/，原文件被清理或移动后依然可靠。"
              : "Shows item checklist and copies local manifests into managed storage."}
          </li>
          <li>
            <code className="font-mono text-[var(--ink)]">AngelLive plugin_repo (plugins.json)</code>：
            {lang === "zh"
              ? "识别为直播扩展仓库，支持一键全部安装并在启动时自动升级已安装插件。"
              : "Live plugin repository supporting one-click batch installation."}
          </li>
          <li>
            <code className="font-mono text-[var(--ink)]">M3U / M3U8 / #genre# TXT</code>：
            {lang === "zh"
              ? "自动探测频道数、分组结构与编码格式（UTF-8 / GB18030），并支持在导入前覆写默认 User-Agent。"
              : "Previews channels/groups with UTF-8/GB18030 auto-detection and custom UA."}
          </li>
        </ul>
      </section>

      <section id="vod-playback" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "2. 点播播放器操控与时间轴弹幕" : "2. VOD Gestures & Timed Danmaku"}
        </h2>
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="px-3.5 py-2.5 font-medium">{lang === "zh" ? "交互 / 功能" : "Control"}</th>
                <th className="px-3.5 py-2.5 font-medium">{lang === "zh" ? "行为说明" : "Behavior"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {[
                ["双击左/右半区（移动端）", "快退或快进（支持设置 5 / 10 / 15 / 30 秒，短时间内连续双击累加步长）", "Double-tap left/right to seek (cumulative streak with configurable 5/10/15/30s step)"],
                ["长按视频画面 / 桌面快捷键", "临时切换长按倍速（默认 2.0x，范围 1.5x–3.0x），松手恢复原速", "Hold screen for fast-forward speed (1.5x–3.0x), releases back cleanly"],
                ["自动跳过片头 / 片尾", "读取全局设置或片源自带 skip.intro / skip.outro / segments，自动跳过", "Honors global skip settings and per-source skip intervals"],
                ["点播时间轴弹幕", "支持在控制栏实时开关弹幕、手动搜片重选弹幕轨道并持久化记住、以及正负秒数偏移微调", "Toggle, manually search/rebind danmaku tracks, or shift timeline offset"],
                ["自定义弹幕库 API", "在「设置 → 播放与弹幕」配置兼容 danmu_api / 弹弹Play 的后端地址，并随备份同步", "Set custom danmu_api / DandanPlay URL synced via backups"],
              ].map(([k, zh, en]) => (
                <tr key={k}>
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-medium text-[var(--ink)]">{k}</td>
                  <td className="px-3.5 py-2.5 text-[var(--ink-secondary)]">{lang === "zh" ? zh : en}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="casting" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "3. DLNA 局域网代理投屏与 AirPlay" : "3. DLNA LAN Proxy & AirPlay"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "部分直播/点播流的真实地址校验 Referer、User-Agent、Cookie 或采用本地中继，智能电视直接请求会出现 403。在投屏弹窗内打开「局域网中转代理」后，LiveDeck 会在本机 LAN 地址启动转发服务并注入所需请求头，同时重写 M3U8 分片链接后发给电视，兼容乐播投屏与各类原生 DLNA 接收端。"
            : "Turn on LAN Proxy Relay inside the Cast dialog whenever streams enforce Referer/UA/Cookie headers; LiveDeck rewrites playlists and proxies segments locally for TVs."}
        </p>
      </section>

      <section id="sync" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "4. 双轨存储与 WebDAV 云同步" : "4. Dual-Track Storage & WebDAV Sync"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "LiveDeck 严格把配置拆分为「仅本机生效（local/）」与「多端同步（synced/）」：音量、窗口模式、深浅色、语言、WebDAV 账密与 allowNsfw 永不上云；而收藏、观看进度、订阅列表、清单与 90 天墓碑删除记录（Tombstones）通过 WebDAV 合并或导出为完整 .zip 备份。"
            : "Device-local settings (theme, language, volume, WebDAV credentials, allowNsfw) stay under local/ forever, while syncable data uses 90-day tombstone merge."}
        </p>
        <CodeBlock
          language="text"
          filename="data_dir directory layout"
          code={`data_dir/
├── local/
│   ├── device.json              # LocalSettings：永不同步（appearance / language / allowNsfw 等）
│   └── webdav.json              # WebDAV 服务器地址与密码（仅本机）
├── synced/
│   ├── settings.json            # SyncedSettings：倍速/片头片尾跳过/屏蔽词/自定义弹幕 API
│   ├── manifests.json           # Manifest 快照与 itemOverrides + 90 天 tombstones
│   ├── subscriptions.json       # 插件仓库订阅 + tombstones
│   ├── playlists.json           # IPTV 列表 + tombstones
│   ├── live_favorites.json      # 直播收藏 + tombstones
│   ├── vod_favorites.json       # 点播收藏 + tombstones
│   └── vod_history.json         # 点播续播进度 + tombstones
└── local_manifests/             # 本地导入的 manifest JSON 托管副本`}
        />
      </section>

      <section id="nsfw" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "5. 隐藏 NSFW 开关与本机隔离说明" : "5. Hidden NSFW Toggle"}
        </h2>
        <Callout variant="warning" title={lang === "zh" ? "连续点击 5 次版本号解锁" : "Tap Version 5 Times to Unlock"}>
          <ol className="list-decimal space-y-1 pl-4 text-xs sm:text-sm">
            <li>前往「设置 → 通用 → 关于」，在 2.5 秒内连续点击版本号胶囊（如 <code className="font-mono">v0.0.1</code>）5 次（第 3–4 次会提示剩余点击次数）。</li>
            <li>触发后即刻出现「启用NSFW内容」开关。该配置保存在本机 <code className="font-mono">local/device.json</code>，不会同步到 WebDAV 或 .zip 备份。</li>
            <li>未开启时，清单中带有 <code className="font-mono">meta.nsfw: true</code> 的源在扩展列表、订阅勾选、点播主页、搜索与 Rust 后端全部隐藏拦截（且导入时不覆盖它们的默认启用状态）；随时开启开关即可立刻显示出来。</li>
          </ol>
        </Callout>
      </section>

      <section id="faq" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "6. 常见问题排查" : "6. Troubleshooting"}
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>
            <strong className="text-[var(--ink)]">Windows 绿色包无法打开视频？</strong>{" "}
            {lang === "zh"
              ? "请确认同目录下存在 libmpv-2.dll；官方 ZIP 压缩包解压时请完整解压 LiveDeck 整个文件夹，不要只单独拖出 LiveDeck.exe。"
              : "Ensure libmpv-2.dll sits beside LiveDeck.exe from the extracted portable folder."}
          </li>
          <li>
            <strong className="text-[var(--ink)]">导入本地自建 NAS/局域网接口报安全拦截？</strong>{" "}
            {lang === "zh"
              ? "默认 SSRF 策略阻断内网地址。可在扩展管理中为该特定订阅清单开启私网访问权限。"
              : "Enable private-network access specifically for your self-hosted manifest entry."}
          </li>
        </ul>
      </section>
    </DocsShell>
  );
}
