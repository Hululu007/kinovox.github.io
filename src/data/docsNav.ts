export type DocLanguage = "zh" | "en";

export interface DocNavItem {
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
    labelZh: "入门与使用",
    labelEn: "Getting Started",
    items: [
      {
        href: "/docs/",
        titleZh: "文档总览与架构",
        titleEn: "Documentation Hub",
        descZh: "LiveDeck 分层架构、正交扩展模型与阅读路线",
        descEn: "Layered architecture, orthogonal model & doc map",
      },
      {
        href: "/docs/guide/",
        titleZh: "用户使用指南",
        titleEn: "User Guide",
        descZh: "导入源、点播操控、弹幕微调、DLNA 代理投屏与 WebDAV 同步",
        descEn: "Importing sources, playback gestures, casting, WebDAV & NSFW",
      },
    ],
  },
  {
    labelZh: "源生态与协议规范",
    labelEn: "Protocols & Specs",
    items: [
      {
        href: "/docs/sources/",
        titleZh: "源生态总览",
        titleEn: "Sources Overview",
        descZh: "Manifest v1、AngelLive、IPTV M3U/TXT 与弹幕源对比",
        descEn: "Compare Manifest v1, AngelLive, IPTV & danmaku providers",
      },
      {
        href: "/docs/manifest/",
        titleZh: "Manifest v1 完整规范",
        titleEn: "Manifest v1 Schema",
        descZh: "顶层与条目全字段、网络合并、resolvers、adRules 与权限校验",
        descEn: "Full schema reference, network merge, resolvers, adRules & security",
        badge: "v1",
      },
      {
        href: "/docs/danmaku/",
        titleZh: "双轨弹幕协议指南",
        titleEn: "Danmaku Protocols",
        descZh: "点播时间轴弹幕（B站XML/弹弹Play/danmu_api）与直播 plugin_js_v1",
        descEn: "VOD timed danmaku formats & live plugin_js_v1 state machine",
      },
    ],
  },
  {
    labelZh: "源开发与迁移实战",
    labelEn: "Authoring & Migration",
    items: [
      {
        href: "/docs/create-source/",
        titleZh: "制作影视点播源",
        titleEn: "Build VOD Sources",
        descZh: "交互式生成器、CMS/T4、单文件 JS、多模块 ZIP 与代理中继",
        descEn: "Interactive builder, CMS/T4, single JS, multi-module ZIP & proxy",
        badge: "Builder",
      },
      {
        href: "/docs/live-plugins/",
        titleZh: "制作直播扩展插件",
        titleEn: "Build Live Plugins",
        descZh: "AngelLive 兼容 LiveParsePlugin、登录事务 Cookie 与插件仓库分发",
        descEn: "AngelLive-compatible LiveParsePlugin, cookie auth & plugins.json",
      },
      {
        href: "/docs/migration/",
        titleZh: "其他源迁移实战",
        titleEn: "Migration Playbooks",
        descZh: "Python Spider / drpy / 苹果 CMS / T4 / AngelLive / danmu_api 迁移",
        descEn: "Migrate Python spiders, drpy, MacCMS, T4, AngelLive & danmu_api",
      },
    ],
  },
  {
    labelZh: "QuickJS SDK 参考",
    labelEn: "Sandbox SDK",
    items: [
      {
        href: "/docs/js-sdk/",
        titleZh: "Host.* 库与函数详册",
        titleEn: "Host.* SDK Reference",
        descZh: "QuickJS 全局对象、http/html/xml/crypto/codec/text/ws 参数详表",
        descEn: "Full Host.* signatures, parameter tables, limits & examples",
        badge: "SDK",
      },
      {
        href: "/docs/types/",
        titleZh: "数据结构与错误码",
        titleEn: "Types & Error Codes",
        descZh: "LiveDeckVod 返回结构、DASH/字幕/跳过片头与 12 种 VodErrorCode",
        descEn: "LiveDeckVod interfaces, SdkMediaPlayResult & VodErrorCode",
      },
    ],
  },
];

export const FLAT_DOC_PAGES: DocNavItem[] = DOCS_NAV_GROUPS.flatMap((g) => g.items);

