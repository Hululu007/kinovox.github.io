"use client";

import React from "react";
import { Callout } from "@/components/Callout";
import { CodeBlock } from "@/components/CodeBlock";
import { DocsShell, type TocHeading } from "@/components/DocsShell";
import { usePrefs } from "@/components/Providers";

const TOC: TocHeading[] = [
  { id: "top-level", titleZh: "1. 顶层结构与元数据", titleEn: "1. Top-Level Fields" },
  { id: "includes-mirrors", titleZh: "2. mirrors 与 includes 机制", titleEn: "2. mirrors & includes" },
  { id: "item-spec", titleZh: "3. items 条目全字段详解", titleEn: "3. Item Schema" },
  { id: "network-merge", titleZh: "4. 网络配置继承与合并", titleEn: "4. Network Inheritance" },
  { id: "config-schema", titleZh: "5. 用户可配置表单 configSchema", titleEn: "5. configSchema Forms" },
  { id: "resolvers-ads", titleZh: "6. resolvers 与 adRules 净化", titleEn: "6. resolvers & adRules" },
  { id: "security", titleZh: "7. 权限门禁与兼容状态", titleEn: "7. Security & Status" },
];

export default function ManifestSpecPage() {
  const { lang } = usePrefs();

  return (
    <DocsShell toc={TOC}>
      <section className="space-y-3">
        <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
          {lang === "zh" ? "协议标准规范" : "Protocol Reference"}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          livedeck.manifest/v1{" "}
          {lang === "zh" ? "完整字段规范" : "Complete Schema Reference"}
        </h1>
        <p>
          {lang === "zh"
            ? "livedeck.manifest/v1 是 LiveDeck 核心的统一扩展与源清单协议，设计参考 OCI / Web Extension 声明模型：将执行驱动（driver）与业务能力（capabilities）完全正交解耦，并在协议层严格约束体积上限、嵌套深度、TLS/SSRF 边界与向前兼容性。"
            : "livedeck.manifest/v1 decouples execution driver from capabilities with strict bounds, network inheritance, and Must-Ignore forward compatibility."}
        </p>
      </section>

      {/* 1. Top-Level */}
      <section id="top-level" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "1. 顶层结构（RawManifest）" : "1. Top-Level Schema (RawManifest)"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "清单文件必须为 UTF-8（允许 BOM，解析器自动剥离）JSON 对象，大小上限为 2 MB（超过返回 MANIFEST_TOO_LARGE）。可在编辑器配置 $schema 指向 /schemas/livedeck.manifest.v1.schema.json 获得智能提示。"
            : "Manifest payloads must be UTF-8 JSON objects (max 2 MB). Point your IDE $schema to /schemas/livedeck.manifest.v1.schema.json for validation."}
        </p>

        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="px-3.5 py-2.5 font-medium">Field</th>
                <th className="px-3.5 py-2.5 font-medium">Type</th>
                <th className="px-3.5 py-2.5 font-medium">Required</th>
                <th className="px-3.5 py-2.5 font-medium">{lang === "zh" ? "说明" : "Description"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {[
                ["schema", "string", "Yes", '固定为 "livedeck.manifest/v1"', 'Must equal "livedeck.manifest/v1"'],
                ["id", "string", "Recommended", "清单唯一标识（仅允许字母/数字/._-，1-128 字符）；缺省时由规范化来源 URL SHA-256 派生（derivedId: true）", "Unique ID [a-zA-Z0-9._-]; auto-derived from origin URL if omitted"],
                ["name", "string", "Yes", "显示在订阅管理与点播源分组中的清单名称", "Display name shown in UI"],
                ["author / homepage", "string", "No", "清单作者与主页链接（用于展示）", "Author name & homepage URL"],
                ["updatedAt / ttlSec", "string / u64", "No", "ISO-8601 更新时间戳与建议刷新缓存 TTL（秒）", "ISO-8601 timestamp & cache TTL hint"],
                ["minAppVersion", "string", "No", "要求最低 LiveDeck 版本（SemVer）；若当前客户端低于此值，整份清单拒载并报 UpgradeRequired", "Minimum SemVer; rejects whole manifest if client is older"],
                ["requiredPermissions", "ManifestPermission[]", "No", "清单级权限声明，包含未知权限时阻断加载（不可静默忽略）", "Manifest-wide permissions; unknown values block load"],
                ["mirrors", "string[]", "No", "全局镜像地址 / 前缀池（与条目 source.urls 共同参与故障转移下载）", "Global CDN mirror URLs/prefixes"],
                ["includes", "string[]", "No", "引用的子清单 URL 列表，允许模块化拆分并做环路检测", "Modular sub-manifest URLs with cycle & cap guards"],
                ["network", "NetworkConfig", "No", "清单级默认请求头、UA、Cookie、Hosts、超时与重试策略，继承合并至每个条目", "Default HTTP config merged into every item"],
                ["resolvers", "ResolverConfig[]", "No", "声明式线路解析器池，通过 item.vod.resolverIds 引用", "Shared declarative URL resolvers referenced by vod.resolverIds"],
                ["adRules", "AdRuleConfig[]", "No", "M3U8 广告切片净化规则，本地中继自动过滤匹配主机或条目的广告切片", "HLS M3U8 ad-segment stripping rules"],
                ["items", "RawManifestItem[]", "Yes*", "扩展条目数组（当通过 includes 引入条目时顶级可为空数组）", "Array of manifest items"],
              ].map(([f, t, req, zh, en]) => (
                <tr key={f}>
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-mono font-medium text-[var(--accent)]">{f}</td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-[var(--ink)]">{t}</td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-[var(--ink-muted)]">{req}</td>
                  <td className="px-3.5 py-2.5 text-[var(--ink-secondary)]">{lang === "zh" ? zh : en}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. mirrors & includes */}
      <section id="includes-mirrors" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "2. mirrors 容灾与 includes 模块化拆分" : "2. mirrors Failover & includes Composition"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "当国内直连 Raw 地址偶发超时或污染时，建议在顶层配置 mirrors。下载器首先依次尝试 item.source.url 与 item.source.urls，全部失败时使用 mirrors 中的镜像前缀重写路径重试；并且支持将大型清单拆分为多个子清单，LiveDeck 自动检测循环引用、最大递归深度及总条目上限，若某一个子清单部分失败，会在警告列表记录而不影响其它可用条目。"
            : "Add CDN mirrors to recover from raw host timeouts automatically. Split large catalogs using includes with built-in cycle detection and partial-failure warnings."}
        </p>
        <CodeBlock
          language="json"
          filename="modular-manifest.json"
          code={`{
  "schema": "livedeck.manifest/v1",
  "id": "team-catalog",
  "name": "Team Unified Catalog",
  "mirrors": [
    "https://cdn.jsdelivr.net/gh/example/team-sources@main/",
    "https://ghproxy.example.com/https://raw.githubusercontent.com/example/team-sources/main/"
  ],
  "includes": [
    "https://raw.githubusercontent.com/example/team-sources/main/vod.json",
    "https://raw.githubusercontent.com/example/team-sources/main/danmaku.json"
  ],
  "items": []
}`}
        />
      </section>

      {/* 3. Item Schema */}
      <section id="item-spec" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "3. 条目全字段规范（RawManifestItem）" : "3. Item Schema (RawManifestItem)"}
        </h2>

        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="px-3.5 py-2.5 font-medium">Section / Field</th>
                <th className="px-3.5 py-2.5 font-medium">Values / Shape</th>
                <th className="px-3.5 py-2.5 font-medium">{lang === "zh" ? "行为说明" : "Behavior"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {[
                ["id / name", "string", "同清单内 id 不可重复；name 用于源列表和搜索分组标题", "Must be unique within the manifest; name appears in UI"],
                ["driver", "cms | t4 | script_js | http_api | playlist | angellive_zip", "决定宿主调度哪个执行器；未知值会转为 Unknown 并把状态标记为 unsupported", "Determines executor backend; unknown drivers degrade cleanly"],
                ["capabilities", "(\"vod\" | \"live\" | \"danmaku\" | \"subtitle\" | \"discover\")[]", "必须为非空数组；表明该条目提供哪些域能力", "Non-empty capability list"],
                ["source", "{ url, urls?, format?, entry?, version?, sha256?, minAppVersion? }", "format 可选 auto | js | zip；ZIP 包 entry 默认 index.js；若提供 sha256 则强制校验 64 位小写 Hex", "source.sha256 enforces 64-char hex verification"],
                ["meta", "{ icon?, localeNames?, tags?, geoHint?, nsfw?, enabledByDefault? }", "nsfw: true 触发全局隐藏门禁，仅本机连点 5 次版本号启用后可见；tags 用于点播源分类过滤（电影/剧集/短剧/动漫等）", "meta.nsfw hides item until unlocked locally; meta.tags powers modal filters"],
                ["rateLimit", "{ maxConcurrent?, minIntervalMs? }", "对同一源启用并发数限制与请求最小间隔（毫秒），防止误伤站点风控", "Per-item concurrency cap & min delay between requests"],
                ["cachePolicy", "{ homeTtlSec?, detailTtlSec? }", "主页与详情内存缓存有效期 hint", "TTL hints for home & detail caches"],
                ["auth", "{ mode?, methods?, cookieDomains? }", "登录方式声明（如 mode: \"optional\", methods: [\"qr\", \"webview\", \"cookie\"]）", "Declares auth capabilities and cookie domains"],
                ["vod", "{ searchable?, quickSearch?, filterable?, categories?, resolverIds?, danmakuIds?, defaultSkip? }", "danmakuIds 按顺序赋予关联弹幕提供源 +10000 优先级加权；defaultSkip 可设 introSec / outroSec", "vod.danmakuIds prioritizes matching danmaku sources (+10000 boost)"],
                ["danmaku", "{ protocol?, format?, priority?, autoMatch? }", "protocol 支持 dandanplay / danmu_api；format 支持 auto / bilibili_xml / dandanplay_json / dplayer_json", "Used on capabilities: [\"danmaku\"] items"],
                ["playback", "{ userAgent?, headers?, relay?, playerHints? }", "relay 可选 auto（推荐）| always | off；playerHints 含 hwdec / demuxerFormat / preferCodec / lowLatency / rangeSeek", "Playback HTTP headers, relay mode & libmpv hints"],
                ["extensions", "Record<string, any>", "自定义扩展保留命名空间，遵循 Must-Ignore", "Custom extension namespace ignored safely by core"],
              ].map(([f, v, zh, en]) => (
                <tr key={f}>
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-mono font-medium text-[var(--accent)]">{f}</td>
                  <td className="px-3.5 py-2.5 font-mono text-[var(--ink)]">{v}</td>
                  <td className="px-3.5 py-2.5 text-[var(--ink-secondary)]">{lang === "zh" ? zh : en}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Network Inheritance */}
      <section id="network-merge" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "4. NetworkConfig 继承与合并规则" : "4. NetworkConfig Inheritance & Merge"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "顶层 network 对象作为公共默认值会与每个 item.network 深度合并：标量字段（userAgent、method、proxy、doh、timeoutMs、followRedirects、retry）由子级覆盖父级；映射字段（headers、query、cookies、hosts）按键合并并由子级同名键覆写。"
            : "Manifest-level network settings merge into item.network: scalar options override parent values, while maps (headers, query, cookies, hosts) merge by key."}
        </p>
        <Callout variant="warning" title="insecureTls">
          {lang === "zh"
            ? "即使清单里写了 insecureTls: true，也仅视为远端提示（hint）；为了防止中间人攻击，必须在客户端用户明确勾选同意允许不安全 TLS 后才会真正跳过证书校验。"
            : "Remote insecureTls: true is strictly treated as a hint and only takes effect when explicitly approved by the user."}
        </Callout>
      </section>

      {/* 5. configSchema */}
      <section id="config-schema" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "5. 用户可配置项（configSchema）" : "5. User Configurable Forms (configSchema)"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "如果你的源需要用户填自建镜像域名、API Key、画质开关或选择线路，在条目声明 configSchema 后，LiveDeck 会在运行期把 item.config 与用户本地覆写值合并，通过 payload.config 传给 LiveDeckVod。"
            : "Declare user-editable settings via configSchema (text, secret, bool, number, select). Merged values arrive in payload.config."}
        </p>
        <CodeBlock
          language="json"
          filename="config-schema-example.json"
          code={`{
  "configSchema": [
    { "key": "apiMirror", "label": "自定义接口域名", "type": "text", "default": "https://api.example.com", "maxLength": 256, "required": true },
    { "key": "apiKey", "label": "访问密钥", "type": "secret", "default": "", "maxLength": 128 },
    { "key": "prefer4k", "label": "优先 4K 编码", "type": "bool", "default": true },
    { "key": "timeoutSec", "label": "单次超时(秒)", "type": "number", "default": 10 },
    { "key": "cdnLine", "label": "首选线路", "type": "select", "options": ["auto", "ali", "tx"], "default": "auto" }
  ],
  "config": {
    "apiMirror": "https://api.example.com",
    "prefer4k": true,
    "cdnLine": "auto"
  }
}`}
        />
      </section>

      {/* 6. resolvers & adRules */}
      <section id="resolvers-ads" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "6. resolvers URL 解析器与 adRules 去广告" : "6. resolvers & HLS adRules"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "当点播脚本 play() 返回 parse: 1 且携带待解析的网页/VIP URL 时，Rust 宿主会自动按 item.vod.resolverIds 引用顶层 resolvers 模板进行 HTTP 请求解析（支持 {url} 与 {config.<key>} 模板变量注入，并拦截非法的 .. 配置引用）。"
            : "When play() returns parse: 1, Rust invokes resolvers matching vod.resolverIds, expanding {url} and {config.<key>} templates safely."}
        </p>
        <p className="text-sm">
          {lang === "zh"
            ? "同时，当播放类型为 HLS (m3u8) 且启用了本地中继（relay 为 auto 或 always）并命中顶层 adRules 时，中继服务器会自动清理 #EXT-X-DISCONTINUITY 夹杂的第三方广告片段、异主域切片以及匹配 segmentUrlRegex 的恶意切片，彻底无需外部拦截插件。"
            : "When local relay is active, adRules automatically strip #EXT-X-DISCONTINUITY ad breaks, off-host TS segments, and regex-matched ad URLs on the fly."}
        </p>
        <CodeBlock
          language="json"
          filename="resolvers-and-ad-rules.json"
          code={`{
  "resolvers": [
    {
      "id": "json-jx-1",
      "mode": "json",
      "url": "https://jx.example.com/api/?key={config.apiKey}&url={url}",
      "method": "GET",
      "headers": { "X-From": "LiveDeck" },
      "timeoutMs": 6000
    }
  ],
  "adRules": [
    {
      "id": "strip-hls-ads",
      "hosts": ["cdn.example.com", "*.vod-cdn.net"],
      "itemIds": [],
      "stripDiscontinuity": true,
      "stripOffHostSegments": true,
      "segmentUrlRegex": ["/ad/", "guanggao", "_ad_"],
      "maxSuspectSegmentSec": 35.0
    }
  ]
}`}
        />
      </section>

      {/* 7. Security */}
      <section id="security" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "7. 安全权限模型与条目状态机" : "7. Security Permissions & Support Status"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "LiveDeck 严格区分「扩展字段（Must-Ignore）」与「权限声明（Fail-Closed）」：如果清单或条目声明了一个宿主尚不认识的 ManifestPermission，宿主绝不会静默放行，而是将其状态设为 BlockedBySecurity；目前已支持的 5 个标准权限如下："
            : "Unlike schema extensions, unknown permissions in requiredPermissions fail closed (BlockedBySecurity). Supported permissions:"}
        </p>
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="px-3.5 py-2.5 font-medium">Permission</th>
                <th className="px-3.5 py-2.5 font-medium">{lang === "zh" ? "用途说明" : "Purpose"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {[
                ["network:public", "访问公网 HTTP/HTTPS 接口", "Access public HTTP/HTTPS endpoints"],
                ["network:lan", "声明需访问局域网 / 内网设备或服务（需在本地显式授权）", "Requires explicit local approval to reach LAN / loopback hosts"],
                ["storage", "允许脚本读写隔离的 Host.storage / Host.cache", "Access plugin-isolated KV storage & memory cache"],
                ["auth:session", "允许读取与写入账号 Cookie 保险库（Host.session）", "Read/seed platform & login transaction cookies"],
                ["local_proxy", "允许注册 livedeck-proxy:// 本地音频/分片中继钩子", "Expose LiveDeckVod.proxy() for livedeck-proxy:// URLs"],
              ].map(([perm, zh, en]) => (
                <tr key={perm}>
                  <td className="px-3.5 py-2.5 font-mono font-medium text-[var(--accent)]">{perm}</td>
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
