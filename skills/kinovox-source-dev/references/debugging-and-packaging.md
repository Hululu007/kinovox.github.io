# Debugging, Error Codes & Packaging Reference

Always-on diagnostics, SSRF local mock testing, complete `VodErrorCode` triage, and `.zip` bundle packaging rules.

## 1. Always-On `diagnostic.log` & Default OS Paths

Kinovox writes `console.log / info / warn / error / debug`, uncaught QuickJS stack traces, and failed HTTP requests (`>= 400` or timeouts) automatically to a single bounded file: `<data_dir>/cache/diagnostic.log`.

### Default `<data_dir>/cache/diagnostic.log` Locations

| OS | Resolved Path |
| :--- | :--- |
| **Windows** | `%LOCALAPPDATA%\Kinovox\cache\diagnostic.log` |
| **macOS / Linux** | `$XDG_DATA_HOME/kinovox/cache/diagnostic.log` (or `~/.kinovox/cache/diagnostic.log` if `XDG_DATA_HOME` is unset) |
| **Android** | `<app filesDir>/kinovox/cache/diagnostic.log` (typically `/data/user/0/<package>/files/kinovox/cache/diagnostic.log`) |

### Log Behavior & Format
- **Session cap**: **10 MiB** hard limit per session, **overwritten on every app launch**.
- **Per-entry cap**: **1024 B** for `INFO`/`DEBUG` (`console.log/info/debug`); **4096 B** for `WARN`/`ERROR` (`console.warn/error`).
- **Sensitive query redaction**: Tokens/passwords/keys in URLs are automatically redacted before writing.
- **Line format**: `[YYYY-MM-DD HH:MM:SS.mmmZ] [LEVEL] [scope] message`
  - Common host scopes: `kinovox`, `manifest`, `subscription`, `vod`, `danmaku`, `http`, plus plugin IDs (`plugin:<id>`).
- **In-app access**: **Settings -> General -> Cache & Storage** (**设置 -> 通用 -> 缓存与存储**) provides one-click **Open / Copy Path** and **Clear Cache** (which cleanly releases the file handle).

---

## 2. Complete `VodErrorCode` Troubleshooting Table

| Error Code | Retryable | Root Cause & Recommended Fix |
| :--- | :---: | :--- |
| `INVALID_MANIFEST` | No | Missing required field or invalid JSON/enum in `kinovox.manifest/v1` or ZIP `manifest.json`; validate against `assets/kinovox.manifest.v1.schema.json` |
| `UNSUPPORTED_DRIVER` | No | Unsupported `driver` or `minAppVersion` exceeds running Kinovox version |
| `NETWORK_ERROR` | Yes | DNS failure, TLS error, upstream HTTP >= 500, or all `mirrors[]` failed |
| `TIMEOUT` | Yes | Upstream HTTP request exceeded `timeout` (or search exceeded the **5s** aggregate search budget); switch `options.timeout` from ms to **seconds** or use `Host.http.batch()` |
| `CANCELLED` | No | User switched source/page/search query and host cancelled in-flight request |
| `RATE_LIMITED` | Yes | Upstream returned HTTP 429 or local `rateLimit` throttled requests |
| `AUTH_REQUIRED` | No | Site or `cloud:*` slot requires login/cookies/API secret (`configSchema` `required: true`) |
| `BLOCKED_BY_SECURITY` | No | SSRF blocked loopback/RFC1918 IP (including 30x redirect target), path traversal `..`, or unknown string in `requiredPermissions` |
| `PARSE_ERROR` | No | Upstream returned invalid JSON/XML or script returned zero usable streams (`streams: []`) |
| `NOT_FOUND` | No | VOD/category/episode missing, or item has `meta.nsfw: true` while NSFW display is turned off in Settings |
| `SCRIPT_ERROR` | No | Uncaught JS exception, out-of-bounds `require()`, missing `KinovoxVod`/`LiveParsePlugin`, or malformed return shape (check `diagnostic.log`) |
| `SCRIPT_TIMEOUT` | Yes | QuickJS call exceeded timeout (**8s** VOD / **20s** `cloud:*` VOD / **30s** Live); never leave unresolved promises |

---

## 3. Local Mock Debugging & SSRF Workflow

1. **Why `127.0.0.1` / LAN fails by default**: QuickJS enforces fail-closed SSRF checks (`SsrfPolicy::BlockPrivate`) covering loopback (`127.0.0.0/8`, `::1`), RFC1918 private IPs (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), link-local (`169.254.0.0/16`), and HTTP redirect hops into private networks.
2. **Allow local mock server per manifest**: Open **Extension Management -> Subscriptions**, enable **Allow Private Network** (`localState.allowPrivateNet = true`) on your test manifest, and re-test.
3. **Never test untrusted URLs against personal data**: Override `LOCALAPPDATA` (Windows) or `XDG_DATA_HOME` (macOS/Linux) when scripting automated sandbox GUI runs so your personal config, history, and `cloud:*` sessions stay untouched.
4. **TLS Testing**: Manifest `network.insecureTls: true` is ignored unless the user explicitly enables insecure TLS per item in Extension Management.

## 3.5 Source Availability Verification (`kinovox-verify`)

Run both offline contract/QuickJS preflight (`--lint-only`) and real end-to-end Kinovox playback verification before calling a source usable. HTTP 200 alone is not a pass.

