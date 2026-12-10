---
title: kinovox.manifest/v1 完整协议规范
description: 详尽定义 kinovox.manifest/v1 清单的顶层与条目字段、mirrors 与 includes、网络合并、resolvers、adRules 及安全权限模型。
---

`kinovox.manifest/v1` 是 Kinovox 的核心统一订阅协议，借鉴 OCI / Web Extension 的声明模型，将执行器（`driver`）与业务能力（`capabilities`）解耦，同时严格限定体积、递归深度与安全边界。

> [!NOTE]
> 你可以在清单顶部加入 `"$schema": "https://kinovox.github.io/schemas/kinovox.manifest.v1.schema.json"`，即可在 VS Code 等编辑器获得实时字段补全与格式校验。

## 1. 顶层结构（RawManifest）

清单文件必须为 UTF-8（解析器自动剥离 BOM）JSON 对象，单文件大小上限 **`4 MB`**（超过返回 `ManifestTooLarge`）。

| 字段 | 类型 | 必填 | 说明 |
| :--- | :--- | :---: | :--- |
| `schema` | `string` | 是 | 固定等于 `"kinovox.manifest/v1"` |
| `id` | `string` | 推荐 | 仅允许小写 `^[a-z0-9][a-z0-9._-]{1,63}$`（2–64 字符，须以小写字母或数字开头）；若省略则由规范化来源 URL 的 SHA-256 自动派生（`derivedId: true`） |
| `name` | `string` | 是 | 显示在「扩展与源」与点播源选择器中的清单名称 |
| `author` | `string` | 否 | 清单作者或维护组织名称 |
| `homepage` | `string` | 否 | 项目主页 URL |
| `updatedAt` | `string` | 否 | ISO-8601 更新时间戳，例如 `"2026-11-27T12:00:00Z"` |
| `ttlSec` | `number` | 否 | 建议的缓存保鲜时间（秒） |
| `minAppVersion` | `string` | 否 | 最低要求的 Kinovox SemVer 版本号；若宿主低于此版本将拒绝整份清单并报 `UpgradeRequired` |
| `requiredPermissions` | `ManifestPermission[]` | 否 | 清单级权限要求，包含未知权限时阻断加载（不可静默忽略） |
| `mirrors` | `string[]` | 否 | 全局镜像 URL 模板池（每项必须包含 `{url}` 占位符），供下载脚本与包含清单时自动故障转移 |
| `includes` | `string[]` | 否 | 引用的子清单 URL 列表，允许模块化拆分并具备环路与数量上限检测 |
| `network` | `NetworkConfig` | 否 | 清单级默认网络配置，继承合并到每个 `item.network` |
| `resolvers` | `ResolverConfig[]` | 否 | 公共解析器定义池，通过 `item.vod.resolverIds` 引用 |
| `adRules` | `AdRuleConfig[]` | 否 | HLS M3U8 广告切片净化规则集 |
| `items` | `RawManifestItem[]` | 是* | 扩展条目数组（当全部条目都由 `includes` 引入时顶层可为 `[]`） |

### 全能力完整参考示例（直接可用）

这份单一参考清单囊括了全部顶层字段、6 种执行器（`playlist` / `angellive_zip` / 直播与点播、网盘 `script_js` / `cms` / `t4` / `http_api`）以及 `live` / `vod` / `danmaku` 全量核心能力与配置块：

