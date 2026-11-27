"use client";

import React, { useMemo, useState } from "react";
import { Download, Sparkles } from "lucide-react";
import { CodeBlock } from "./CodeBlock";
import { usePrefs } from "./Providers";

type DriverOption = "cms" | "t4" | "script_js" | "http_api";
type CapOption = "vod" | "live" | "danmaku";

export function ManifestGenerator() {
  const { lang } = usePrefs();
  const [manifestId, setManifestId] = useState("my-livedeck-sources");
  const [manifestName, setManifestName] = useState("My LiveDeck Sources");
  const [itemId, setItemId] = useState("example-vod");
  const [itemName, setItemName] = useState("Example VOD Source");
  const [driver, setDriver] = useState<DriverOption>("script_js");
  const [capability, setCapability] = useState<CapOption>("vod");
  const [sourceUrl, setSourceUrl] = useState("https://example.com/scripts/example.js");
  const [mirrorUrl, setMirrorUrl] = useState("https://cdn.jsdelivr.net/gh/example/repo@main/");
  const [referer, setReferer] = useState("https://example.com/");
  const [relayMode, setRelayMode] = useState<"auto" | "always" | "never">("auto");
  const [danmakuProtocol, setDanmakuProtocol] = useState<"dandanplay" | "danmu_api">("dandanplay");
  const [nsfw, setNsfw] = useState(false);
  const [enabledByDefault, setEnabledByDefault] = useState(true);
  const [includeAdRule, setIncludeAdRule] = useState(true);

  const generatedJson = useMemo(() => {
    const cleanId = manifestId.trim() || "my-livedeck-sources";
    const cleanItemId = itemId.trim() || "example-vod";
    const cleanUrl = sourceUrl.trim() || "https://example.com/source";

    const item: Record<string, unknown> = {
      id: cleanItemId,
      name: itemName.trim() || cleanItemId,
      driver,
      capabilities: [capability],
      source: {
        url: cleanUrl,
        ...(driver === "script_js" ? { entry: "index.js", version: "1.0.0" } : {}),
      },
      meta: {
        tags: [capability === "danmaku" ? "弹幕" : "影视"],
        nsfw,
        enabledByDefault,
      },
    };

    if (capability === "vod" && driver !== "http_api") {
      item.vod = {
        searchable: true,
        quickSearch: true,
        filterable: driver !== "cms",
      };
      item.playback = {
        ...(referer.trim() ? { headers: { Referer: referer.trim() } } : {}),
        relay: relayMode,
      };
    }

    if (capability === "danmaku" && driver === "http_api") {
      item.danmaku = {
        protocol: danmakuProtocol,
        format: "dandanplay_json",
        priority: 100,
        autoMatch: true,
      };
    }

    const doc: Record<string, unknown> = {
      schema: "livedeck.manifest/v1",
      id: cleanId,
      name: manifestName.trim() || cleanId,
      ...(mirrorUrl.trim() ? { mirrors: [mirrorUrl.trim()] } : {}),
      ...(includeAdRule && capability === "vod"
        ? {
            adRules: [
              {
                id: "strip-hls-ads",
                hosts: [],
                itemIds: [cleanItemId],
                stripDiscontinuity: true,
                stripOffHostSegments: true,
              },
            ],
          }
        : {}),
      items: [item],
    };

    return JSON.stringify(doc, null, 2);
  }, [
    manifestId,
    manifestName,
    itemId,
    itemName,
    driver,
    capability,
    sourceUrl,
    mirrorUrl,
    referer,
    relayMode,
    danmakuProtocol,
    nsfw,
    enabledByDefault,
    includeAdRule,
  ]);

  const handleDriverChange = (next: DriverOption) => {
    setDriver(next);
    if (next === "http_api") {
      setCapability("danmaku");
      setSourceUrl("https://api.dandanplay.net");
    } else if (next === "cms") {
      setCapability("vod");
      setSourceUrl("https://vod.example.com/api.php/provide/vod/");
    } else if (next === "t4") {
      setCapability("vod");
      setSourceUrl("https://t4.example.com/vod");
    } else {
      setCapability("vod");
      setSourceUrl("https://example.com/scripts/example.js");
    }
  };

  const handleDownload = () => {
    const blob = new Blob([generatedJson + "\n"], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "manifest.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="my-6 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-xs sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold text-[var(--ink)]">
              {lang === "zh"
                ? "livedeck.manifest/v1 交互式清单生成器"
                : "Interactive livedeck.manifest/v1 Builder"}
            </div>
            <div className="text-xs text-[var(--ink-muted)]">
              {lang === "zh"
                ? "实时生成符合 Schema 的清单配置，可直接下载或在 LiveDeck 中导入"
                : "Generate schema-compliant manifest.json ready for LiveDeck import"}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{lang === "zh" ? "下载 manifest.json" : "Download manifest.json"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink)]">Manifest ID</span>
          <input
            value={manifestId}
            onChange={(e) => setManifestId(e.target.value)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink)]">
            {lang === "zh" ? "清单名称 (name)" : "Manifest Name"}
          </span>
          <input
            value={manifestName}
            onChange={(e) => setManifestName(e.target.value)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink)]">Item ID</span>
          <input
            value={itemId}
            onChange={(e) => setItemId(e.target.value)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink)]">
            {lang === "zh" ? "源名称 (item.name)" : "Item Name"}
          </span>
          <input
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink)]">
            {lang === "zh" ? "驱动类型 (driver)" : "Driver"}
          </span>
          <select
            value={driver}
            onChange={(e) => handleDriverChange(e.target.value as DriverOption)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          >
            <option value="script_js">script_js (QuickJS Plugin)</option>
            <option value="cms">cms (MacCMS V10 JSON/XML)</option>
            <option value="t4">t4 (T4 Protocol)</option>
            <option value="http_api">http_api (DandanPlay / danmu_api)</option>
          </select>
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink)]">
            {lang === "zh" ? "能力声明 (capabilities)" : "Capability"}
          </span>
          <select
            value={capability}
            onChange={(e) => setCapability(e.target.value as CapOption)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          >
            <option value="vod">vod</option>
            <option value="danmaku">danmaku</option>
            <option value="live">live</option>
          </select>
        </label>

        <label className="block space-y-1.5 text-xs sm:col-span-2">
          <span className="font-medium text-[var(--ink)]">
            {lang === "zh" ? "源入口地址 (source.url)" : "Source URL (source.url)"}
          </span>
          <input
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink)]">
            {lang === "zh" ? "CDN 镜像前缀（可选 mirrors）" : "CDN Mirror Prefix (optional)"}
          </span>
          <input
            value={mirrorUrl}
            onChange={(e) => setMirrorUrl(e.target.value)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        {driver === "http_api" && capability === "danmaku" ? (
          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-[var(--ink)]">Danmaku Protocol</span>
            <select
              value={danmakuProtocol}
              onChange={(e) => setDanmakuProtocol(e.target.value as "dandanplay" | "danmu_api")}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            >
              <option value="dandanplay">dandanplay</option>
              <option value="danmu_api">danmu_api</option>
            </select>
          </label>
        ) : (
          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-[var(--ink)]">
              {lang === "zh" ? "播放请求头 Referer（可选）" : "Playback Referer Header"}
            </span>
            <input
              value={referer}
              onChange={(e) => setReferer(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            />
          </label>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-5 text-xs text-[var(--ink-secondary)]">
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={enabledByDefault}
            onChange={(e) => setEnabledByDefault(e.target.checked)}
            className="accent-[var(--accent)]"
          />
          <span>enabledByDefault</span>
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={nsfw}
            onChange={(e) => setNsfw(e.target.checked)}
            className="accent-[var(--accent)]"
          />
          <span>meta.nsfw</span>
        </label>
        {capability === "vod" ? (
          <>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={includeAdRule}
                onChange={(e) => setIncludeAdRule(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              <span>{lang === "zh" ? "启用 M3U8 去广告规则" : "Include HLS Ad Strip Rule"}</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <span>relay:</span>
              <select
                value={relayMode}
                onChange={(e) => setRelayMode(e.target.value as "auto" | "always" | "never")}
                className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-xs text-[var(--ink)]"
              >
                <option value="auto">auto</option>
                <option value="always">always</option>
                <option value="never">never</option>
              </select>
            </label>
          </>
        ) : null}
      </div>

      <CodeBlock code={generatedJson} language="json" filename="manifest.json" />
    </div>
  );
}