- **Where to get it**: [`src/bin/kinovox-verify.rs`](https://github.com/kinovox/kinovox/blob/main/src/bin/kinovox-verify.rs) lives in the main Rust repository `https://github.com/kinovox/kinovox`. It runs the exact same Rust `manifest` / `QuickJS` / native TLS (`libcurl` / `NSURLSession`) / `VodRelayServer` / WebView challenge pipeline as Kinovox desktop, plus built-in offline QuickJS syntax, export signature, `plugin_proxy://`, `RelayMode`, and `timeout` unit checks:

```bash
# 0. Clone the main Kinovox repository and build kinovox-verify once:
git clone --depth 1 https://github.com/kinovox/kinovox.git
cd kinovox
cargo build --release --bin kinovox-verify

# 1. Fast offline preflight (QuickJS syntax + KinovoxVod contract/signature + manifest schema, no network):
cargo run --release --bin kinovox-verify -- --script path/to/scripts --lint-only
cargo run --release --bin kinovox-verify -- --manifest path/to/manifest.json --lint-only

# 2. Verify a single local JS script end-to-end (home -> detail -> play -> VodRelayServer HLS segment & poster probe):
cargo run --release --bin kinovox-verify -- --script path/to/source.js --probe-stream

# 3. Verify selected manifest items with an explicit proxy and JSON output (inherits operator proxy; never hardcode a port):
cargo run --release --bin kinovox-verify -- --manifest path/to/manifest.json --only site-js --proxy http://127.0.0.1:<port> --probe-stream --json-out report.json

# 4. Interactive Cloudflare 5s / Turnstile challenge solving on desktop (Windows / macOS / Linux), or reuse Kinovox desktop cache:
cargo run --release --bin kinovox-verify -- --manifest path/to/manifest.json --only cf-site --webview --probe-stream
cargo run --release --bin kinovox-verify -- --manifest path/to/manifest.json --only cf-site --use-local-clearance --probe-stream
```

- **Exit codes & status classification**:
  - `0` (`ok`): `home` → `detail` → `play` (and `--probe-stream` if set) succeeded cleanly.
  - `2` (`needs_webview_challenge`): Headless run accurately hit a Cloudflare 5s JS / Turnstile wall (`challengedUrls` reported, distinct from dead `403`). Re-run with `--webview` (desktop) or `--use-local-clearance`.
  - `1` (`failed`): Script syntax/contract error, HTTP/TLS failure, zero streams, or stream/segment probe failure (includes `diagnostic.log` tail).
- Default CLI runs are **isolated** in a temporary directory and do not read or mutate the desktop app's `cache/http_clearance.json` unless `--use-local-clearance` is explicitly passed. Never call legacy `detail(ids)` or `play(flag, id)`, and classify endpoints strictly as `direct`, `proxy-only`, or `dead`.

---

## 4. Packaging & Verifying `.zip` Bundles

### Directory Layout Requirements
- **Live (`angellive_zip`)**: `manifest.json` MUST be at the **archive root** (not inside an extra outer folder), alongside `entry` (`index.js`), optional `danmaku.js` (`plugin_js_v1`), and local modules/icons.
  - Set `"apiVersion": 1`.
  - **Never** prefix `pluginId` with `"playlist:"`.
- **VOD Multi-Module (`script_js`, `source.format: "zip"`)**: Include `entry` (default `"index.js"`) at the archive root; `require("./lib/helper.js")` and `require("./data/rules.json")` resolve strictly inside the extracted package root (`.js` / `.json` only).
- **Hard Size Limits**: Single `.js` <= **4 MB**; `.zip` archive <= **64 MB** extracted and <= **512 files**; manifest <= **4 MB**.

### Packaging & SHA-256 Commands

If the manifest specifies `source.sha256`, compute the exact SHA-256 hex digest of the final `.zip` (or raw `.js`) before publishing:

**macOS / Linux (`zip` + `sha256sum` / `shasum`)**:
```bash
cd my-plugin-dir
zip -r ../my-plugin-1.0.0.zip manifest.json index.js danmaku.js lib/ assets/
sha256sum ../my-plugin-1.0.0.zip
# macOS alternative: shasum -a 256 ../my-plugin-1.0.0.zip
```

**Windows PowerShell (`Compress-Archive` + `Get-FileHash`)**:
```powershell
Set-Location my-plugin-dir
Compress-Archive -Path manifest.json,index.js,danmaku.js,lib,assets -DestinationPath ..\my-plugin-1.0.0.zip -Force
(Get-FileHash ..\my-plugin-1.0.0.zip -Algorithm SHA256).Hash.ToLowerInvariant()
```

### Pre-Publish Checklist
- Root `id` and every `item.id` match `^[a-z0-9][a-z0-9._-]{1,63}$` (2–64 lowercase ASCII chars).
- `requiredPermissions` uses only valid enum values (`network:public`, `network:lan`, `storage`, `auth:session`, `local_proxy`).
- Zero Node/Browser globals (`fetch`, `document`, `crypto-js`, `axios`, `cheerio`).
- Every `Host.http` `timeout` is in **seconds** (not ms); manifest `timeoutMs` is in **milliseconds**.
- Every secret/token config uses `type: "secret"` in `configSchema` (never hardcoded into public manifests).
- `source.sha256` (if set) matches the exact compressed artifact bytes.