```json
{
  "$schema": "https://kinovox.github.io/schemas/kinovox.manifest.v1.schema.json",
  "schema": "kinovox.manifest/v1",
  "id": "demo-full-capabilities",
  "name": "Kinovox 全能力示例订阅",
  "author": "Kinovox Community",
  "homepage": "https://kinovox.github.io/docs/manifest-v1/",
  "updatedAt": "2026-11-28T12:00:00Z",
  "ttlSec": 21600,
  "minAppVersion": "0.0.1",
  "requiredPermissions": ["network:public"],
  "includes": [
    "https://cdn.example.com/manifests/extra-sources.json"
  ],
  "mirrors": [
    "https://mirror.example.com/proxy/{url}"
  ],
  "network": {
    "userAgent": "Kinovox/1.0",
    "headers": {
      "Accept-Language": "zh-CN,zh;q=0.9"
    },
    "cookies": {
      "locale": "zh-CN"
    },
    "followRedirects": true,
    "timeoutMs": 10000,
    "retry": {
      "maxAttempts": 2,
      "backoffMs": 300
    }
  },
  "resolvers": [
    {
      "id": "jx-json",
      "mode": "json",
      "url": "https://jx.example.com/api?key={config.jxKey}&url={url}",
      "method": "GET",
      "headers": {
        "Referer": "https://player.example.com/"
      },
      "match": [".m3u8", ".mp4"],
      "userAgent": "Kinovox/1.0",
      "timeoutMs": 12000
    }
  ],
  "adRules": [
    {
      "id": "strip-hls-ads",
      "hosts": ["cdn.example.com", "*.vod-cdn.net"],
      "itemIds": ["vod-cms-hd", "vod-js-site"],
      "stripDiscontinuity": true,
      "stripOffHostSegments": true,
      "segmentUrlRegex": ["/ad/", "guanggao", "_ad_"],
      "maxSuspectSegmentSec": 35.0
    }
  ],
  "items": [
    {
      "id": "iptv-m3u",
      "name": "M3U 电视直播",
      "driver": "playlist",
      "capabilities": ["live"],
      "requiredPermissions": ["network:public"],
      "source": {
        "url": "https://cdn.example.com/live/channels.m3u",
        "urls": ["https://backup.example.com/live/channels.m3u"],
        "format": "auto",
        "version": "1.0.0"
      },
      "meta": {
        "icon": "https://cdn.example.com/icons/iptv.png",
        "tags": ["电视", "央视", "卫视"]
      },
      "playback": {
        "userAgent": "AptvPlayer/1.4.2",
        "headers": { "Referer": "https://tv.example.com/" }
      }
    },
    {
      "id": "live-angellive",
      "name": "AngelLive 直播扩展",
      "driver": "angellive_zip",
      "capabilities": ["live", "danmaku"],
      "requiredPermissions": ["network:public", "storage", "auth:session"],
      "source": {
        "url": "https://cdn.example.com/plugins/example-live-1.0.5.zip",
        "format": "zip",
        "entry": "index.js",
        "version": "1.0.5",
        "sha256": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
        "apiVersion": 1
      },
      "auth": {
        "mode": "optional",
        "methods": ["qr", "webview", "cookie"],
        "cookieDomains": [".example.com"]
      },
      "live": { "danmaku": true }
    },
    {
      "id": "live-js",
      "name": "QuickJS 轻量直播源",
      "driver": "script_js",
      "capabilities": ["live"],
      "requiredPermissions": ["network:public"],
      "source": {
        "url": "https://cdn.example.com/plugins/simple-live.js",
        "format": "js",
        "version": "1.0.0",
        "apiVersion": 1
      },
      "rateLimit": { "maxConcurrent": 3, "minIntervalMs": 100 }
    },
    {
      "id": "vod-cms-hd",
      "name": "标准 MacCMS V10 影视站",
      "driver": "cms",
      "capabilities": ["vod"],
      "requiredPermissions": ["network:public"],
      "source": {
        "url": "https://cms.example.com/api.php/provide/vod",
        "format": "auto"
      },
      "meta": {
        "tags": ["电影", "剧集", "动漫"]
      },
      "rateLimit": { "maxConcurrent": 4, "minIntervalMs": 120 },
      "cachePolicy": { "homeTtlSec": 300, "detailTtlSec": 1800 },
      "vod": {
        "searchable": true,
        "quickSearch": true,
        "filterable": true,
        "danmakuIds": ["danmu-main"],
        "defaultSkip": { "introSec": 85, "outroSec": 110 }
      },
      "playback": { "relay": "auto" }
    },
    {
      "id": "vod-t4-api",
      "name": "远程 T4 聚合接口",
      "driver": "t4",
      "capabilities": ["vod"],
      "requiredPermissions": ["network:public"],
      "source": {
        "url": "https://t4.example.com/vod/json"
      },
      "network": {
        "query": { "from": "kinovox" }
      },
      "vod": {
        "searchable": true,
        "quickSearch": false,
        "filterable": true,
        "categories": ["电影", "剧集"],
        "resolverIds": ["jx-json"]
      }
    },
    {
      "id": "vod-js-site",
      "name": "高级多模块点播爬虫",
      "driver": "script_js",
      "capabilities": ["vod"],
      "requiredPermissions": ["network:public", "storage", "local_proxy"],
      "source": {
        "url": "https://cdn.example.com/vod/pro-site.zip",
        "urls": ["https://backup.example.com/vod/pro-site.zip"],
        "format": "zip",
        "entry": "index.js",
        "version": "1.2.0",
        "minAppVersion": "0.0.1",
        "apiVersion": 1
      },
      "meta": {
        "icon": "https://cdn.example.com/icons/pro-site.png",
        "localeNames": { "zh-CN": "高级点播爬虫", "en": "Pro VOD Spider" },
        "tags": ["4K", "直连"],
        "geoHint": "CN",
        "nsfw": false,
        "enabledByDefault": true
      },
      "configSchema": [
        {
          "key": "apiHost",
          "label": "自定义接口域名",
          "type": "text",
          "default": "https://api.example.com",
          "maxLength": 256,
          "required": true
        },
        {
          "key": "jxKey",
          "label": "解析密钥",
          "type": "secret",
          "default": "",
          "maxLength": 128
        },
        {
          "key": "prefer4k",
          "label": "优先 4K",
          "type": "bool",
          "default": true
        },
        {
          "key": "pageLimit",
          "label": "每页数量",
          "type": "number",
          "default": 20
        },
        {
          "key": "cdnLine",
          "label": "首选线路",
          "type": "select",
          "options": ["auto", "main", "backup"],
          "default": "auto"
        }
      ],
      "config": {
        "apiHost": "https://api.example.com",
        "prefer4k": true,
        "pageLimit": 20,
        "cdnLine": "auto"
      },
      "vod": {
        "searchable": true,
        "quickSearch": true,
        "filterable": true,
        "resolverIds": ["jx-json"],
        "danmakuIds": ["danmu-main"]
      },
      "playback": {
        "userAgent": "Mozilla/5.0",
        "headers": { "Referer": "https://api.example.com/" },
        "relay": "auto",
        "playerHints": {
          "hwdec": "auto-safe",
          "demuxerFormat": "hls",
          "preferCodec": ["hevc", "h264"],
          "lowLatency": false,
          "rangeSeek": true
        }
      },
      "extensions": { "maintainerGroup": "community" }
    },
    {
      "id": "vod-quark-pan",
      "name": "夸克网盘影视源",
      "driver": "script_js",
      "capabilities": ["vod"],
      "requiredPermissions": ["network:public", "storage", "auth:session", "local_proxy"],
      "source": {
        "url": "https://cdn.example.com/vod/quark_site.js",
        "format": "js",
        "version": "1.0.0",
        "apiVersion": 1
      },
      "meta": {
        "tags": ["网盘", "4K", "杜比"]
      },
      "auth": {
        "slots": ["cloud:quark"]
      },
      "network": { "timeoutMs": 20000 },
      "playback": { "relay": "always" }
    },
    {
      "id": "danmu-main",
      "name": "自建弹幕库 API",
      "driver": "http_api",
      "capabilities": ["danmaku"],
      "requiredPermissions": ["network:public", "network:lan"],
      "source": {
        "url": "https://danmu.example.com/api/v2",
        "format": "auto"
      },
      "danmaku": {
        "protocol": "danmu_api",
        "format": "dplayer_json",
        "priority": 100,
        "autoMatch": true
      }
    }
  ]
}
```

