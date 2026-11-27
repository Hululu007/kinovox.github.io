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
        titleZh: "文档总览",
        titleEn: "Documentation Hub",
        descZh: "LiveDeck 架构、正交扩展模型与文档导航",
        descEn: "Architecture, orthogonal extension model & doc map",
      },
      {
        href: "/docs/guide/",
        titleZh: "用户使用指南",
        titleEn: "User Guide",
        descZh: "导入源、点播弹幕、投屏、WebDAV 同步与 NSFW 开关",
        descEn: "Importing sources, danmaku, casting, WebDAV & NSFW toggle",
      },
    ],
  },
  {
    labelZh: "源生态与开发",
    labelEn: "Source Development",
    items: [
      {
        href: "/docs/sources/",
        titleZh: "源协议与生态介绍",
        titleEn: "Sources & Protocol Spec",
        descZh: "Manifest v1、AngelLive、IPTV 与弹幕源全解析",
        descEn: "Manifest v1, AngelLive plugins, IPTV & danmaku specs",
        badge: "v1",
      },
      {
        href: "/docs/create-source/",
        titleZh: "制作自己的源",
        titleEn: "Build Your Own Source",
        descZh: "交互式 Manifest 生成器、JS 模板与签名托管教程",
        descEn: "Interactive Manifest builder, JS templates & hosting",
        badge: "Builder",
      },
      {
        href: "/docs/migration/",
        titleZh: "其他源迁移教程",
        titleEn: "Migration Guides",
        descZh: "Python / TVBox / drpy / CMS / AngelLive 迁移对比",
        descEn: "Migrate from Python, TVBox drpy, MacCMS & AngelLive",
      },
    ],
  },
  {
    labelZh: "沙盒脚本 API",
    labelEn: "Sandbox SDK",
    items: [
      {
        href: "/docs/js-sdk/",
        titleZh: "QuickJS SDK 与函数参考",
        titleEn: "QuickJS SDK Reference",
        descZh: "Host.http / html / xml / crypto / codec / text / ws 完整手册",
        descEn: "Full Host.* API, globals, limits & livedeck-sdk.d.ts",
        badge: "SDK",
      },
    ],
  },
];

export const FLAT_DOC_PAGES: DocNavItem[] = DOCS_NAV_GROUPS.flatMap((g) => g.items);

