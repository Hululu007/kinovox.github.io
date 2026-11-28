export type DocLanguage = "zh" | "en";

export interface DocNavItem {
  slug: string;
  href: string;
  titleZh: string;
  titleEn: string;
  descZh: string;
  descEn: string;
  badge?: string;
}

export interface DocNavGroup {
  labelZh: string;
  labelEn: string;
  items: DocNavItem[];
}

export interface SearchEntry {
  titleZh: string;
  titleEn: string;
  sectionZh: string;
  sectionEn: string;
  href: string;
  keywords: string;
}

export const DOCS_NAV_GROUPS: DocNavGroup[] = [
  {
    labelZh: "开始使用",
    labelEn: "Start",
    items: [
      {
        slug: "index",
        href: "/docs/",
        titleZh: "认识 KinoDeck",
        titleEn: "Introduction",
        descZh: "整体分层架构、driver × capabilities 正交模型与文档导览",
        descEn: "Layered architecture, orthogonal model & reading map",
      },
      {
        slug: "quickstart",
        href: "/docs/quickstart/",
        titleZh: "用户与快速上手",
        titleEn: "Quickstart",
        descZh: "导入清单/插件/IPTV、播放手势、DLNA 代理、WebDAV 同步与 NSFW 开关",
        descEn: "Import flows, playback gestures, DLNA proxy, WebDAV sync & NSFW lock",
      },
    ],
  },
  {
    labelZh: "AI 辅助工作流",
    labelEn: "AI Workflow",
    items: [
      {
        slug: "ai-skill",
        href: "/docs/ai-skill/",
        titleZh: "官方 AI Skill",
        titleEn: "Official AI Skill",
        descZh: "安装 kinodeck-source-dev Skill，让 AI 自动编写与迁移源脚本",
        descEn: "Install kinodeck-source-dev skill to author & migrate sources with AI",
        badge: "Skill",
      },
    ],
  },
  {
    labelZh: "协议与扩展规范",
    labelEn: "Protocols",
    items: [
      {
        slug: "manifest-v1",
        href: "/docs/manifest-v1/",
        titleZh: "Manifest v1 规范",
        titleEn: "Manifest v1 Spec",
        descZh: "顶层与条目全字段、网络继承、resolvers、adRules 与权限门禁",
        descEn: "Complete schema, network merge, resolvers, adRules & security",
        badge: "v1",
      },
      {
        slug: "danmaku",
        href: "/docs/danmaku/",
        titleZh: "双轨弹幕系统",
        titleEn: "Danmaku System",
        descZh: "点播时间轴弹幕（XML/弹弹Play/danmu_api）与直播 plugin_js_v1",
        descEn: "VOD timed danmaku formats & live plugin_js_v1 WebSocket state machine",
      },
      {
        slug: "iptv-and-live",
        href: "/docs/iptv-and-live/",
        titleZh: "直播插件与 IPTV",
        titleEn: "Live Plugins & IPTV",
        descZh: "AngelLive LiveParsePlugin、Cookie 鉴权与 M3U / #genre# TXT 列表",
        descEn: "AngelLive LiveParsePlugin, cookie transactions & M3U/TXT playlists",
      },
    ],
  },
  {
    labelZh: "源开发与迁移",
    labelEn: "Guides",
    items: [
      {
        slug: "vod-scripting",
        href: "/docs/vod-scripting/",
        titleZh: "点播源开发实战",
        titleEn: "VOD Authoring Cookbook",
        descZh: "CMS/T4、HTML+筛选、AES 签名、DASH+字幕、多模块 ZIP 与代理",
        descEn: "Complete recipes from CMS/T4 to DASH, multi-module ZIP & proxy",
      },
      {
        slug: "cloud-drive",
        href: "/docs/cloud-drive/",
        titleZh: "网盘源开发指南",
        titleEn: "Cloud-Drive Sources",
        descZh: "夸克/UC 个人目录、多网盘分享解析站、字幕关联与并发分片加速",
        descEn: "Quark/UC personal drives, share-link VOD sites & custom Host.cloud providers",
        badge: "Cloud",
      },
      {
        slug: "migration",
        href: "/docs/migration/",
        titleZh: "从其他生态迁移",
        titleEn: "Migration Playbooks",
        descZh: "Python Spider / drpy / 苹果 CMS / T4 / AngelLive / danmu_api 迁移",
        descEn: "Port Python spiders, drpy rules, MacCMS, T4 & AngelLive plugins",
      },
    ],
  },
  {
    labelZh: "SDK API 参考",
    labelEn: "Reference",
    items: [
      {
        slug: "js-sdk",
        href: "/docs/js-sdk/",
        titleZh: "QuickJS Host.* 手册",
        titleEn: "QuickJS Host.* SDK",
        descZh: "沙盒配额与全局对象、http / html / xml / crypto / codec / text / ws",
        descEn: "Sandbox limits, globals, HTTP client, CSS/XPath/pdfh & crypto",
        badge: "SDK",
      },
      {
        slug: "types-and-errors",
        href: "/docs/types-and-errors/",
        titleZh: "返回类型与错误码",
        titleEn: "Types & Error Codes",
        descZh: "KinoDeckVod 接口、SdkMediaPlayResult、SdkProxyResponse 与 VodErrorCode",
        descEn: "TypeScript contracts and all 12 VodErrorCode explanations",
      },
    ],
  },
];