export const SEARCH_ENTRIES: SearchEntry[] = [
  {
    titleZh: "文档总览与架构",
    titleEn: "Documentation Hub & Architecture",
    sectionZh: "文档首页",
    sectionEn: "Docs Hub",
    href: "/docs/",
    keywords: "architecture nsh livedeck.manifest/v1 driver capabilities orthogonal must-ignore",
  },
  {
    titleZh: "用户使用指南与常见问题",
    titleEn: "User Guide & FAQ",
    sectionZh: "使用手册",
    sectionEn: "User Guide",
    href: "/docs/guide/",
    keywords: "import playback double tap seek skip intro dlna airplay webdav tombstones nsfw",
  },
  {
    titleZh: "NSFW 内容过滤与连点 5 次版本号开关",
    titleEn: "NSFW Filtering & 5-Tap Version Toggle",
    sectionZh: "使用手册",
    sectionEn: "User Guide",
    href: "/docs/guide/#nsfw",
    keywords: "nsfw 18+ allowNsfw device.json meta.nsfw 5 taps version pill",
  },
  {
    titleZh: "源生态总览（Manifest / AngelLive / IPTV / 弹幕）",
    titleEn: "Sources Overview",
    sectionZh: "源生态",
    sectionEn: "Sources",
    href: "/docs/sources/",
    keywords: "manifest plugin_repo iptv m3u txt genre extinf extvlcopt kodiprop",
  },
  {
    titleZh: "livedeck.manifest/v1 完整字段规范",
    titleEn: "Manifest v1 Complete Schema",
    sectionZh: "Manifest 规范",
    sectionEn: "Manifest v1",
    href: "/docs/manifest/",
    keywords: "schema rawmanifest network merge mirrors includes resolvers adRules configSchema auth rateLimit cachePolicy playerHints",
  },
  {
    titleZh: "Manifest 权限与安全性（SSRF / TLS / BlockBySecurity）",
    titleEn: "Manifest Permissions & Security",
    sectionZh: "Manifest 规范",
    sectionEn: "Manifest v1",
    href: "/docs/manifest/#security",
    keywords: "requiredPermissions network:public network:lan storage auth:session local_proxy blockedBySecurity insecureTls",
  },
  {
    titleZh: "HLS 广告过滤 (adRules) 与自定义解析 (resolvers)",
    titleEn: "HLS adRules & resolvers",
    sectionZh: "Manifest 规范",
    sectionEn: "Manifest v1",
    href: "/docs/manifest/#resolvers-ads",
    keywords: "adRules stripDiscontinuity stripOffHostSegments segmentUrlRegex resolvers json parse",
  },
  {
    titleZh: "点播时间轴弹幕（danmakuTracks / DandanPlay / danmu_api）",
    titleEn: "VOD Timed Danmaku & Formats",
    sectionZh: "弹幕协议",
    sectionEn: "Danmaku",
    href: "/docs/danmaku/#vod-danmaku",
    keywords: "danmakuTracks bilibili_xml dandanplay_json dplayer_json danmu_api danmakuIds searchDanmaku getDanmaku",
  },
  {
    titleZh: "直播实时弹幕状态机 (plugin_js_v1)",
    titleEn: "Live Real-Time Danmaku State Machine",
    sectionZh: "弹幕协议",
    sectionEn: "Danmaku",
    href: "/docs/danmaku/#live-danmaku",
    keywords: "plugin_js_v1 createDanmakuSession onDanmakuOpen onDanmakuFrame onDanmakuTick destroyDanmakuSession heartbeat",
  },
  {
    titleZh: "交互式 Manifest 清单生成器与点播开发实战",
    titleEn: "Build VOD Sources & Interactive Builder",
    sectionZh: "制作点播源",
    sectionEn: "Build VOD Sources",
    href: "/docs/create-source/",
    keywords: "generator cms t4 script_js zip require livedeck-proxy stripImageHeader dash audioTracks subtitles skip",
  },
  {
    titleZh: "AngelLive 兼容直播插件开发与发布指南",
    titleEn: "Build AngelLive-Compatible Live Plugins",
    sectionZh: "制作直播插件",
    sectionEn: "Build Live Plugins",
    href: "/docs/live-plugins/",
    keywords: "LiveParsePlugin getHomeFeed getCategories getRooms getRoomDetail getPlayback getLiveState resolveShare plugin_repo",
  },
  {
    titleZh: "Python / TVBox / drpy 迁移到 script_js",
    titleEn: "Migrate Python / TVBox / drpy",
    sectionZh: "迁移实战",
    sectionEn: "Migration",
    href: "/docs/migration/",
    keywords: "python tvbox drpy fongmi homeContent categoryContent searchContent detailContent playerContent localProxy",
  },
  {
    titleZh: "Host.http 请求参数、认证信封与并发批量",
    titleEn: "Host.http Options & Batch Requests",
    sectionZh: "JS SDK 参考",
    sectionEn: "JS SDK",
    href: "/docs/js-sdk/#http",
    keywords: "Host.http request get post head batch headers params json form cookieJar authMode responseType",
  },
  {
    titleZh: "Host.html / Host.xml — CSS、XPath 与 pdfa/pdfh/pd 规则",
    titleEn: "Host.html / Host.xml Selectors & Rules",
    sectionZh: "JS SDK 参考",
    sectionEn: "JS SDK",
    href: "/docs/js-sdk/#html-xml",
    keywords: "Host.html Host.xml select selectAll selectTexts xpath pdfa pdfh pd toJson DomNodeSnapshot",
  },
  {
    titleZh: "Host.crypto — AES / DES / 3DES / RSA / RC4 / HMAC / Base64",
    titleEn: "Host.crypto Algorithms & Options",
    sectionZh: "JS SDK 参考",
    sectionEn: "JS SDK",
    href: "/docs/js-sdk/#crypto",
    keywords: "Host.crypto md5 sha1 sha256 sha512 hmac aesEncrypt aesDecrypt des tripleDes rsaEncrypt rsaPublicDecrypt rc4 base64 hex",
  },
  {
    titleZh: "Host.codec & Host.text — 压缩、GBK 转码、extractJson 与 $$$ 解析",
    titleEn: "Host.codec & Host.text",
    sectionZh: "JS SDK 参考",
    sectionEn: "JS SDK",
    href: "/docs/js-sdk/#codec-text",
    keywords: "Host.codec Host.text gzip zlib deflate decodeText gbk gb18030 s2t t2s extractJson between resolveUrl parseDelimitedSources",
  },
  {
    titleZh: "LiveDeckVod 返回类型、DASH/字幕/跳过与 VodErrorCode",
    titleEn: "Plugin Return Types & Error Codes",
    sectionZh: "类型与错误码",
    sectionEn: "Types & Errors",
    href: "/docs/types/",
    keywords: "SdkVodItem SdkVodDetail SdkMediaPlayResult SdkProxyResponse VodErrorCode NETWORK_ERROR SCRIPT_TIMEOUT BLOCKED_BY_SECURITY",
  },
  {
    titleZh: "下载 LiveDeck（Windows / macOS / Linux / Android）",
    titleEn: "Download LiveDeck",
    sectionZh: "下载中心",
    sectionEn: "Download",
    href: "/download/",
    keywords: "download windows macos linux android apk dmg zip setup libmpv",
  },
];