## 2. `mirrors` 容灾与 `includes` 拆分

- **故障转移顺序**：下载插件脚本或资源时，依次尝试 `item.source.url` 与 `item.source.urls[]`，全部失败后自动把地址重映射到 `mirrors[]` 中的镜像站点继续尝试，大幅缓解国内直连 Raw 域名超时问题。
- **`includes` 安全与容错**：解析子清单时自动跟踪访问链防止循环引用（`INCLUDE_CYCLE`）、超深度（`maxDepth = 3`）或超数量（`maxIncludes = 16`），遇到异常或子清单网络出错时仅跳过对应分支并记录非致命 `ManifestWarning`，不影响主体清单加载；仅在最终展开后总条目数超过 `500` 时返回 `IncludeLimitExceeded`。

## 3. 条目全字段（RawManifestItem）

每个条目必须在同一份清单内保证 `id` 唯一，且 `capabilities` 为非空数组：

| 字段 | 类型 / 合法值 | 说明 |
| :--- | :--- | :--- |
| `id` | `string` | 条目唯一 ID，同清单内不可重复，且必须满足 `^[a-z0-9][a-z0-9._-]{1,63}$`（2–64 位小写字符） |
| `name` | `string` | 界面展示名称 |
| `driver` | `"cms" \| "t4" \| "script_js" \| "http_api" \| "playlist" \| "angellive_zip"` | 执行器类型；遇到旧客户端尚不支持的新值会转为 `Unknown` 并标为 `unsupported` |
| `capabilities` | `("live" \| "vod" \| "danmaku")[]` | 非空能力数组 |
| `requiredPermissions` | `ManifestPermission[]` | 条目级权限声明，遇见未知权限会阻断该条目（`BlockedBySecurity`） |
| `source` | `{ url, urls?, format?, entry?, version?, sha256?, minAppVersion?, apiVersion? }` | `format` 为 `"auto" \| "js" \| "zip"`；`version` 在每次修改 `.js`/`.zip` 后务必递增以刷新客户端缓存；`apiVersion` 为脚本接口代数（默认 `1`，高于当前客户端支持上限会标为 `upgrade_required`）；若填写 64 位 Hex `sha256` 则下载时强制校验 |
| `meta` | `{ icon?, localeNames?, tags?, geoHint?, nsfw?, enabledByDefault? }` | `nsfw: true` 受本机 5 连击开关保护；点播站源弹窗会自动按 `2 <= 出现次数 < 总数` 的 clean `tags` 生成分组标签（自动剔除 `原生态js`/`cms`/`t4`/`js`/`采集`/`搜索`/`筛选`/`xptv`/`nsfw`/`原画直出` 等噪声标签），推荐直接打 `电影`/`剧集`/`网盘` 等内容标签；`enabledByDefault` 默认为 `true` |
| `network` | `NetworkConfig` | 条目级网络覆写配置 |
| `rateLimit` | `{ maxConcurrent?, minIntervalMs? }` | 单源并发上限与最小请求间隔（毫秒），防止触发上游风控 |
| `cachePolicy` | `{ homeTtlSec?, detailTtlSec? }` | 点播首页与详情内存缓存 TTL（秒，范围 `1..=3600`） |
| `auth` | `{ mode?, methods?, cookieDomains?, slots?, loginUrl?, cookieNames?, storageKeys?, userAgent?, hint? }` | 登录需求声明：`methods: ["qr", "webview", "cookie"]`；网盘脚本填 `slots: ["cloud:quark"]` 等（支持 `cloud:quark`/`uc`/`115`/`aliyun`/`tianyi`/`baidu`/`123`/`pikpak`）。支持登录的点播站点可填写 `loginUrl`、`cookieDomains` 与可选 `cookieNames` / `storageKeys`（捕获 SPA `localStorage`/`sessionStorage` 凭据）/ `userAgent` / `hint`，宿主会自动开放隔离的 `vod:<item.id>` 凭据槽并在 `[AUTH_REQUIRED]` 时弹出内置 WebView 登录后自动续播 |
| `configSchema` | `ConfigFieldSchema[]` | 声明用户可编辑表单字段（见下文） |
| `config` | `Record<string, any>` | 默认参数字典，与本地覆盖合并后作为 `payload.config` 传入脚本 |
| `vod` | `{ searchable?, quickSearch?, filterable?, orientation?, categories?, resolverIds?, danmakuIds?, defaultSkip? }` | `searchable` 控制单站「搜本站」，`quickSearch` 控制全源并发搜，`filterable: true` 在选源弹窗显示“支持筛选”切换按钮（`cms` 驱动内置直连 `m3u8` 优先及 `/share/` 网页提取）；`orientation` 可选 `"auto" \| "landscape" \| "portrait"`（纯短剧源建议设为 `"portrait"`，混合站点保持 `"auto"` 并可由单部作品的 `kind: "short_drama"` 或 `orientation` 覆盖）；`danmakuIds` 按顺序赋予对应弹幕提供源 `+10000 - idx * 10` 优先级加权；`defaultSkip` 含 `{ introSec, outroSec }`（单源默认跳过片头/片尾） |
| `live` | `{ danmaku? }` | 直播条目元配置（如是否宣称支持实时弹幕） |
| `danmaku` | `{ protocol?, format?, priority?, autoMatch? }` | `protocol` 可选 `"dandanplay" \| "danmu_api"`；`format` 可选 `"auto" \| "bilibili_xml" \| "dandanplay_json" \| "dplayer_json"` |
| `playback` | `{ userAgent?, headers?, relay?, playerHints? }` | `relay` 仅限 `"auto" \| "always" \| "off"`（网盘 CDN 及单连接限速的直连 MP4/MKV 站点建议设 `"always"`，开启本地自适应 4→10 并发分片加速）；`playerHints` 含 `{ hwdec, demuxerFormat, preferCodec, lowLatency, rangeSeek }` |
| `extensions` | `Record<string, any>` | 扩展保留字空间（Must-Ignore） |

