---
title: QuickJS 沙盒与 Host.* 函数参考详册
description: Kinovox QuickJS 运行时配额、内置全局对象、Host.http / html / xml / crypto / codec / text / cache / storage / session / ws 完整 API 手册。
---

Kinovox 使用通过 `rquickjs` 静态编译进 Rust 二进制的 **QuickJS (ES2023)** 运行 `script_js` 点播/弹幕源与 AngelLive 直播扩展，不依赖系统浏览器、Node.js 或 Python 环境。

> [!TIP]
> 在本地开发时推荐下载 [`kinovox-sdk.d.ts`](/sdk/kinovox-sdk.d.ts) 并放在工作区，在 `.js` 首行写入 `/// <reference path="./kinovox-sdk.d.ts" />` 获取全部 API 静态检查与自动补全。

## 1. 沙盒运行机制与硬性配额

| 资源项 | 硬性上限 / 策略 |
| :--- | :--- |
| **JS 引擎堆上限** | `64 MB` / Worker |
| **调用栈上限** | `512 KB` |
| **单次执行超时** | 点播 `8 秒`（网盘源 `20 秒`，聚合搜索单源预算 `5 秒`）/ 直播插件 `30 秒` |
| **Worker 池并发** | 全局上限 **`12`** 个 Worker、单插件上限 **`3`** 个；空闲 `45 秒` 后自动回收销毁 |
| **包体与模块限制** | 单文件 `.js <= 4 MB`；`.zip` 解压后 `<= 64 MB`（`<= 512` 文件）；`require()` 单模块 `<= 4 MB` 且禁止跳出包目录 |
| **SSRF 防护** | 默认阻止请求 `127.0.0.1`、`::1` 及私网网段（包括 30x 重定向跳），除非清单获本机授权 |

## 2. 全局对象、`Host.capabilities` 与 AngelLive 兼容边界

沙盒全局环境提供：`window === self === globalThis`、`console`、`atob` / `btoa`、`TextEncoder` / `TextDecoder`、`URL` / `URLSearchParams`，以及沙盒限定的 `require(specifier)`（仅允许 `./` 或 `../` 相对 `.js`/`.json` 路径）。

> [!IMPORTANT]
> **向下兼容关系（超集兼容）**：Kinovox 的直播 JS 沙盒**完全向下兼容原版 AngelLive 插件**（原有插件无需改写即可在 Kinovox 直接运行）；反之，如果脚本直接调用了 Kinovox 独有的扩展能力且未做能力探测降级，则**无法在原版 AngelLive 中运行**。

| 能力层级 | 适用范围 | 包含 API |
| :--- | :--- | :--- |
| **原版 AngelLive 兼容基线** | 原版 AngelLive 与 Kinovox **双向通用** | `Host.http.request`（含 `{ platformId, authMode, transactionId, request }` 认证信封）、`Host.session.getCookieHeader` / `seedTransactionCookies`、`Host.runtime.inflateZlib` / `inflateGzip` / `decompressGzip`、`Host.makeError` / `Host.raise`、`console.*` 与基础 ES 全局对象 |
| **Kinovox 扩展超集** | **仅 Kinovox 支持** | `Host.capabilities`、`Host.http.get/post/put/patch/delete/head/batch` 与 `res.header()` / `multipart` / `brotli`、`Host.html`、`Host.xml`、`Host.crypto`、`Host.codec`、`Host.text`、`Host.cache`、`Host.storage`、`Host.session.setCookieHeader`、`Host.cloud`、`Host.runtime.loadBuiltinScript`、`Host.ws`、`Host.time`、沙盒 `require("./...")` |

若需要编写同时兼容原版 AngelLive 与 Kinovox 的双端直播插件，请先检测 `Host.capabilities` 再使用扩展接口并提供 JS 回退实现：

```js
const hasKinovoxCrypto = !!(Host.capabilities && Host.capabilities.crypto);
// 仅在 hasKinovoxCrypto 为 true 时调用 Host.crypto.*，否则走纯 JS 回退实现
```

运行前也可查看 `Host.capabilities` 完整能力声明：

```ts
Host.capabilities // {
//   loginTransaction: true, loginChallengeProtocol: 2, credentialExposure: true,
//   http: true, multipart: true, brotli: true, html: true, xml: true,
//   crypto: true, aesCfb: true, aesOfb: true, des: true, rsa: true,
//   rsaOaep: true, rsaSign: true, pbkdf2: true, sm4: true,
//   codec: true, text: true, cache: true, require: true, runtime: true,
//   danmaku: true, resolvers: true, localProxy: true,
//   streamingRelay: true, cloudSession: true
// }
```

