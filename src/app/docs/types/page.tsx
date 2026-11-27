"use client";

import React from "react";
import { CodeBlock } from "@/components/CodeBlock";
import { DocsShell, type TocHeading } from "@/components/DocsShell";
import { usePrefs } from "@/components/Providers";

const TOC: TocHeading[] = [
  { id: "vod-interface", titleZh: "1. LiveDeckVod 全部方法签名", titleEn: "1. LiveDeckVod Signatures" },
  { id: "catalog-types", titleZh: "2. 分类、条目与详情类型", titleEn: "2. Category, Item & Detail" },
  { id: "play-result", titleZh: "3. 播放结果（多流/DASH/字幕/跳过）", titleEn: "3. MediaPlayResult & Skip" },
  { id: "proxy-result", titleZh: "4. 本地代理响应 SdkProxyResponse", titleEn: "4. SdkProxyResponse" },
  { id: "error-codes", titleZh: "5. VodErrorCode 错误码手册", titleEn: "5. VodErrorCode Reference" },
];

export default function TypesDocsPage() {
  const { lang } = usePrefs();

  return (
    <DocsShell toc={TOC}>
      <section className="space-y-3">
        <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
          TypeScript SDK Contracts
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          {lang === "zh" ? "插件数据结构、返回契约与错误码" : "Plugin Return Types & Error Codes"}
        </h1>
        <p>
          {lang === "zh"
            ? "完整列出 script_js 插件必须遵守的数据结构与字段语义。全部类型定义已同步导出在 livedeck-sdk.d.ts，可直接下载用于 TypeScript / JSDoc 静态检查。"
            : "Complete specification of LiveDeckVod method signatures, play results (DASH, subtitles, skip intervals, danmakuTracks), proxy responses, and VodErrorCode."}
        </p>
      </section>

      <section id="vod-interface" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "1. globalThis.LiveDeckVod 方法签名" : "1. globalThis.LiveDeckVod Methods"}
        </h2>
        <CodeBlock
          language="ts"
          filename="livedeck-vod-interface.d.ts"
          code={`interface LiveDeckVodPlugin {
  home(payload: { config: Record<string, unknown> }):
    Promise<{ categories: SdkVodCategory[]; featured: SdkVodItem[] }> | { categories: SdkVodCategory[]; featured: SdkVodItem[] };

  category(payload: { categoryId: string; page: number; filters: Record<string, string>; config: Record<string, unknown> }):
    Promise<{ items: SdkVodItem[]; page: number; totalPages?: number | null; hasMore: boolean }> | ...;

  search(payload: { keyword: string; page: number; config: Record<string, unknown> }):
    Promise<{ items: SdkVodItem[]; page: number; totalPages?: number | null; hasMore: boolean }> | ...;

  detail(payload: { vodId: string; config: Record<string, unknown> }):
    Promise<SdkVodDetail> | SdkVodDetail;

  play(payload: { vodId: string; sourceId: string; episodeId: string; playData: string; config: Record<string, unknown> }):
    Promise<SdkMediaPlayResult> | SdkMediaPlayResult;

  // 可选：当 play() 返回 livedeck-proxy:// URL 时触发
  proxy?(payload: { path: string; query: string; params: Record<string, string>; headers: Record<string, string>; config: Record<string, unknown> }):
    Promise<SdkProxyResponse> | SdkProxyResponse;

  // 可选：当条目 capabilities 包含 "danmaku" 时触发
  searchDanmaku?(payload: { keyword: string; year?: number | null; season?: number | null; episode?: number | null; config: Record<string, unknown> }): ...;
  getDanmaku?(payload: { episodeId?: string; title?: string | null; episode?: number | null; playUrl?: string | null; config: Record<string, unknown> }): ...;
}`}
        />
      </section>

      <section id="catalog-types" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "2. 分类、筛选、影视卡片与详情结构" : "2. Category, Item & Detail Types"}
        </h2>
        <CodeBlock
          language="ts"
          filename="catalog-types.d.ts"
          code={`interface SdkVodCategory {
  id: string;
  name: string;
  filters?: Array<{
    key: string;           // 回传至 category({ filters }) 的键名
    name: string;          // UI 显示的筛选组标题，如 "年份"、"地区"
    defaultValue?: string | null;
    options: Array<{ value: string; label: string }>;
  }>;
}

interface SdkVodItem {
  vodId: string;
  title: string;
  originalTitle?: string | null;
  subtitle?: string | null;
  poster?: string | null;
  backdrop?: string | null;
  remark?: string | null;  // 卡片右上角角标，如 "全30集" / "1080P"
  year?: number | null;
  season?: number | null;
  region?: string | null;
  genres?: string[];
  rating?: string | null;
  kind?: "movie" | "series" | "anime" | "variety" | "documentary" | "other" | null;
  doubanId?: string | null;
  tmdbId?: string | null;
  imdbId?: string | null;
}

interface SdkVodDetail extends SdkVodItem {
  synopsis?: string | null;
  actors?: string[];
  directors?: string[];
  statusText?: string | null;
  sources: Array<{
    sourceId: string;
    name: string;
    episodes: Array<{
      episodeId: string;
      name: string;
      index: number;
      episodeNumber?: number | null; // 强烈建议准确提取，用于弹幕自动对齐集数
      playData: string;              // 传给 play({ playData }) 的原始凭据/URL
      durationSec?: number | null;
    }>;
  }>;
}`}
        />
      </section>

      <section id="play-result" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "3. SdkMediaPlayResult（多清晰度、DASH、字幕、片头跳过）" : "3. SdkMediaPlayResult Specification"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "除标准 streams[] 结构外，为简化从传统爬虫移植，js_driver 也兼容简写返回 { url, parse, headers } 或直接传入分离的 videoUrl + audioUrl 实现无声轨合流播放（如 B 站 DASH 4K）。"
            : "Supports multi-stream arrays, split DASH videoUrl+audioUrl, inline or remote subtitles, intro/outro/ad skip intervals, and embedded danmakuTracks."}
        </p>
        <CodeBlock
          language="ts"
          filename="media-play-result.d.ts"
          code={`interface SdkMediaPlayResult {
  streams: Array<{
    label: string;                // 显示在清晰度切换菜单，如 "4K HEVC" / "1080P"
    quality?: string | null;
    codec?: string | null;
    url?: string | null;          // 单流 URL（MP4 / HLS .m3u8 / HTTP-FLV / livedeck-proxy://）
    videoUrl?: string | null;     // DASH 分离视频轨（需与 audioUrl 成对提供）
    audioUrl?: string | null;     // DASH 分离音频轨
    userAgent?: string | null;
    headers?: Record<string, string>; // 播放时透传给 libmpv / 本地 HTTP 中继
    ttlSec?: number | null;
    expiresAt?: number | null;
  }>;
  subtitles?: Array<{
    label: string;
    lang?: string | null;
    format?: string | null;       // "srt" | "ass" | "vtt"
    url?: string | null;          // 远程字幕 URL
    body?: string | null;         // 或者直接内联字幕文本内容！
  }>;
  audioTracks?: Array<{ label: string; lang?: string | null; url: string }>;
  skip?: {
    intro?: [number, number] | null;  // [开始秒, 结束秒]，如 [5.5, 92.25]
    outro?: [number, number] | null;  // 如 [1200.5, 1320]
    segments?: Array<{ start: number; end: number; kind: "intro" | "outro" | "ad" | "recap" }>;
  } | null;
  danmakuTracks?: Array<{
    label: string;
    format?: "auto" | "bilibili_xml" | "dandanplay_json" | "dplayer_json" | null;
    url?: string | null;
    headers?: Record<string, string>;
    comments?: Array<{ timeSec: number; mode?: 0 | 1 | 2; color?: number; text: string }>;
  }>;
}`}
        />
      </section>

      <section id="proxy-result" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "4. SdkProxyResponse（自定义中继代理）" : "4. SdkProxyResponse"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "当站点 M3U8 将 TS 切片伪装成 .png/.jpg 头部（如 0x89 PNG 文件头后拼接 0x47 MPEG-TS 包）或需要动态签名取流时，可让 play() 返回 livedeck-proxy://m3u8?id=...，并在 proxy() 中返回以下任意一种响应："
            : "Return livedeck-proxy:// URLs from play() when segments need dynamic signing or PNG-header stripping via stripImageHeader: true."}
        </p>
        <CodeBlock
          language="ts"
          filename="proxy-response.d.ts"
          code={`interface SdkProxyResponse {
  status?: number;                 // 默认 200
  contentType?: string;            // 如 "application/vnd.apple.mpegurl" 或 "video/mp2t"
  headers?: Record<string, string>;
  // 以下 4 种正文形式四选一：
  body?: string;                   // 文本正文（如改写后的 M3U8）
  bodyBase64?: string;             // Base64 编码的二进制数据
  bodyBytes?: number[];            // 字节数组
  upstreamUrl?: string;            // 交由 Rust 宿主高性能直接转发上游 URL（支持注入 headers）
  stripImageHeader?: boolean;      // 设为 true 时自动探测并剥离伪装 PNG/图片头，还原 0x47 MPEG-TS 流！
}`}
        />
      </section>

      <section id="error-codes" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "5. VodErrorCode 全部错误码与排查" : "5. Complete VodErrorCode Reference"}
        </h2>
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="px-3.5 py-2.5 font-medium">Code</th>
                <th className="px-3.5 py-2.5 font-medium">Retryable</th>
                <th className="px-3.5 py-2.5 font-medium">{lang === "zh" ? "触发原因与处理建议" : "Cause & Resolution"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {[
                ["INVALID_MANIFEST", "No", "清单 JSON 结构缺失或校验失败，检查 schema 与必填字段", "Schema validation error; check manifest fields"],
                ["UNSUPPORTED_DRIVER", "No", "条目驱动或所需版本不受当前客户端支持", "Unsupported driver or outdated app version"],
                ["NETWORK_ERROR", "Yes", "DNS 解析、TCP 握手、TLS 证书错误或脚本下载校验失败（含 mirrors）", "Network/TLS failure or mirror download mismatch"],
                ["TIMEOUT", "Yes", "HTTP 请求超时（单源并发搜索预算上限 5 秒）", "Upstream HTTP timed out"],
                ["CANCELLED", "No", "用户切换分类/返回页面/重新搜索主动取消旧请求", "Aborted via CancelToken"],
                ["RATE_LIMITED", "Yes", "触发服务端 429 或本地 rateLimit 限频", "Upstream rate limited or local rateLimit triggered"],
                ["AUTH_REQUIRED", "No", "接口需要登录凭据 / Cookie 才能继续", "Platform auth/cookie required"],
                ["BLOCKED_BY_SECURITY", "No", "触发 SSRF 拦截（私网 IP/回环重定向）或包含未知权限", "SSRF blocked private host or unknown permission"],
                ["PARSE_ERROR", "No", "上游返回的 JSON/XML/URL 无法解析", "Malformed JSON/XML or invalid play URL"],
                ["NOT_FOUND", "No", "影片/条目不存在，或该条目含 meta.nsfw 且当前本机未开启 NSFW", "Item not found or gated behind disabled NSFW setting"],
                ["SCRIPT_ERROR", "No", "QuickJS 抛出异常、require 越界或返回结构不匹配", "QuickJS runtime exception or invalid return shape"],
                ["SCRIPT_TIMEOUT", "Yes", "脚本单次执行超过沙盒时限（VOD 8s / Live 30s）", "Script exceeded sandbox timeout (8s VOD / 30s Live)"],
              ].map(([code, retry, zh, en]) => (
                <tr key={code}>
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-mono font-medium text-[var(--accent)]">{code}</td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-[var(--ink-muted)]">{retry}</td>
                  <td className="px-3.5 py-2.5 text-[var(--ink-secondary)]">{lang === "zh" ? zh : en}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </DocsShell>
  );
}