## 4. 网络配置继承合并与 TLS 安全

顶层 `manifest.network` 与条目 `item.network` 按以下确定性规则合并：

- **标量覆盖**：`userAgent`、`method`、`followRedirects`、`timeoutMs`、`retry`（`{ maxAttempts, backoffMs }`，失败时自动退避重试 `5xx`/超时）若条目有定义则覆盖清单默认值。
- **键值映射合并**：`headers`、`query`、`cookies`（自动拼接为上游 `Cookie` 请求头）以清单级为底表，条目级的同名 Key 覆盖父级。
- **TLS 证书提示**：远程清单即使写了 `insecureTls: true`，也**仅视为 Hint**；客户端必须由用户在本机明确授权允许不安全 TLS 才会跳过校验证书。

## 5. `configSchema` 用户参数表单

对于需要密钥、自定义域名或清晰度偏好的插件，可声明 `configSchema`，字段支持 5 种类型：`text`、`secret`、`bool`、`number`、`select`：

```json
{
  "configSchema": [
    { "key": "apiMirror", "label": "自定义接口域名", "type": "text", "default": "https://api.example.com", "maxLength": 256, "required": true },
    { "key": "jxKey", "label": "解析密钥", "type": "secret", "default": "", "maxLength": 128 },
    { "key": "prefer4k", "label": "优先 4K/HEVC", "type": "bool", "default": true },
    { "key": "cdnLine", "label": "首选线路", "type": "select", "options": ["auto", "ali", "tx"], "default": "auto" }
  ],
  "config": {
    "apiMirror": "https://api.example.com",
    "prefer4k": true,
    "cdnLine": "auto"
  }
}
```

