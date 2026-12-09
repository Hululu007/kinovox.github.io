---
title: QuickJS Sandbox & Host.* SDK Reference
description: Complete QuickJS ES2023 quotas, globals, Host.capabilities, Host.http, Host.html, Host.xml, Host.crypto, Host.codec, Host.text, cache, storage, session, time & WebSockets.
---

Kinovox executes all `script_js` VOD/danmaku items and AngelLive live plugins inside an embedded **QuickJS (ES2023)** runtime compiled statically into Rust (`rquickjs`).

Download the TypeScript definitions: [`kinovox-sdk.d.ts`](/sdk/kinovox-sdk.d.ts).

## 1. Sandbox Quotas, Globals & AngelLive Compatibility

- **Heap cap**: `64 MB` per worker; **Stack cap**: `512 KB`
- **Timeouts**: `8s` per VOD call (`20s` for `cloud:*` sources, `5s` per-source search budget), `30s` per Live call
- **Worker pool**: Max `12` concurrent workers globally (`3` per plugin), evicted after `45s` idle
- **Package bounds**: `4 MB` max single `.js`, `64 MB` max extracted `.zip` (`512` files), `4 MB` max `require("./...")` file
- **Globals**: `window = self = globalThis`, `console`, `atob`, `btoa`, `TextEncoder`, `TextDecoder`, `URL`, `URLSearchParams`, jailed `require(specifier)`, and `Host.capabilities`

> [!IMPORTANT]
> **Downward Compatibility (Superset)**: Kinovox's Live JS sandbox is **fully backward-compatible with upstream AngelLive plugins** (existing AngelLive bundles run unmodified in Kinovox). Conversely, plugins that directly depend on Kinovox-only extensions without feature-detection fallbacks will **not** run on upstream AngelLive.

| Capability Tier | Compatibility Scope | Included APIs |
| :--- | :--- | :--- |
| **AngelLive Baseline** | Portable across **AngelLive & Kinovox** | `Host.http.request` (including `{ platformId, authMode, transactionId, request }` auth envelope), `Host.session.getCookieHeader` / `seedTransactionCookies`, `Host.runtime.inflateZlib` / `inflateGzip` / `decompressGzip`, `Host.makeError` / `Host.raise`, `console.*`, and standard ES globals |
| **Kinovox Superset** | **Kinovox only** | `Host.capabilities`, `Host.http.get/post/put/patch/delete/head/batch`, `res.header()` / `multipart` / `brotli`, `Host.html`, `Host.xml`, `Host.crypto`, `Host.codec`, `Host.text`, `Host.cache`, `Host.storage`, `Host.session.setCookieHeader`, `Host.cloud`, `Host.runtime.loadBuiltinScript`, `Host.ws`, `Host.time`, sandboxed `require("./...")` |

If your live plugin targets both Kinovox and upstream AngelLive, gate Kinovox-only extensions behind `Host.capabilities` with a JS fallback:

```js
const hasKinovoxCrypto = !!(Host.capabilities && Host.capabilities.crypto);
// Use Host.crypto.* when true; otherwise fall back to pure JS helpers.
```

## 2. `Host.http`

- `Host.http.request(options)`, `get(url, opts?)`, `post(url, body?, opts?)`, `put(url, body?, opts?)`, `patch(url, body?, opts?)`, `delete(url, opts?)`, `head(url, opts?)`
- `Host.http.batch(requests, concurrency = 4)` -> `Promise<Array<{ ok, response?, error? }>>`
- Options: `{ url, method?, headers?, params?, body?, bodyBase64?, json?, form?, multipart?, timeout? (seconds), followRedirects?, maxRedirects?, insecureTls?, responseType?: "text"|"bytes"|"base64", cookieJar?, platformId?, authMode?: "platform_cookie"|"login_transaction", transactionId?, channel?: "auto"|"native"|"ureq", headersPreset?: "browser"|"raw" }` (`method` supports `GET|POST|HEAD|PUT|PATCH|DELETE|PROPFIND|OPTIONS|MKCOL`; `brotli` & `gzip` responses decoded transparently)
- Response: `{ ok, status, statusCode, url, finalUrl, headers, setCookieHeaders, body, bodyText, bodyBase64, bytes?, json<T>(), header(name) }` (`res.header("Content-Type")` is case-insensitive)
- **Anti-bot Transport & Challenge Handling**: Under the default `channel: "auto"`, requests automatically upgrade from `ureq` to the OS-native TLS stack (`libcurl` on Windows/Linux, `NSURLSession` on macOS/iOS, `HttpURLConnection` on Android) with 30-minute per-host affinity, and automatically trigger a single-flight embedded WebView prompt for Cloudflare 5s JS / Turnstile challenges. Captured `cf_clearance` + `User-Agent` stay isolated in local `cache/http_clearance.json` (30m TTL, proxy-scoped, never synced via WebDAV). Override in debugging via `KINOVOX_HTTP_PROXY` (loopback excluded) and `KINOVOX_HTTP_BACKEND=auto|native|ureq`.