---

## 3. `Host.http` — 原生 HTTP 客户端

方法列表：

- `Host.http.request(options)` -> `Promise<HostHttpResponse>`
- `Host.http.get(url, options?)` -> `Promise<HostHttpResponse>`
- `Host.http.post(url, body?, options?)` -> `Promise<HostHttpResponse>`
- `Host.http.put(url, body?, options?)` -> `Promise<HostHttpResponse>`
- `Host.http.patch(url, body?, options?)` -> `Promise<HostHttpResponse>`
- `Host.http.delete(url, options?)` -> `Promise<HostHttpResponse>`
- `Host.http.head(url, options?)` -> `Promise<HostHttpResponse>`
- `Host.http.batch(requests, concurrency = 4)` -> `Promise<Array<{ ok, response?, error? }>>`

### 请求参数 `HostHttpRequestOptions`

| 字段 | 类型 | 说明 |
| :--- | :--- | :--- |
| `url` | `string` | 必填，目标 HTTP/HTTPS URL |
| `method` | `"GET" \| "POST" \| "HEAD" \| "PUT" \| "PATCH" \| "DELETE" \| "PROPFIND" \| "OPTIONS" \| "MKCOL"` | 请求方法 |
| `headers` | `Record<string, string>` | 请求头 |
| `params` | `Record<string, string>` | 自动 URL 编码追加至查询串 |
| `body` / `bodyBase64` | `string` | 原始文本体或 Base64 编码二进制请求体 |
| `json` / `form` / `multipart` | `unknown` / `Record` / `Part[]` | 自动设置 `application/json`、`x-www-form-urlencoded` 或 `multipart/form-data`（支持对象映射与二进制 `valueBase64` 片段）；响应自动透明解压 `gzip` / `brotli (br)` |
| `timeout` | `number` | **单位：秒** |
| `followRedirects` / `maxRedirects` | `boolean` / `number` | 重定向跟踪开关与最大跳数 |
| `insecureTls` | `boolean` | 跳过证书验证（在 `Host.http.request` 中传入直接生效；清单声明态 `manifest.network.insecureTls` 仍需本机授权） |
| `responseType` | `"text" \| "bytes" \| "base64"` | 响应解码模式 |
| `cookieJar` / `platformId` / `authMode` / `transactionId` | `boolean \| string` | 启用 Cookie Jar；`authMode` 支持 `"platform_cookie" \| "login_transaction"` |
| `channel` | `"auto" \| "native" \| "ureq"` | 传输通道覆盖：默认 `"auto"` 先走 `ureq`，遇 `403/429`/CF 自动升级至分平台原生 TLS 栈并缓存域名亲和 30 分钟；`"native"` 直走原生栈；`"ureq"` 强制纯 Rust `ureq` |
| `headersPreset` | `"browser" \| "raw"` | 默认 `"browser"` 自动补齐缺失的浏览器标准请求头（绝不覆盖脚本显式传入的请求头）；`"raw"` 仅发送脚本原始请求头 |

> [!NOTE]
> **原生 TLS 与自动 WebView 过盾**：在 `channel: "auto"` 下，`Host.http` 在桌面端自动复用连接池化 `libcurl`、在 macOS/iOS 复用系统 `NSURLSession`、在 Android 复用 `HttpURLConnection`；遇到 Cloudflare 5 秒 JS 盾 / Turnstile 时自动按域名 single-flight 唤醒内置 WebView 验证，并将 `cf_clearance` 与真实 `User-Agent` 隔离缓存在本地 `cache/http_clearance.json`（30 分钟有效且按代理环境隔离，绝不写入 `credentials/cookies.json` 或进入 WebDAV 同步）。调试可通过环境变量 `KINOVOX_HTTP_PROXY`（自动绕过本地回环）与 `KINOVOX_HTTP_BACKEND=auto|native|ureq` 覆盖策略。

### 响应对象 `HostHttpResponse`

`{ ok, status, statusCode, url, finalUrl, headers, setCookieHeaders, body, bodyText, bodyBase64, bytes?, json<T>(), header(name) }`。注意 `headers` 同时支持原始大小写键名和小写键名读取，也可直接调用大小写不敏感的 `res.header("Content-Type")`。