## 6. `resolvers` 与 HLS `adRules`

- **`resolvers`**：当 `play()` 返回解析占位（如 `parse: true`）或匹配 `match` 子串时，Rust 解析器根据 `vod.resolverIds` 调用 `mode: "json"` 解析接口。当前执行层仅对 `r.url` 进行 `{url}` 和 `{config.<key>}` 模板替换（`r.headers` 为静态字典、`r.match` 为普通子串包含匹配而非正则；`blockUrlRegex` 为 Schema 预留字段，严禁包含 `..` 等非法路径段）。
- **`adRules`**：当 HLS 播放走本地 HTTP 中继（`relay` 为 `"auto"` 或 `"always"`）且主机或 `itemIds` 命中规则时，自动执行：
  - `stripDiscontinuity: true`：剔除 `#EXT-X-DISCONTINUITY` 隔断的插播片段；
  - `stripOffHostSegments: true`：剔除与主列表域不一致的三方广告切片；
  - `segmentUrlRegex` & `maxSuspectSegmentSec`：精准匹配广告 URI 正则并剔除嫌疑短片段。

## 7. 安全权限与 `ItemSupportStatus`（Fail-Closed）

Kinovox 严格把「Schema 扩展字段（Must-Ignore）」与「权限声明（Fail-Closed）」区分对待。若 `requiredPermissions` 出现宿主不认识的新权限，会强制阻止运行并标记 `BlockedBySecurity`。已支持权限列表如下：

| 权限枚举 | 含义说明 |
| :--- | :--- |
| `network:public` | 允许请求公网 HTTP/HTTPS |
| `network:lan` | 需访问局域网或本机内网服务（受用户本机私网开关控制） |
| `storage` | 允许读写隔离的 `Host.storage` 与 `Host.cache` |
| `auth:session` | 允许读写凭据保险库里的平台 Cookie 与登录事务 Cookie |
| `local_proxy` | 允许通过 `kinovox-proxy://` 启用脚本内置代理中继 |