export const FLAT_DOC_PAGES: DocNavItem[] = DOCS_NAV_GROUPS.flatMap((g) => g.items);

export function findNavGroupForSlug(slug: string): DocNavGroup | undefined {
  return DOCS_NAV_GROUPS.find((g) => g.items.some((i) => i.slug === slug));
}

export const SEARCH_ENTRIES: SearchEntry[] = [
  {
    titleZh: "认识 KinoDeck 与正交架构",
    titleEn: "Introduction & Orthogonal Architecture",
    sectionZh: "开始使用",
    sectionEn: "Start",
    href: "/docs/",
    keywords: "architecture nsh kinodeck.manifest/v1 driver capabilities orthogonal must-ignore",
  },
  {
    titleZh: "快速上手、投屏、WebDAV 与连点 5 次版本号 NSFW 开关",
    titleEn: "Quickstart, Casting, WebDAV & 5-Tap NSFW Toggle",
    sectionZh: "开始使用",
    sectionEn: "Start",
    href: "/docs/quickstart/",
    keywords: "import double tap seek dlna airplay webdav tombstones nsfw 18+ allowNsfw",
  },
  {
    titleZh: "官方 AI Skill 安装与实战教程 (kinodeck-source-dev)",
    titleEn: "Official AI Skill Installation & Prompts",
    sectionZh: "AI 辅助工作流",
    sectionEn: "AI Workflow",
    href: "/docs/ai-skill/",
    keywords: "skill skills npx skills add claude code codex antigravity cursor kinodeck-source-dev",
  },
  {
    titleZh: "kinodeck.manifest/v1 完整协议规范",
    titleEn: "Manifest v1 Complete Specification",
    sectionZh: "协议与扩展规范",
    sectionEn: "Protocols",
    href: "/docs/manifest-v1/",
    keywords: "schema network merge mirrors includes resolvers adRules configSchema auth rateLimit playerHints relay",
  },
  {
    titleZh: "双轨弹幕系统：点播时间轴与直播 plugin_js_v1",
    titleEn: "Danmaku System: VOD Timed & Live plugin_js_v1",
    sectionZh: "协议与扩展规范",
    sectionEn: "Protocols",
    href: "/docs/danmaku/",
    keywords: "danmakuTracks bilibili_xml dandanplay_json dplayer_json danmu_api plugin_js_v1 websocket",
  },
  {
    titleZh: "AngelLive 直播插件与 IPTV M3U/TXT 列表",
    titleEn: "Live Plugins & IPTV Playlists",
    sectionZh: "协议与扩展规范",
    sectionEn: "Protocols",
    href: "/docs/iptv-and-live/",
    keywords: "angellive LiveParsePlugin plugin_repo zipURL sha256 iptv m3u m3u8 txt genre gb18030",
  },
  {
    titleZh: "点播源开发实战：9 大范式、DASH、ZIP 与代理",
    titleEn: "VOD Source Authoring Cookbook",
    sectionZh: "源开发与迁移",
    sectionEn: "Guides",
    href: "/docs/vod-scripting/",
    keywords: "cms t4 script_js zip require kinodeck-proxy stripImageHeader dash subtitles skip",
  },
  {
    titleZh: "网盘源开发指南（夸克/UC 个人目录与网盘影视站）",
    titleEn: "Cloud-Drive Sources (Quark/UC Drive & Pan VOD)",
    sectionZh: "源开发与迁移",
    sectionEn: "Guides",
    href: "/docs/cloud-drive/",
    keywords: "Host.cloud quark uc 115 aliyun tianyi baidu 123 pikpak cloud:quark resolveShareSources playShare searchFiles registerProvider",
  },
  {
    titleZh: "从 Python / TVBox / drpy / MacCMS / AngelLive 迁移",
    titleEn: "Migration Playbooks",
    sectionZh: "源开发与迁移",
    sectionEn: "Guides",
    href: "/docs/migration/",
    keywords: "python spider tvbox drpy fongmi homeContent categoryContent detailContent pdfa pdfh pd",
  },
  {
    titleZh: "QuickJS 沙盒与 Host.* 函数参考手册",
    titleEn: "QuickJS Sandbox & Host.* SDK",
    sectionZh: "SDK API 参考",
    sectionEn: "Reference",
    href: "/docs/js-sdk/",
    keywords: "Host.http Host.html Host.xml Host.crypto Host.codec Host.text Host.cache Host.storage Host.session Host.ws",
  },
  {
    titleZh: "KinoDeckVod 返回结构、SdkMediaPlayResult 与 VodErrorCode",
    titleEn: "Return Types & VodErrorCode Reference",
    sectionZh: "SDK API 参考",
    sectionEn: "Reference",
    href: "/docs/types-and-errors/",
    keywords: "SdkVodItem SdkVodDetail SdkMediaPlayResult SdkProxyResponse VodErrorCode",
  },
  {
    titleZh: "下载 KinoDeck（Windows / macOS / Linux / Android）",
    titleEn: "Download KinoDeck",
    sectionZh: "下载",
    sectionEn: "Download",
    href: "/download/",
    keywords: "download windows macos linux android apk dmg zip setup libmpv",
  },
];
