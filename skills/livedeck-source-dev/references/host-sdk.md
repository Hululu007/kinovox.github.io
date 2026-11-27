# LiveDeck QuickJS `Host.*` SDK Reference

## Sandbox Limits & Globals
- Engine: QuickJS ES2023 inside Rust (`rquickjs`), **32 MB** heap, **512 KB** stack, **8s** VOD / **30s** Live timeout, **4** pooled workers (45s idle GC).
- Globals: `window = self = globalThis`, `console`, `atob`, `btoa`, `TextEncoder`, `TextDecoder`, `URL`, `URLSearchParams`, `require(spec)` (jailed `./` or `../` `.js`/`.json`, <=4 MB).

## `Host.capabilities`
Boolean / version flags: `loginTransaction`, `loginChallengeProtocol`, `credentialExposure`, `http`, `html`, `xml`, `crypto`, `des`, `rsa`, `codec`, `text`, `cache`, `require`, `runtime`, `danmaku`, `resolvers`, `localProxy`.

## `Host.http`
- `request(opts)` / `get(url, opts?)` / `post(url, body?, opts?)` / `head(url, opts?)` -> `Promise<HostHttpResponse>`
- `opts`: `{ url, method?, headers?, body?, bodyBase64?, params?, json?, form?, insecureTls?, timeout? (sec), followRedirects?, maxRedirects?, responseType?: "text"|"bytes"|"base64", cookieJar?, platformId?, authMode?: "platform_cookie"|"login_transaction", transactionId? }`
- `response`: `{ ok, status, statusCode, url, finalUrl, headers, setCookieHeaders, body, bodyText, bodyBase64, bytes?, json<T>() }`
- `batch(requests, concurrency = 4)` -> `Promise<Array<{ ok, response?, error? }>>`

## `Host.html` & `Host.xml`
- `DomNodeSnapshot`: `{ tag, text, html, attrs }`
- `Host.html`: `select(html, sel)`, `selectAll(html, sel)`, `selectTexts(html, sel)`, `selectAttrs(html, sel, attr)`, `text`, `attr`, `rawHtml`, `xpath(html, expr)`, `xpathOne`, `xpathNodes`, `pdfa(html, rule)`, `pdfh(html, rule)`, `pd(html, rule, baseUrl?)`
- `Host.xml`: `select`, `selectAll`, `xpath`, `xpathOne`, `xpathNodes`, `toJson(xml)`

## `Host.crypto`
- Hash/MAC: `md5(str)`, `sha1(bin)`, `sha256(bin)`, `sha512(bin)`, `hmac("md5"|"sha1"|"sha256"|"sha512", key, data)`
- Symmetric: `aesEncrypt(opts)`, `aesDecrypt(opts)` (`mode`: `cbc|ecb|ctr|gcm`, `padding`: `pkcs7|pkcs5|zero|none`), `desEncrypt`, `desDecrypt`, `tripleDesEncrypt`, `tripleDesDecrypt`, `rc4(key, data, opts?)`
- RSA PEM: `rsaEncrypt(opts)`, `rsaDecrypt(opts)`, `rsaPublicDecrypt(opts)`
- Encoding/Random: `randomBytes(len, enc?)`, `uuid()`, `base64Encode`, `base64Decode`, `base64DecodeBytes`, `base64UrlEncode`, `base64UrlDecode`, `hexEncode`, `hexDecode` (`ByteEncoding`: `"utf8"|"base64"|"base64url"|"hex"`)

## `Host.codec` & `Host.text`
- `Host.codec`: `gzipCompress/Decompress`, `zlibCompress/Decompress`, `deflateCompress/Decompress`, `decodeText(bin, enc?)`, `encodeText(str, enc?)` (`gbk`, `gb18030`, `big5`, `utf-8`), `urlEncode`, `urlDecode`
- `Host.text`: `extractJson(html, prefix?)`, `between(str, left, right)`, `resolveUrl(base, rel)`, `s2t(str)`, `t2s(str)`, `parseDelimitedSources(playFrom, playUrl)`

## State, Session, Time, WS, Runtime & Errors
- `Host.cache`: `get(k)`, `set(k, v, ttlSec=300)`, `del(k)` (256 entries / 8 MB max)
- `Host.storage`: `get(k)`, `set(k, v)` (per-plugin disk KV)
- `Host.session`: `getCookieHeader(platformId?)`, `seedTransactionCookies(txId, cookies, scope?)`
- `Host.time`: `nowMillis()`, `sleep(ms)`
- `Host.ws.open({ url, headers? })` -> `Promise<{ id, onMessage, send, close }>`
- `Host.runtime`: `inflateZlib(in)`, `inflateGzip(in)`, `decompressGzip(in)`
- `Host.makeError(code, msg, ctx?)` / `Host.raise(code, msg, ctx?)`
