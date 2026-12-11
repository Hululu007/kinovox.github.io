# QuickJS Host SDK & Runtime Reference

Kinovox embeds QuickJS (`rquickjs`, ES2023) with strict resource bounds and native Rust bridges. See [assets/kinovox-sdk.d.ts](../assets/kinovox-sdk.d.ts) for full TypeScript definitions.

## 1. Execution Quotas & Globals

| Resource / Feature | Limit / Behavior |
| :--- | :--- |
| Heap Memory | **64 MB** per runtime instance |
| Call Stack | **512 KB** max stack size |
| Execution Timeout | **8s** VOD (**20s** `cloud:*` VOD · **5s** aggregated search budget) · **30s** Live |
| Worker Pool | Max **12** workers globally (**3** per plugin) · **45s** idle GC eviction |
| Bundle Size | Max **4 MB** single `.js` · **64 MB** extracted `.zip` (**512** files) · **4 MB** manifest |
| Module Loading (`require`) | Synchronous CommonJS `require("./mod.js")`, jailed inside package root (`<= 4 MB` `.js`/`.json` only) |
| Cache (`Host.cache`) | Max **256** keys · **8 MB** aggregate value budget (process-memory TTL LRU) |
| Globals | `window === self === globalThis`, `console`, `atob`, `btoa`, `TextEncoder`, `TextDecoder`, `URL`, `URLSearchParams`, `require` |
| Diagnostic Logging | `console.log / info / warn / error / debug` + uncaught JS stack traces + HTTP `>= 400` -> `<data_dir>/cache/diagnostic.log` (`1024 B` INFO / `4096 B` WARN+ERROR, **10 MiB** file cap, overwritten on launch; see [debugging-and-packaging.md](debugging-and-packaging.md)) |

## AngelLive Baseline vs. Kinovox Extensions

Kinovox's QuickJS bridge is **downward-compatible (superset)** with upstream AngelLive live plugins: upstream AngelLive plugins run unmodified on Kinovox, whereas scripts using Kinovox-only extensions without feature-detection will fail on upstream AngelLive.

| Tier | Portability | APIs |
| :--- | :--- | :--- |
| **AngelLive Baseline** | Upstream AngelLive + Kinovox | `Host.http.request` (envelope `{ platformId, authMode, transactionId, request }`), `Host.session.getCookieHeader` / `seedTransactionCookies`, `Host.runtime.inflateZlib` / `inflateGzip` / `decompressGzip`, `Host.makeError` / `Host.raise`, `console.*` |
| **Kinovox Superset** | Kinovox only | `Host.capabilities`, `Host.http.get/post/put/patch/delete/head/batch`, `res.header()`, `Host.html`, `Host.xml`, `Host.crypto`, `Host.codec`, `Host.text`, `Host.cache`, `Host.storage`, `Host.session.setCookieHeader`, `Host.cloud`, `Host.runtime.loadBuiltinScript`, `Host.ws`, `Host.time`, `require("./...")` |

When targeting both runtimes, detect extensions before calling them:
```js
const hasKinovoxCrypto = !!(Host.capabilities && Host.capabilities.crypto);
```

---

## 2. `Host.http`

> **CRITICAL**: `options.timeout` is in **seconds** (e.g. `timeout: 6`), NOT milliseconds!

- `Host.http.request(options) -> Promise<HostHttpResponse>`
- `Host.http.get(url, options?)` / `post(url, body?, options?)` / `put(url, body?, options?)` / `patch(url, body?, options?)` / `delete(url, options?)` / `head(url, options?)`
- `Host.http.batch(requests, concurrency = 4) -> Promise<Array<{ ok, response?, error? }>>`
- Options: `{ url, method?, headers?, params?, body?, bodyBase64?, json?, form?, multipart?, timeout?, followRedirects?, maxRedirects?, insecureTls?, responseType?: "text"|"bytes"|"base64", cookieJar?, platformId?, authMode?: "platform_cookie"|"login_transaction", transactionId?, channel?: "auto"|"native"|"ureq", headersPreset?: "browser"|"raw" }` (`brotli` & `gzip` responses decoded transparently)
- Response (`HostHttpResponse`): `{ ok, status, statusCode, url, finalUrl, headers, setCookieHeaders, body, bodyText, bodyBase64, bytes?, json<T>(), header(name) }`
- **Transport & CF Challenge Behavior**: Default `channel: "auto"` fills missing browser headers (`headersPreset: "browser"`), upgrades `403`/`429`/Cloudflare responses to the OS-native TLS stack (`libcurl` / `NSURLSession` / `HttpURLConnection`, 30m host affinity), and solves interactive 5s JS / Turnstile challenges via a single-flight embedded WebView stored in isolated local cache (`cache/http_clearance.json`). Debug overrides: `KINOVOX_HTTP_PROXY` (loopback excluded) and `KINOVOX_HTTP_BACKEND=auto|native|ureq`.