## 3. `Host.html` & `Host.xml`

Nodes return `DomNodeSnapshot`: `{ tag, text, html, attrs }`.

- **CSS**: `select(html, sel)`, `selectAll(html, sel)`, `selectTexts`, `selectAttrs`, `text`, `attr`, `rawHtml`
- **XPath**: `xpath(html, expr)`, `xpathOne`, `xpathNodes`
- **drpy Rules**: `pdfa(html, rule)`, `pdfh(html, rule)`, `pd(html, rule, baseUrl?)` (`&&` chaining, `Text`, `Html`, attributes)
- **XML**: `Host.xml.select / selectAll / xpath / xpathOne / xpathNodes / toJson(xml)`

## 4. `Host.crypto`

- **Digests & HMAC**: `md5`, `sha1`, `sha256`, `sha512`, `hmac("md5"|"sha1"|"sha256"|"sha512", key, data)`
- **Symmetric**: `aesEncrypt` / `aesDecrypt` (`cbc|ecb|ctr|gcm|cfb|cfb8|ofb`, `pkcs7|pkcs5|zero|none`, optional `aad`), `sm4Encrypt` / `sm4Decrypt` (`cbc|ecb|ctr|cfb|ofb`), `desEncrypt` / `desDecrypt`, `tripleDesEncrypt` / `tripleDesDecrypt`, `rc4`
- **RSA & KDF**: `rsaEncrypt` / `rsaDecrypt` (`pkcs1` or `"oaep" | "oaep-sha256" | "oaep-sha1"`), `rsaPublicDecrypt`, `rsaSign` / `rsaVerify` (`sha256|sha1|sha512|md5`), `pbkdf2({ password, salt, iterations, keyLen, algo })`
- **Encoding & Random**: `randomBytes(len, enc?)`, `uuid()`, `base64Encode`, `base64Decode`, `base64DecodeBytes`, `base64UrlEncode`, `base64UrlDecode`, `hexEncode`, `hexDecode`

## 5. `Host.codec` & `Host.text`

- **Compression & Charset**: `gzipCompress/Decompress`, `zlibCompress/Decompress`, `deflateCompress/Decompress`, `brotliDecompress`, `decodeText(bin, enc?)`, `encodeText(str, enc?)` (`gbk`, `gb18030`, `big5`, `utf-8`), `urlEncode`, `urlDecode`
- **Text Helpers**: `extractJson(html, prefix?)`, `between(str, left, right)`, `resolveUrl(base, rel)`, `s2t(str)`, `t2s(str)`, `htmlUnescape(str)`, `stripHtml(html)`, `parseDelimitedSources(playFrom, playUrl)`

## 6. `Host.cache`, `Host.storage`, `Host.session`, `Host.time`, `Host.ws`, `Host.runtime`

- `Host.cache`: `get(k)`, `set(k, v, ttlSec=300)`, `del(k)` (in-memory, max `256` keys / `8 MB`)
- `Host.storage`: `get(k)`, `set(k, v)`, `del(k)`, `keys()` (per-plugin persistent disk KV)
- `Host.session`: `getCookieHeader(platformId?)`, `setCookieHeader(platformId, cookieHeader)`, `seedTransactionCookies(txId, cookies, scope?)`
- `Host.cloud`: built-in cloud-drive SDK (`extractShares(text)`, `resolveShareSources(sharesOrText)`, `playShare(playData)`, `isLoggedIn(provider?)`, `listProviders()`, `registerProvider(name, client)`, `quark` / `uc` clients with `listFolder` / `listFoldersBatch` / `searchFiles` / `playFile` / `request`, and helpers `isVideoFile` / `isSubtitleFile` / `formatBytes` / `matchSubtitles`)
- `Host.time`: `nowMillis()`, `sleep(ms)`
- `Host.ws`: `open({ url, headers? })` -> `Promise<{ id, onMessage, send, close }>`
- `Host.runtime`: `inflateZlib(in)`, `inflateGzip(in)`, `decompressGzip(in)`, `loadBuiltinScript("cloud" | "cloud:quark" | "cloud:uc")`
- Errors & Logging: `Host.makeError(code, msg, ctx?)` / `Host.raise(code, msg, ctx?)`; `console.*` + unhandled JS stacks auto-write to `<data_dir>/cache/diagnostic.log` (single file, `10 MB` cap, overwritten on launch, clearable via Local Cache)