export const SEARCH_ENTRIES: SearchEntry[] = [
  {
    titleZh: "文档总览与架构",
    titleEn: "Documentation Overview & Architecture",
    sectionZh: "文档首页",
    sectionEn: "Docs Hub",
    href: "/docs/",
    keywords: "architecture nsh livedeck.manifest/v1 driver capabilities orthogonal must-ignore",
  },
  {
    titleZh: "livedeck.manifest/v1 清单协议详解",
    titleEn: "livedeck.manifest/v1 Specification",
    sectionZh: "源协议介绍",
    sectionEn: "Sources",
    href: "/docs/sources/#manifest-v1",
    keywords: "manifest schema items driver cms t4 script_js http_api capabilities vod live danmaku",
  },
  {
    titleZh: "NSFW 过滤与连点 5 次版本号开关",
    titleEn: "NSFW Filtering & 5-Tap Version Toggle",
    sectionZh: "源协议介绍 / 用户指南",
    sectionEn: "Sources / User Guide",
    href: "/docs/guide/#nsfw",
    keywords: "nsfw 18+ allowNsfw device.json meta.nsfw 5 taps version pill",
  },
  {
    titleZh: "AngelLive 直播插件源 (plugin_repo)",
    titleEn: "AngelLive Live Plugin Repositories",
    sectionZh: "源协议介绍",
    sectionEn: "Sources",
    href: "/docs/sources/#angellive",
    keywords: "angellive plugin_repo zipURL sha256 live_plugin LiveParsePlugin plugin_js_v1",
  },
  {
    titleZh: "IPTV 直播列表 (M3U / TXT)",
    titleEn: "IPTV Playlists (M3U / TXT)",
    sectionZh: "源协议介绍",
    sectionEn: "Sources",
    href: "/docs/sources/#iptv",
    keywords: "iptv m3u m3u8 txt genre playlist extinf extvlcopt kodiprop gb18030",
  },
  {
    titleZh: "点播时间轴弹幕源与匹配优先级",
    titleEn: "VOD Timed Danmaku & Matching Order",
    sectionZh: "源协议介绍",
    sectionEn: "Sources",
    href: "/docs/sources/#danmaku",
    keywords: "danmakuTracks dandanplay danmu_api bilibili_xml dplayer_json danmakuIds",
  },
  {
    titleZh: "交互式 Manifest 清单生成器",
    titleEn: "Interactive Manifest v1 Generator",
    sectionZh: "制作自己的源",
    sectionEn: "Create Source",
    href: "/docs/create-source/#generator",
    keywords: "generator builder json manifest cms t4 script_js http_api adRules",
  },
  {
    titleZh: "编写单文件与多模块 ZIP `script_js` 点播源",
    titleEn: "Single-File & Multi-Module ZIP script_js Guide",
    sectionZh: "制作自己的源",
    sectionEn: "Create Source",
    href: "/docs/create-source/#script-js",
    keywords: "LiveDeckVod home category search detail play proxy require zip single js",
  },
  {
    titleZh: "Python / TVBox / drpy 迁移到 LiveDeck script_js",
    titleEn: "Migrate Python / TVBox / drpy Spiders",
    sectionZh: "迁移教程",
    sectionEn: "Migration",
    href: "/docs/migration/#python-drpy",
    keywords: "python tvbox drpy homeContent categoryContent searchContent detailContent playerContent localProxy",
  },
  {
    titleZh: "MacCMS V10 / 苹果 CMS & T4 接口迁移",
    titleEn: "MacCMS V10 & T4 Migration",
    sectionZh: "迁移教程",
    sectionEn: "Migration",
    href: "/docs/migration/#cms-t4",
    keywords: "maccms cms t4 xml json adRules stripDiscontinuity stripOffHostSegments",
  },
  {
    titleZh: "Host.http — HTTP 网络请求与并发批量",
    titleEn: "Host.http — HTTP Client & Batch Requests",
    sectionZh: "JS SDK 参考",
    sectionEn: "JS SDK",
    href: "/docs/js-sdk/#http",
    keywords: "Host.http request get post head batch headers cookies ssrf timeout",
  },
  {
    titleZh: "Host.html / Host.xml — CSS 选择器、XPath 与 pdfa/pdfh/pd",
    titleEn: "Host.html / Host.xml — Selectors, XPath & Rules",
    sectionZh: "JS SDK 参考",
    sectionEn: "JS SDK",
    href: "/docs/js-sdk/#html-xml",
    keywords: "Host.html Host.xml select selectAll selectTexts xpath pdfa pdfh pd toJson",
  },
  {
    titleZh: "Host.crypto — AES / DES / RSA / RC4 / Hash / Base64",
    titleEn: "Host.crypto — AES / DES / RSA / RC4 / Hash / Base64",
    sectionZh: "JS SDK 参考",
    sectionEn: "JS SDK",
    href: "/docs/js-sdk/#crypto",
    keywords: "Host.crypto md5 sha1 sha256 sha512 hmac aesEncrypt aesDecrypt des tripleDes rsaEncrypt rsaPublicDecrypt rc4 base64 hex",
  },
  {
    titleZh: "Host.codec & Host.text — Gzip/Zlib、GBK 转码与 $$$ 剧集解析",
    titleEn: "Host.codec & Host.text — Compression, Encodings & Parsers",
    sectionZh: "JS SDK 参考",
    sectionEn: "JS SDK",
    href: "/docs/js-sdk/#codec-text",
    keywords: "Host.codec Host.text gzip zlib deflate decodeText gbk s2t t2s extractJson between resolveUrl parseDelimitedSources",
  },
  {
    titleZh: "Host.cache / storage / session / ws / runtime",
    titleEn: "Host.cache / storage / session / ws / runtime",
    sectionZh: "JS SDK 参考",
    sectionEn: "JS SDK",
    href: "/docs/js-sdk/#state-ws",
    keywords: "Host.cache Host.storage Host.session Host.ws Host.time Host.runtime Host.makeError Host.raise",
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
