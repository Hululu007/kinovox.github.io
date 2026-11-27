"use client";

import React, { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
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
    <div className="my-6 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div>
          <div className="text-sm font-semibold text-[var(--ink)]">
            {lang === "zh" ? "清单可视化构建器" : "Manifest v1 Builder"}
          </div>
          <div className="mt-0.5 text-xs text-[var(--ink-muted)]">
            {lang === "zh"
              ? "实时生成符合 Schema 规范的 manifest.json"
              : "Generate schema-compliant manifest.json ready for import"}
          </div>
        </div>
        <Button size="sm" onClick={handleDownload}>
          <Download className="h-3.5 w-3.5" />
          <span>{lang === "zh" ? "下载 manifest.json" : "Download JSON"}</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink)]">Manifest ID</span>
          <input
            value={manifestId}
            onChange={(e) => setManifestId(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink)]">
            {lang === "zh" ? "清单名称 (name)" : "Manifest Name"}
          </span>
          <input
            value={manifestName}
            onChange={(e) => setManifestName(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink)]">Item ID</span>
          <input
            value={itemId}
            onChange={(e) => setItemId(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink)]">
            {lang === "zh" ? "源名称 (item.name)" : "Item Name"}
          </span>
          <input
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        <div className="space-y-1.5 text-xs">
          <span className="block font-medium text-[var(--ink)]">
            {lang === "zh" ? "驱动类型 (driver)" : "Driver"}
          </span>
          <Select value={driver} onValueChange={(v) => handleDriverChange(v as DriverOption)}>
            <SelectTrigger className="font-mono">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="script_js">script_js (QuickJS Plugin)</SelectItem>
              <SelectItem value="cms">cms (MacCMS V10 JSON/XML)</SelectItem>
              <SelectItem value="t4">t4 (T4 Protocol)</SelectItem>
              <SelectItem value="http_api">http_api (DandanPlay / danmu_api)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5 text-xs">
          <span className="block font-medium text-[var(--ink)]">
            {lang === "zh" ? "能力声明 (capabilities)" : "Capability"}
          </span>
          <Select value={capability} onValueChange={(v) => setCapability(v as CapOption)}>
            <SelectTrigger className="font-mono">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="vod">vod</SelectItem>
              <SelectItem value="danmaku">danmaku</SelectItem>
              <SelectItem value="live">live</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <label className="block space-y-1.5 text-xs sm:col-span-2">
          <span className="font-medium text-[var(--ink)]">
            {lang === "zh" ? "源入口地址 (source.url)" : "Source URL"}
          </span>
          <input
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink)]">
            {lang === "zh" ? "CDN 镜像前缀（可选）" : "CDN Mirror Prefix (optional)"}
          </span>
          <input
            value={mirrorUrl}
            onChange={(e) => setMirrorUrl(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        {driver === "http_api" && capability === "danmaku" ? (
          <div className="space-y-1.5 text-xs">
            <span className="block font-medium text-[var(--ink)]">Danmaku Protocol</span>
            <Select
              value={danmakuProtocol}
              onValueChange={(v) => setDanmakuProtocol(v as "dandanplay" | "danmu_api")}
            >
              <SelectTrigger className="font-mono">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="dandanplay">dandanplay</SelectItem>
                <SelectItem value="danmu_api">danmu_api</SelectItem>
              </SelectContent>
            </Select>
          </div>
        ) : (
          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-[var(--ink)]">
              {lang === "zh" ? "播放请求头 Referer（可选）" : "Playback Referer Header"}
            </span>
            <input
              value={referer}
              onChange={(e) => setReferer(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            />
          </label>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-6 border-t border-[var(--border)] pt-4 text-xs text-[var(--ink-secondary)]">
        <label className="inline-flex cursor-pointer items-center gap-2">
          <Switch checked={enabledByDefault} onCheckedChange={setEnabledByDefault} />
          <span className="font-mono">enabledByDefault</span>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2">
          <Switch checked={nsfw} onCheckedChange={setNsfw} />
          <span className="font-mono">meta.nsfw</span>
        </label>

        {capability === "vod" ? (
          <>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <Switch checked={includeAdRule} onCheckedChange={setIncludeAdRule} />
              <span>{lang === "zh" ? "HLS 去广告规则" : "HLS Ad Strip Rule"}</span>
            </label>

            <div className="inline-flex items-center gap-2">
              <span className="font-mono">relay</span>
              <div className="w-28">
                <Select
                  value={relayMode}
                  onValueChange={(v) => setRelayMode(v as "auto" | "always" | "never")}
                >
                  <SelectTrigger className="h-7.5 font-mono">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">auto</SelectItem>
                    <SelectItem value="always">always</SelectItem>
                    <SelectItem value="never">never</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </>
        ) : null}
      </div>

      <CodeBlock code={generatedJson} language="json" filename="manifest.json" />
    </div>
  );
}