```js
// 并发抓取多个候选接口（最多 3 并发）
const results = await Host.http.batch([
  { url: "https://cdn1.example.com/list.json", timeout: 5 },
  { url: "https://cdn2.example.com/list.json", timeout: 5 }
], 3);
```

---

## 4. `Host.html` & `Host.xml` — 选择器、XPath 与规则解析

所有节点均返回标准化快照 `DomNodeSnapshot`: `{ tag: string, text: string, html: string, attrs: Record<string, string> }`。

| API | 返回类型 | 说明 |
| :--- | :--- | :--- |
| `Host.html.select(html, selector)` | `DomNodeSnapshot \| null` | CSS 选择器匹配首个节点 |
| `Host.html.selectAll(html, selector)` | `DomNodeSnapshot[]` | 匹配所有节点 |
| `Host.html.selectTexts(html, selector)` | `string[]` | 抽取所有匹配节点的 `.text.trim()` |
| `Host.html.selectAttrs(html, selector, attrName)` | `string[]` | 抽取属性值列表（自动大小写兜底） |
| `Host.html.text(html, sel)` / `attr(html, sel, attr)` / `rawHtml(html, sel)` | `string \| null` | 首节点快捷取值 |
| `Host.html.xpath(html, expr)` / `xpathOne` / `xpathNodes` | `string[] / string \| null / DomNodeSnapshot[]` | 原生 XPath 表达式求值 |
| `Host.html.pdfa(html, rule)` | `string[]` | `drpy` 风格列表截取（返回子块 HTML 数组） |
| `Host.html.pdfh(html, rule)` | `string` | `drpy` 风格提取：`&&Text`、`&&Html` 或属性名（如 `a&&href`） |
| `Host.html.pd(html, rule, baseUrl?)` | `string` | 等价 `pdfh` 并自动按 `baseUrl` 转为绝对 URL |
| `Host.xml.select / selectAll / xpath / xpathOne / xpathNodes` | 同上 | 严格 XML DOM 解析树查询 |
| `Host.xml.toJson(xml)` | `Record<string, unknown>` | 将 XML 字符串直接解析为 JSON 对象 |

---

## 5. `Host.crypto` — 摘要、对称加密与非对称签名

`BinaryInput` 支持 `string`、`ArrayBuffer`、`ArrayBufferView (Uint8Array)` 或 `number[]`。`ByteEncoding` 可选 `"utf8" | "base64" | "base64url" | "hex"`。

| API | 说明 |
| :--- | :--- |
| `Host.crypto.md5(input)` / `sha1` / `sha256` / `sha512(input)` | 小写 16 进制摘要 |
| `Host.crypto.hmac(algo, key, data)` | `algo`: `"md5" \| "sha1" \| "sha256" \| "sha512"` -> Hex 字符串 |
| `Host.crypto.aesEncrypt(opts)` / `aesDecrypt(opts)` | `mode`: `"cbc" \| "ecb" \| "ctr" \| "gcm" \| "cfb" \| "cfb8" \| "ofb"`；`padding`: `"pkcs7" \| "pkcs5" \| "zero" \| "none"`；支持 `aad` |
| `Host.crypto.sm4Encrypt(opts)` / `sm4Decrypt(opts)` | 国密 SM4，支持 `cbc` / `ecb` / `ctr` / `cfb` / `ofb` 模式与标准填充 |
| `Host.crypto.desEncrypt` / `desDecrypt` / `tripleDesEncrypt` / `tripleDesDecrypt` | 支持 `cbc` / `ecb` 模式与标准填充 |
| `Host.crypto.rsaEncrypt` / `rsaDecrypt` / `rsaPublicDecrypt` | 支持 PKCS#1 v1.5 与 `padding: "oaep" \| "oaep-sha256" \| "oaep-sha1"` |
| `Host.crypto.rsaSign(opts)` / `rsaVerify(opts)` | RSASSA-PKCS1-v1_5 签名与验签（`hash`: `"sha256" \| "sha1" \| "sha512" \| "md5"`） |
| `Host.crypto.pbkdf2(opts)` | PBKDF2-HMAC 密钥派生（`algo`: `"sha256" \| "sha1" \| "sha512"`、`iterations`、`keyLen`） |
| `Host.crypto.rc4(key, data, { dataEncoding?, outputEncoding? })` | RC4 流加解密 |
| `Host.crypto.randomBytes(len, outputEncoding?)` / `uuid()` | 密码学安全随机字节与 UUID v4 |
| `Host.crypto.base64Encode / base64Decode / base64DecodeBytes` | 标准 Base64 文本与字节数组 |
| `Host.crypto.base64UrlEncode / base64UrlDecode / hexEncode / hexDecode` | Base64Url 与 Hex 互转 |