---

## 3. `Host.html` & `Host.xml`

DOM snapshots return `{ tag, text, html, attrs }`:

- **CSS**: `select(html, sel)`, `selectAll(html, sel)`, `selectTexts(html, sel)`, `selectAttrs(html, sel, attr)`, `text(html, sel)`, `attr(html, sel, attr)`, `rawHtml(html, sel)`
- **XPath**: `xpath(html, expr)`, `xpathOne(html, expr)`, `xpathNodes(html, expr)`
- **`drpy` rules**: `pdfa(html, rule)`, `pdfh(html, rule)`, `pd(html, rule, baseUrl?)` (`&&` chaining, `Text`, `Html`, attributes)
- **XML**: `Host.xml.select`, `selectAll`, `xpath`, `xpathOne`, `xpathNodes`, `toJson(xml)`

---

## 4. `Host.crypto` & `Host.codec`

### `Host.crypto`
- `md5(input)` / `sha1(input)` / `sha256(input)` / `sha512(input)`
- `hmac(algo: "md5"|"sha1"|"sha256"|"sha512", key, data)`
- `aesEncrypt(opts)` / `aesDecrypt(opts)` (`mode`: `"cbc"|"ecb"|"ctr"|"gcm"|"cfb"|"cfb8"|"ofb"`, `padding`: `"pkcs7"|"pkcs5"|"zero"|"none"`, `aad?`, `*Encoding`: `"utf8"|"base64"|"base64url"|"hex"`)
- `sm4Encrypt(opts)` / `sm4Decrypt(opts)` (`mode`: `"cbc"|"ecb"|"ctr"|"cfb"|"ofb"`)
- `desEncrypt(opts)` / `desDecrypt(opts)` / `tripleDesEncrypt(opts)` / `tripleDesDecrypt(opts)`
- `rsaEncrypt(opts)` / `rsaDecrypt(opts)` (`padding`: `"pkcs1"|"oaep"|"oaep-sha256"|"oaep-sha1"`) / `rsaPublicDecrypt(opts)`
- `rsaSign(opts)` / `rsaVerify(opts)` (`hash`: `"sha256"|"sha1"|"sha512"|"md5"`)
- `pbkdf2({ password, salt, iterations?, keyLen?, algo? })`
- `rc4(key, data, opts?)`, `randomBytes(len, outputEncoding?)`, `uuid()`
- `base64Encode(in)` / `base64Decode(in)` / `base64DecodeBytes(in)` / `base64UrlEncode(in)` / `base64UrlDecode(in)` / `hexEncode(in)` / `hexDecode(in)`

### `Host.codec`
- `gzipCompress(in)` / `gzipDecompress(in)` / `zlibCompress(in)` / `zlibDecompress(in)` / `deflateCompress(in)` / `deflateDecompress(in)` / `brotliDecompress(in)` -> `number[]`
- `decodeText(bin, encoding = "utf-8")` / `encodeText(str, encoding = "utf-8")` (`gbk`, `gb18030`, `big5`, `utf-8`)
- `urlEncode(str)` / `urlDecode(str)`

---

## 5. `Host.text`, `Host.cache`, `Host.storage`, `Host.session`, `Host.time`, `Host.runtime`, `Host.ws`

