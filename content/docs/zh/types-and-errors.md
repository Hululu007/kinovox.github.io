---
title: 插件数据结构、返回契约与错误码
description: 完整 TypeScript 定义与含义解释：KinovoxVod 接口、SdkVodDetail、SdkMediaPlayResult（多流/DASH/字幕/跳过/弹幕）、SdkProxyResponse 与 VodErrorCode。
---

本手册列出编写 `script_js` 插件时宿主要求的严格数据结构，完整声明文件可随时下载 [`kinovox-sdk.d.ts`](/sdk/kinovox-sdk.d.ts)。

## 1. `globalThis.KinovoxVod` 接口契约

点播与自定义弹幕脚本向 `globalThis.KinovoxVod` 挂载下列方法（全部支持同步返回或返回 `Promise`）：

```ts
interface KinovoxVodPlugin {
  home(payload: { config: Record<string, unknown> }):
    Promise<{ categories: SdkVodCategory[]; featured: SdkVodItem[] }> | ...;

  category(payload: {
    categoryId: string;
    page: number;
    filters: Record<string, string>;
    config: Record<string, unknown>;
  }): Promise<{ items: SdkVodItem[]; page: number; totalPages?: number | null; hasMore: boolean }> | ...;

  search(payload: {
    keyword: string;
    page: number;
    config: Record<string, unknown>;
  }): Promise<{ items: SdkVodItem[]; page: number; totalPages?: number | null; hasMore: boolean }> | ...;

  detail(payload: { vodId: string; config: Record<string, unknown> }):
    Promise<SdkVodDetail> | SdkVodDetail;

  play(payload: {
    vodId: string;
    sourceId: string;
    episodeId: string;
    playData: string;
    config: Record<string, unknown>;
  }): Promise<SdkMediaPlayResult | SdkVodPlayShorthand> | SdkMediaPlayResult | SdkVodPlayShorthand;

  // 可选：当 play() 返回 kinovox-proxy:// 链接时触发
  proxy?(payload: {
    path: string;
    query: string;
    params: Record<string, string>;
    headers: Record<string, string>;
    config: Record<string, unknown>;
  }): Promise<SdkProxyResponse> | SdkProxyResponse;

  // 可选：当条目 capabilities 包含 "danmaku" 时触发
  searchDanmaku?(payload: {
    keyword: string;
    year?: number | null;
    season?: number | null;
    config: Record<string, unknown>;
  }): ...;

  getDanmaku?(payload: {
    episodeId?: string;
    title?: string | null;
    episode?: number | null;
    playUrl?: string | null;
    config: Record<string, unknown>;
  }): ...;
}
```

## 2. 分类、筛选、影视条目与详情

```ts
interface SdkVodCategory {
  id: string;
  name: string;
  filters?: Array<{
    key: string;                  // 选择后回传给 category({ filters })
    name: string;                 // UI 显示筛选栏标题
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
  remark?: string | null;         // 右上角标签，如 "更新至第12集"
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
      episodeNumber?: number | null; // 用于弹幕引擎精准匹配剧集编号
      playData: string;              // 传给 play() 的标识或网址
      durationSec?: number | null;
    }>;
  }>;
}
```

## 3. `SdkMediaPlayResult`（流、DASH、字幕、跳过与弹幕）

