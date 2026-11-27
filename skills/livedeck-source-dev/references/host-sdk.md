# QuickJS Host SDK & Runtime Reference

LiveDeck embeds QuickJS (`rquickjs`) with strict resource bounds and synchronous `Host.*` bridges implemented in Rust (`src/plugin_runtime/host_bridge.rs`). See [assets/livedeck-sdk.d.ts](../assets/livedeck-sdk.d.ts) for complete TypeScript declarations.

## 1. Execution Quotas & Globals

| Resource / Feature | Limit / Behavior |
| :--- | :--- |
| Heap Memory | **32 MB** per runtime instance |
| Call Stack | **512 KB** max stack size |
| Execution Timeout | **8 seconds** (VOD) · **5 seconds** (multi-source search budget) · **30 seconds** (Live) |
| Worker Pool | Max **4** workers · **45 seconds** idle GC eviction |
| Bundle Size | Max **4 MB** single `.js` · **16 MB** `.zip` archive |
| Module Loading (`require`) | Synchronous CommonJS `require("./mod.js")`, strictly jailed inside ZIP root (4 MB file cap) |
| Cache (`Host.cache`) | Max **256** keys · **8 MB** aggregate value budget (process-memory LRU/TTL) |
| Available Web/JS Globals | `globalThis`, `window` (`=== globalThis`), `self`, `console` (`log`/`info`/`warn`/`error`/`debug`), `atob`, `btoa`, `TextEncoder`, `TextDecoder`, `URL`, `URLSearchParams` |
| **Unavailable** Globals | `fetch`, `XMLHttpRequest`, `setTimeout`, `setInterval`, `Promise` network I/O, `document`, `localStorage`, Node `fs`/`Buffer`/`process` |

---

## 2. `Host.capabilities` & `Host.runtime`

- **`Host.capabilities.has(name: string): boolean`** — check before using gated features (`"http"`, `"html"`, `"xml"`, `"crypto"`, `"codec"`, `"text"`, `"cache"`, `"storage"`, `"session"`, `"ws"`, `"zlib"`).
- **`Host.runtime`**:
  - `inflateZlib(base64Input: string): string` (returns Base64 of inflated bytes)
  - `deflateZlib(base64Input: string): string`
  - `gunzip(base64Input: string): string`
  - `sleepMs(ms: number): void` (bounded short pause for rate-limited retries)

---

## 3. `Host.http`

> **CRITICAL**: `options.timeout` is in **seconds** (e.g. `timeout: 6`), NOT milliseconds!

```ts
interface HttpRequestOptions {
  url: string;
  method?: "GET" | "POST" | "PUT" | "DELETE" | "HEAD";
  headers?: Record<string, string>;
  body?: string;
  bodyBase64?: string;
  timeout?: number;              // SECONDS
  followRedirects?: boolean;
  responseType?: "text" | "base64";
  charset?: string;              // e.g. "gbk", "gb18030", "utf-8"
}
```
Helpers:
- `Host.http.request(options) -> { status, url, headers, text, bodyBase64 }`
- `Host.http.get(url, options?)`
- `Host.http.post(url, body?, options?)`
- `Host.http.postJson(url, payloadObj, options?)` — automatically serializes `payloadObj` and sets `Content-Type: application/json`.
- `Host.http.postForm(url, formObj, options?)` — encodes `application/x-www-form-urlencoded`.

---

## 4. `Host.html` & `Host.xml`

Fast Rust HTML (`scraper`) and XML parsers — never write fragile giant regexes for DOM scraping:

- `Host.html.queryAll(html, cssSelector)` -> `Array<{ text: string; html: string; attrs: Record<string, string> }>`
- `Host.html.queryFirst(html, cssSelector)` -> `{ text, html, attrs } | null`
- `Host.html.text(html, cssSelector)` -> `string`
- `Host.html.texts(html, cssSelector)` -> `string[]`
- `Host.html.attr(html, cssSelector, attrName)` -> `string`
- `Host.html.attrs(html, cssSelector, attrName)` -> `string[]`
- `Host.xml.toJson(xmlStr)` -> parsed JSON value (`object` / `array`)

---

## 5. `Host.crypto` & `Host.codec`

### `Host.crypto`
- `md5Hex(str: string): string`
- `sha1Hex(str: string): string`
- `sha256Hex(str: string): string`
- `hmacSha256Hex(key: string, data: string): string`
- `hmacSha256Base64(key: string, data: string): string`
- `aesCbcEncryptBase64(plainText: string, key: string, iv: string): string`
- `aesCbcDecryptBase64(cipherBase64: string, key: string, iv: string): string`
- `aesEcbEncryptBase64(plainText: string, key: string): string`
- `aesEcbDecryptBase64(cipherBase64: string, key: string): string`
- `randomHex(byteLen: number): string`

### `Host.codec`
- `base64Encode(str: string): string` / `base64Decode(b64: string): string`
- `base64EncodeBytes(bytes: Uint8Array): string` / `base64DecodeBytes(b64: string): Uint8Array`
- `hexEncode(str: string): string` / `hexDecode(hex: string): string`
- `urlEncode(str: string): string` / `urlDecode(str: string): string`

---

## 6. `Host.text` (VOD & Scraper Helpers)

- `Host.text.extractJson(htmlOrScript: string, varName?: string): any | null` — safely extracts `var player_aaaa = {...}` or first balanced JSON object without regex backtracking!
- `Host.text.parseDelimitedSources(playFrom: string, playUrl: string): SdkVodPlaySource[]` — splits MacCMS `$$$` play sources and `#` / `$` episodes (`"线路1$$$线路2"`, `"第1集$url1#第2集$url2$$$..."`) directly into normalized `playSources`.
- `Host.text.cleanHtml(str: string): string` — strips tags & decodes HTML entities cleanly.
- `Host.text.regexFirst(input: string, pattern: string): string | null`
- `Host.text.regexAll(input: string, pattern: string): string[][]`

---

## 7. `Host.cache`, `Host.storage`, `Host.session` & `Host.time`

- **`Host.cache`** (volatile RAM cache, 256 keys / 8 MB cap):
  - `get(key: string): string | null`
  - `set(key: string, value: string, ttlSec?: number): void`
  - `delete(key: string): void`
  - `clear(): void`
- **`Host.storage`** (requires `"storage"` permission; persisted on disk per source ID):
  - `get(key: string): string | null`
  - `set(key: string, value: string): void`
  - `delete(key: string): void`
- **`Host.session`** (requires `"auth:session"` permission):
  - `getCookie(domainOrKey?: string): string | null`
  - `getAccount(): { uid?: string; name?: string; token?: string; cookies?: Record<string, string> } | null`
- **`Host.time`**:
  - `nowMs(): number`
  - `unix(): number` (integer seconds)
  - `isoNow(): string`

---

## 8. `Host.makeError` & `Host.raise`

Use structured errors so LiveDeck displays clear actionable feedback instead of opaque panics:
```javascript
// Standard codes: NETWORK_ERROR | TIMEOUT | INVALID_RESPONSE | PARSE_FAILED |
// NOT_FOUND | AUTH_FAILED | RATE_LIMITED | BLOCKED | UNSUPPORTED |
// PLUGIN_ERROR | PROXY_ERROR | INVALID_ARGUMENT
if (res.status === 401 || res.status === 403) {
  Host.raise("AUTH_FAILED", "Cookie expired; please re-login in Source Settings");
}
```