- **`Host.text`**: `extractJson(html, prefix?)`, `between(str, left, right)`, `resolveUrl(base, rel)`, `s2t(str)`, `t2s(str)`, `htmlUnescape(str)`, `stripHtml(html)`, `parseDelimitedSources(playFrom, playUrl)`
- **`Host.cache`** (in-memory, 256 keys / 8 MB): `get(key)`, `set(key, value, ttlSec = 300)`, `del(key)`
- **`Host.storage`** (requires `"storage"`): `get(key)`, `set(key, value)`, `del(key)`, `keys()` (per-plugin persistent disk JSON KV)
- **`Host.session`** (requires `"auth:session"`): `getCookieHeader(platformId?)`, `setCookieHeader(platformId, cookieHeader)`, `seedTransactionCookies(txId, cookies, scope?)`
- **`Host.time`**: `nowMillis()`, `sleep(ms)`
- **`Host.runtime`**: `inflateZlib(bytesOrBase64)`, `inflateGzip(bytesOrBase64)`, `decompressGzip(bytesOrBase64)`, `loadBuiltinScript(name)` (`"cloud"`, `"cloud:quark"`, `"cloud:uc"`)
- **`Host.ws`**: `open({ url, headers? }) -> Promise<{ id, onMessage, send, close }>`

---

## 6. `Host.cloud` (Cloud Drives & Share Resolvers)

Automatically widens default `home`/`detail`/`play` timeout to **20s** and enables concurrent chunk relay for items declaring `auth.slots: ["cloud:*"]` (full API + 3 runnable examples in [cloud-drive.md](cloud-drive.md)):

- **Share parsing & playback**: `extractShares(text)`, `await resolveShareSources(sharesOrText, opts?)`, `await playShare(playData, opts?)`
- **Provider registry & utilities**: `isLoggedIn(provider?)`, `listProviders()`, `registerProvider(name, client)`, `isVideoFile(file)`, `isSubtitleFile(file)`, `formatBytes(n)`, `matchSubtitles(baseName, subFiles, maxFolderWide?)`
- **Built-in clients**: `Host.cloud.quark`, `Host.cloud.uc` (`isLoggedIn`, `request`, `listFolder`, `listFoldersBatch`, `searchFiles`, `playFile`, `resolveShares`, `playShare`)

---

## 7. Core VOD Return Shapes & Error Handling

Kinovox calls `home({ config })`, `category({ categoryId, page, filters, config })`, `search({ keyword, page, config })`, `detail({ vodId, config })`, and `play({ vodId, sourceId, episodeId, playData, config })`. It does not use the legacy positional `detail(ids)` / `play(flag, id)` convention.

- `home`: `{ categories: [{ id, name }], featured: VodItem[] }`
- `category` and `search`: `{ items: VodItem[], page, hasMore }`
- `VodItem`: `{ vodId, title, poster?, remark? }`. Legacy `vod_id`, `vod_name`, or `list` is not the supported item contract.
- `detail`: `{ vodId, title, sources: [{ sourceId, name, episodes: [{ episodeId, name, index, playData }] }] }`
- `play`: `{ streams: [...] }` or shorthand `{ url, headers?, userAgent?, relay?, parse?, ttlSec?, expiresAt?, decryption? }`

A source is not usable until the first `featured` item passes through those exact calls and `playData` resolves to a playable URL.

- **`play()` (`SdkMediaPlayResult`)**:
  - `streams`: `[{ label, quality? (u32 number, never a string like "1080p"), codec?, url?, videoUrl?, audioUrl?, headers?, userAgent?, relay?: "auto"|"always"|"off", parse?, ttlSec?, expiresAt?, playerHints?, decryption?: { method: "cenc", key: "<32-char hex>" } }]` (use `videoUrl` + `audioUrl` for DASH; return `renewable: true` at result root for expirable cloud/signed links; use `decryption` for CENC MP4 streams without putting keys in URLs/headers)
  - `subtitles`: `[{ label, lang?, format?: "srt"|"ass"|"vtt", url?, body?, headers? }]`
  - `audioTracks`: `[{ label, lang?, url, headers? }]`
  - `skip`: `{ intro?: [startSec, endSec], outro?: [startSec, endSec], segments?: [{ start, end, kind }] }`
  - `danmakuTracks`: `[{ label, format?: "auto"|"bilibili_xml"|"dandanplay_json"|"dplayer_json", url?, headers?, comments? }]`
- **`proxy()` (`SdkProxyResponse`)**: `{ status?, contentType?, headers?, body?, bodyBase64?, bodyBytes?, upstreamUrl?, stripImageHeader?: boolean }`
- **Errors**: `throw Host.makeError(code, msg, context?)` or `Host.raise(code, msg, context?)` (see full 12-code `VodErrorCode` table in [debugging-and-packaging.md](debugging-and-packaging.md) and exact types in [assets/kinovox-sdk.d.ts](../assets/kinovox-sdk.d.ts))