```ts
interface SdkMediaPlayResult {
  streams: Array<{
    label: string;                // 如 "4K HEVC" / "1080P"
    quality?: number | null;      // 整数像素高度（u32，如 2160 / 1080；不可传字符串 "1080p"）
    codec?: string | null;
    url?: string | null;          // 单流 URL（MP4 / HLS .m3u8 / FLV / kinovox-proxy://）
    videoUrl?: string | null;     // DASH 分离视频轨（与 audioUrl 配对使用）
    audioUrl?: string | null;     // DASH 分离音频轨
    userAgent?: string | null;
    headers?: Record<string, string>;
    relay?: "auto" | "always" | "off";
    parse?: boolean;
    ttlSec?: number | null;
    expiresAt?: number | null;
    playerHints?: {
      hwdec?: string | null;
      demuxerFormat?: string | null;
      preferCodec?: string[];
      lowLatency?: boolean | null;
      rangeSeek?: boolean | null;
    } | null;
    decryption?: {
      method: "cenc";            // MP4 CENC (AES-128-CTR)
      key: string;               // 32 位十六进制 AES-128 密钥
    } | null;
  }>;
  subtitles?: Array<{
    label: string;
    lang?: string | null;
    format?: string | null;       // "srt" | "ass" | "vtt"
    url?: string | null;
    body?: string | null;         // 支持直接传内联字幕文本
    headers?: Record<string, string>;
  }>;
  audioTracks?: Array<{
    label: string;
    lang?: string | null;
    url: string;
    headers?: Record<string, string>;
  }>;
  skip?: {
    intro?: [number, number] | null;  // 单位秒，支持小数，如 [5.5, 92.25]
    outro?: [number, number] | null;
    segments?: Array<{ start: number; end: number; kind: "intro" | "outro" | "ad" | "recap" | string }>;
  } | null;
  danmakuTracks?: Array<{
    label: string;
    format?: "auto" | "bilibili_xml" | "dandanplay_json" | "dplayer_json" | null;
    url?: string | null;
    headers?: Record<string, string>;
    comments?: Array<{ timeSec: number; mode?: number; color?: number; text: string }>;
  }>;
  renewable?: boolean;
}
```

## 4. `SdkProxyResponse`（本地插件代理响应）

```ts
interface SdkProxyResponse {
  status?: number;                 // 默认 200
  contentType?: string;            // 如 "application/vnd.apple.mpegurl" 或 "video/mp2t"
  headers?: Record<string, string>;
  body?: string;                   // 文本响应正文
  bodyBase64?: string;             // Base64 二进制正文
  bodyBytes?: number[];            // 字节数组正文
  upstreamUrl?: string;            // 由 Rust 原生客户端代拉并附带 headers 透传输出
  stripImageHeader?: boolean;      // true 时自动定位 0x47 并剥离伪装 PNG/图片头部
}
```

## 5. `VodErrorCode` 全部错误码排查表

| 错误码 | 可重试 | 含义与常见排查方向 |
| :--- | :---: | :--- |
| `INVALID_MANIFEST` | 否 | `manifest.json` 缺失必填字段或格式非法，对照 Schema 修复 |
| `UNSUPPORTED_DRIVER` | 否 | 条目声明了不支持的 `driver` 或需要升级 Kinovox 客户端版本 |
| `NETWORK_ERROR` | 是 | DNS 解析、TLS 握手或通过 `mirrors` 拉取脚本全部失败 |
| `TIMEOUT` | 是 | 上游 HTTP 超时（或超过 5 秒并发搜索总预算） |
| `CANCELLED` | 否 | 用户切换页面/源/关键词主动取消旧请求 |
| `RATE_LIMITED` | 是 | 触发服务端 429 或本地 `rateLimit` 节流 |
| `AUTH_REQUIRED` | 否 | 需要用户登录账号或提供 Cookie / 凭据 |
| `BLOCKED_BY_SECURITY` | 否 | 触发 SSRF 私网拦截，或清单包含宿主未支持的未知权限 |
| `PARSE_ERROR` | 否 | 上游返回 JSON/XML 无效或无法提取有效播放链 |
| `NOT_FOUND` | 否 | 影片/条目不存在，或者该条目含 `meta.nsfw: true` 但本机未开启 NSFW |
| `SCRIPT_ERROR` | 否 | QuickJS 脚本抛出未捕获异常、越界 `require` 或返回值字段非法 |
| `SCRIPT_TIMEOUT` | 是 | QuickJS 单次执行超时（普通 VOD 上限 8 秒；`cloud:*` 网盘 VOD 默认 20 秒；Live 上限 30 秒） |