---

## 6. `Host.codec` & `Host.text` — 解压、编码与文本提取

| API | 说明 |
| :--- | :--- |
| `Host.codec.gzipCompress / gzipDecompress` | Gzip 压缩/解压，返回 `number[]` |
| `Host.codec.zlibCompress / zlibDecompress / deflate* / brotliDecompress` | Zlib / Raw Deflate / Brotli 解压（压缩返回 `number[]`） |
| `Host.codec.decodeText(input, encoding = "utf-8")` | 支持 `gbk`、`gb18030`、`big5`、`utf-8` 等老旧编码网页解码 |
| `Host.codec.encodeText(text, encoding = "utf-8")` | 编码为指定字符集字节数组 |
| `Host.codec.urlEncode(str)` / `urlDecode(str)` | URL 百分号编解码 |
| `Host.text.extractJson(html, prefix?)` | 在跳过 `prefix`（如 `"var player_aaaa="`）后按花括号配对截取完整 JSON 串 |
| `Host.text.between(str, left, right)` | 抽取左右分隔符中间的字符串 |
| `Host.text.resolveUrl(base, rel)` | 相对路径转绝对 URL（支持 `//` 协议继承） |
| `Host.text.s2t(str)` / `t2s(str)` | 简体中文 ↔ 繁体中文 |
| `Host.text.htmlUnescape(str)` / `stripHtml(html)` | 解码 HTML 字符实体；`stripHtml` 额外剔除 `<script>`/`<style>` 与所有 HTML 标签并规整空白 |
| `Host.text.parseDelimitedSources(playFrom, playUrl)` | 解析苹果 CMS `$$$` / `#` / `$` 串为标准 `SdkVodPlaySource[]` |

---

## 7. `Host.cache`、`Host.storage`、`Host.session`、`Host.time`、`Host.ws`、`Host.runtime` & 错误处理

| API | 说明 |
| :--- | :--- |
| `Host.cache.get(k)` / `set(k, v, ttlSec=300)` / `del(k)` | 进程内存高命中缓存（上限 256 键 / 8 MB） |
| `Host.storage.get(k)` / `set(k, v)` / `del(k)` / `keys()` | 按插件 ID 隔离持久化的磁盘 JSON 存储（支持删键与枚举键名） |
| `Host.session.getCookieHeader(platformId?)` | 读取平台或网盘槽位（如 `cloud:quark`、`cloud:uc`）的 Cookie 字符串 |
| `Host.session.setCookieHeader(platformId, cookieHeader)` | 写回刷新后的 Cookie（如夸克/UC 响应 `setCookieHeaders` 里的 `__puus`） |
| `Host.session.seedTransactionCookies(txId, cookies, scope?)` | 写入登录事务临时 Cookie |
| `Host.cloud`（或 `Host.runtime.loadBuiltinScript("cloud")`） | 内置网盘 SDK：`extractShares`（7 家网盘正则+提取码）、`resolveShareSources`、`playShare`、`isLoggedIn(provider?)`、`listProviders()`、`registerProvider(name, client)`、`quark` / `uc` 客户端（`listFolder`、`listFoldersBatch`、`searchFiles`、`playFile`）与工具（`isVideoFile` / `isSubtitleFile` / `formatBytes` / `matchSubtitles`） |
| `Host.time.nowMillis()` / `sleep(ms)` | 当前毫秒时间戳 / 受预算控制的阻塞等待 |
| `Host.ws.open({ url, headers? })` | 发起受 SSRF 校验的 WebSocket 连接，返回 `{ id, onMessage, send, close }` |
| `Host.runtime.inflateZlib / inflateGzip / decompressGzip` | AngelLive 兼容二进制解压入口；`loadBuiltinScript("cloud" \| "cloud:quark" \| "cloud:uc")` 可按模块名加载内置网盘 SDK |
| `Host.makeError(code, message, context?)` / `Host.raise(...)` | 构造并抛出标准化插件错误 |
| `console.log / info / warn / error / debug` | 实时写入 `<data_dir>/cache/diagnostic.log`（`console.log/info/debug` 单条上限 1024 B，`warn/error` 4096 B，单文件 10 MB 上限，重启覆写） |
