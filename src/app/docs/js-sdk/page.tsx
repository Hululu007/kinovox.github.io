"use client";

import React, { useMemo, useState } from "react";
import { Cpu, Download, Search, ShieldCheck } from "lucide-react";
import { Callout } from "@/components/Callout";
import { CodeBlock } from "@/components/CodeBlock";
import { DocsShell, type TocHeading } from "@/components/DocsShell";
import { usePrefs } from "@/components/Providers";

interface ApiMethodRow {
  ns: string;
  sig: string;
  ret: string;
  zh: string;
  en: string;
}

const API_ROWS: ApiMethodRow[] = [
  // Globals
  { ns: "Global", sig: "require(specifier: string)", ret: "unknown", zh: "沙盒内相对路径 CommonJS 加载（./ 或 ../，限包目录 .js/.json，<=4MB）", en: "Jailed relative CommonJS loader (.js/.json inside package root)" },
  { ns: "Global", sig: "new URL(input, base?) / new URLSearchParams(init?)", ret: "URL / URLSearchParams", zh: "标准 URL 解析与查询串构造器", en: "Standard URL & URLSearchParams globals" },
  { ns: "Global", sig: "new TextEncoder() / new TextDecoder()", ret: "TextEncoder / TextDecoder", zh: "UTF-8 字符串与 Uint8Array 互转", en: "UTF-8 encode/decode helpers" },
  { ns: "Global", sig: "atob(b64) / btoa(str) / console.*", ret: "string / void", zh: "Base64 编解码与日志空桩", en: "atob/btoa helpers and console methods" },
  // Host.http
  { ns: "Host.http", sig: "Host.http.request(options: HostHttpRequestOptions)", ret: "Promise<HostHttpResponse>", zh: "通用 HTTP 请求（支持 params、json、form、bodyBase64、cookieJar、insecureTls、responseType）", en: "Full-featured HTTP client with params, json, form, cookieJar & responseType" },
  { ns: "Host.http", sig: "Host.http.get(url, options?)", ret: "Promise<HostHttpResponse>", zh: "GET 请求快捷方法", en: "HTTP GET shorthand" },
  { ns: "Host.http", sig: "Host.http.post(url, body?, options?)", ret: "Promise<HostHttpResponse>", zh: "POST 请求快捷方法（也可用 options.json 或 options.form）", en: "HTTP POST shorthand" },
  { ns: "Host.http", sig: "Host.http.head(url, options?)", ret: "Promise<HostHttpResponse>", zh: "HEAD 请求探测重定向与响应头", en: "HTTP HEAD shorthand" },
  { ns: "Host.http", sig: "Host.http.batch(requests, concurrency = 4)", ret: "Promise<HostHttpBatchItemResult[]>", zh: "原生多线程并发批量请求，返回 [{ ok, response?, error? }]", en: "Concurrent native HTTP batch execution" },
  // Host.html
  { ns: "Host.html", sig: "Host.html.select(html, selector)", ret: "DomNodeSnapshot | null", zh: "CSS 选择器匹配首个元素，返回 { tag, text, html, attrs }", en: "First element matching CSS selector" },
  { ns: "Host.html", sig: "Host.html.selectAll(html, selector)", ret: "DomNodeSnapshot[]", zh: "CSS 选择器匹配全部元素快照数组", en: "All elements matching CSS selector" },
  { ns: "Host.html", sig: "Host.html.selectTexts(html, selector)", ret: "string[]", zh: "提取所有匹配节点的去空白文本数组", en: "Trimmed text array for all matching nodes" },
  { ns: "Host.html", sig: "Host.html.selectAttrs(html, selector, attrName)", ret: "string[]", zh: "提取所有匹配节点的指定属性值（忽略大小写兜底）", en: "Attribute values for all matching nodes" },
  { ns: "Host.html", sig: "Host.html.text(html, selector) / attr(...) / rawHtml(...)", ret: "string / string | null", zh: "快捷提取首个匹配元素的文本、属性或内部 HTML", en: "Quick first-node text, attr, or raw HTML" },
  { ns: "Host.html", sig: "Host.html.xpath(html, expr) / xpathOne(...) / xpathNodes(...)", ret: "string[] / string | null / DomNodeSnapshot[]", zh: "原生 XPath 表达式求值（支持文本结果数组或节点快照）", en: "Native XPath string and node evaluation" },
  { ns: "Host.html", sig: "Host.html.pdfa(html, rule)", ret: "string[]", zh: "TVBox/drpy 风格分段 CSS 选择器列表（支持 &&）", en: "drpy-style stage CSS list selector" },
  { ns: "Host.html", sig: "Host.html.pdfh(html, rule)", ret: "string", zh: "drpy 风格规则取值（如 a&&href、span&&Text）", en: "drpy-style rule text/attribute extractor" },
  { ns: "Host.html", sig: "Host.html.pd(html, rule, baseUrl?)", ret: "string", zh: "pdfh 提取结果并自动按 baseUrl 解析为绝对 URL", en: "pdfh extractor with baseUrl resolution" },
  // Host.xml
  { ns: "Host.xml", sig: "Host.xml.select / selectAll / xpath / xpathOne / xpathNodes", ret: "DomNodeSnapshot / string", zh: "严格 XML 解析树上的 CSS / XPath 查询", en: "Strict XML DOM & XPath queries" },
  { ns: "Host.xml", sig: "Host.xml.toJson(xml)", ret: "Record<string, unknown>", zh: "将 XML 文档直接转为 JSON 对象", en: "Convert XML string directly into JSON object" },
  // Host.crypto
  { ns: "Host.crypto", sig: "Host.crypto.md5(input) / sha1 / sha256 / sha512(input)", ret: "string", zh: "计算小写十六进制摘要（sha1/256/512 支持 string 或二进制）", en: "Lowercase hex digests" },
  { ns: "Host.crypto", sig: "Host.crypto.hmac(algo, key, data)", ret: "string", zh: "支持 md5 | sha1 | sha256 | sha512 HMAC-Hex 签名", en: "HMAC hex signature (md5/sha1/sha256/sha512)" },
  { ns: "Host.crypto", sig: "Host.crypto.aesEncrypt(opts) / aesDecrypt(opts)", ret: "string", zh: "AES 加解密，mode: cbc|ecb|ctr|gcm，padding: pkcs7|pkcs5|zero|none", en: "AES cipher supporting cbc, ecb, ctr & gcm" },
  { ns: "Host.crypto", sig: "Host.crypto.desEncrypt / desDecrypt / tripleDesEncrypt / tripleDesDecrypt", ret: "string", zh: "DES / 3DES 加解密（cbc | ecb）", en: "DES & 3DES encryption/decryption" },
  { ns: "Host.crypto", sig: "Host.crypto.rsaEncrypt / rsaDecrypt / rsaPublicDecrypt", ret: "string", zh: "PEM 公私钥 RSA 加解密与公钥验签解密", en: "RSA PEM encryption, decryption & public decrypt" },
  { ns: "Host.crypto", sig: "Host.crypto.rc4(key, data, opts?)", ret: "string", zh: "RC4 流加密/解密（支持 utf8/base64/hex 输入输出）", en: "RC4 stream cipher" },
  { ns: "Host.crypto", sig: "Host.crypto.randomBytes(len, enc?) / uuid()", ret: "string | number[]", zh: "CSPRNG 随机字节与 UUID v4 生成", en: "CSPRNG random bytes and UUID v4" },
  { ns: "Host.crypto", sig: "Host.crypto.base64Encode / base64Decode / base64DecodeBytes", ret: "string / number[]", zh: "标准 Base64 编码、解码及字节数组解码", en: "Standard Base64 helpers" },
  { ns: "Host.crypto", sig: "Host.crypto.base64UrlEncode / base64UrlDecode / hexEncode / hexDecode", ret: "string | number[]", zh: "URL-safe Base64 与 Hex 编解码", en: "Base64Url & hex helpers" },
  // Host.codec
  { ns: "Host.codec", sig: "Host.codec.gzipCompress / gzipDecompress / zlib* / deflate*", ret: "number[]", zh: "Gzip / Zlib / Deflate 压缩与解压，返回字节数组", en: "Gzip, Zlib & Deflate compression/decompression" },
  { ns: "Host.codec", sig: "Host.codec.decodeText(input, encoding?) / encodeText(text, encoding?)", ret: "string / number[]", zh: "支持 gbk、gb18030、big5、utf-8 等编码互转", en: "Multi-charset text decode/encode (gbk, gb18030, big5, utf-8)" },
  { ns: "Host.codec", sig: "Host.codec.urlEncode(str) / urlDecode(str)", ret: "string", zh: "URL 百分号编码与解码", en: "URL percent encoding & decoding" },
  // Host.text
  { ns: "Host.text", sig: "Host.text.extractJson(html, prefix?)", ret: "string | null", zh: "从 HTML/JS 文本中按花括号配对提取首个完整 JSON 对象", en: "Extract balanced JSON literal after optional prefix" },
  { ns: "Host.text", sig: "Host.text.between(str, left, right)", ret: "string | null", zh: "截取左右边界字符串之间的子串", en: "Substring between left and right delimiters" },
  { ns: "Host.text", sig: "Host.text.resolveUrl(base, rel)", ret: "string", zh: "基于基准 URL 补全相对路径（含 // 协议继承）", en: "Resolve relative URL against base" },
  { ns: "Host.text", sig: "Host.text.s2t(str) / t2s(str)", ret: "string", zh: "内置 OpenCC 风格的简体↔繁体中文转换", en: "Simplified <-> Traditional Chinese conversion" },
  { ns: "Host.text", sig: "Host.text.parseDelimitedSources(playFrom, playUrl)", ret: "SdkVodPlaySource[]", zh: "一行代码把 $$$ / # / $ 分隔串解析为标准多线路剧集结构", en: "Parse $$$ / # / $ delimited source & episode strings" },
  // Host.cache / storage / session / time / ws / runtime / error
  { ns: "Host.cache", sig: "Host.cache.get(key) / set(key, val, ttlSec=300) / del(key)", ret: "T | null / void", zh: "进程内高频缓存（最多 256 条 / 8MB，适合缓存 Token/域名）", en: "In-memory TTL cache (256 entries / 8 MB cap)" },
  { ns: "Host.storage", sig: "Host.storage.get(key) / set(key, value)", ret: "T | null / void", zh: "按插件 ID 隔离的磁盘持久化 KV 存储", en: "Per-plugin persistent KV storage on disk" },
  { ns: "Host.session", sig: "Host.session.getCookieHeader(platformId?) / seedTransactionCookies(...)", ret: "string / void", zh: "读取平台保险库 Cookie 或写入登录事务 Cookie", en: "Read platform cookies or seed login transaction cookies" },
  { ns: "Host.time", sig: "Host.time.nowMillis() / sleep(ms)", ret: "number / void", zh: "毫秒时间戳与限流等待（受总超时预算控制）", en: "Current epoch ms and bounded sleep" },
  { ns: "Host.ws", sig: "Host.ws.open({ url, headers? }) -> { onMessage, send, close }", ret: "Promise<HostWsConnection>", zh: "受 SSRF 校验的原生 WebSocket 连接，用于直播/实时协议", en: "SSRF-guarded native WebSocket client" },
  { ns: "Host.runtime", sig: "Host.runtime.inflateZlib(in) / inflateGzip(in) / decompressGzip(in)", ret: "number[]", zh: "AngelLive 兼容的二进制解压入口（支持 Uint8Array / base64）", en: "AngelLive-compatible binary zlib/gzip decompression" },
  { ns: "Host", sig: "Host.makeError(code, msg, ctx?) / Host.raise(code, msg, ctx?)", ret: "Error / never", zh: "抛出结构化插件错误（供前端提示或上层重试判断）", en: "Structured plugin error constructors" },
];

const TOC: TocHeading[] = [
  { id: "sandbox", titleZh: "沙盒特性与硬限制", titleEn: "Sandbox & Hard Limits" },
  { id: "search", titleZh: "全量 Host.* API 速查", titleEn: "Host.* API Explorer" },
  { id: "http-details", titleZh: "Host.http 请求与响应细节", titleEn: "Host.http Details" },
  { id: "crypto-codec", titleZh: "加解密与转码示例", titleEn: "Crypto & Codec Examples" },
  { id: "exports", titleZh: "导出契约与 TS 类型", titleEn: "Plugin Export Contracts" },
];

export default function JsSdkDocsPage() {
  const { lang } = usePrefs();
  const [filter, setFilter] = useState("");
  const [nsFilter, setNsFilter] = useState("ALL");

  const namespaces = ["ALL", "Global", "Host.http", "Host.html", "Host.xml", "Host.crypto", "Host.codec", "Host.text", "Host.cache", "Host.storage", "Host.session", "Host.time", "Host.ws", "Host.runtime", "Host"];

  const filteredRows = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return API_ROWS.filter((row) => {
      if (nsFilter !== "ALL" && row.ns !== nsFilter) return false;
      if (!q) return true;
      return `${row.ns} ${row.sig} ${row.zh} ${row.en}`.toLowerCase().includes(q);
    });
  }, [filter, nsFilter]);

  return (
    <DocsShell toc={TOC}>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            QuickJS Runtime SDK
          </div>
          <a
            href="/sdk/livedeck-sdk.d.ts"
            download
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 font-mono text-xs font-medium text-[var(--ink)] transition hover:border-[var(--accent)]"
          >
            <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>livedeck-sdk.d.ts</span>
          </a>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
          {lang === "zh" ? "QuickJS 沙盒库与 Host.* 函数参考" : "QuickJS Sandbox & Host.* API Reference"}
        </h1>
        <p>
          {lang === "zh"
            ? "LiveDeck 使用静态编译进 Rust 核心的 QuickJS 引擎运行全部 script_js 与 AngelLive 扩展，不依赖 Node.js 或任何系统浏览器组件。以下是全部内置全局对象、Host.* 原生桥接函数以及硬性沙盒配额。"
            : "LiveDeck runs all script_js and live plugins in an embedded QuickJS sandbox compiled directly into Rust. Below is every global helper, Host.* namespace method, and runtime quota."}
        </p>
      </section>

      {/* Sandbox Limits */}
      <section id="sandbox" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "沙盒环境与资源限制" : "Sandbox Architecture & Limits"}
        </h2>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: lang === "zh" ? "单 Worker 堆上限" : "Heap Cap", value: "32 MB" },
            { label: lang === "zh" ? "调用栈上限" : "Stack Cap", value: "512 KB" },
            { label: lang === "zh" ? "单次脚本超时" : "Execution Timeout", value: "8s VOD / 30s Live" },
            { label: lang === "zh" ? "并发 Worker 池" : "Worker Pool", value: "4 Workers / 45s GC" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="text-[11px] font-medium text-[var(--ink-muted)]">{stat.label}</div>
              <div className="mt-1 font-mono text-sm font-bold text-[var(--ink)]">{stat.value}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs">
            <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
            <div>
              <div className="font-semibold text-[var(--ink)]">
                {lang === "zh" ? "模块与包体限制" : "Module & Bundle Limits"}
              </div>
              <div className="mt-1 text-[var(--ink-secondary)]">
                {lang === "zh"
                  ? "单文件 .js 上限 4 MB，ZIP 包上限 16 MB，require() 单个模块上限 4 MB 且仅限包内 .js/.json。"
                  : "4 MB max single script, 16 MB max ZIP, 4 MB max require() target restricted to package root."}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            <div>
              <div className="font-semibold text-[var(--ink)]">
                {lang === "zh" ? "SSRF 与内存缓存配额" : "SSRF & Cache Quotas"}
              </div>
              <div className="mt-1 text-[var(--ink-secondary)]">
                {lang === "zh"
                  ? "默认拦截内网/回环 IP 与重定向跳转；Host.cache 限 256 条 / 8 MB；Host.capabilities 可运行时探测全部原生能力。"
                  : "Private IPs & redirect hops blocked by default. Host.cache capped at 256 keys / 8 MB."}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive API Explorer */}
      <section id="search" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "全量 Host.* 函数速查表" : "Interactive Host.* API Explorer"}
        </h2>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={
                lang === "zh"
                  ? "输入关键字筛选函数，如 aes / pdfh / batch / gbk..."
                  : "Filter methods (e.g. aes, pdfh, batch, gbk)..."
              }
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2 pl-9 pr-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <select
            value={nsFilter}
            onChange={(e) => setNsFilter(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          >
            {namespaces.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--ink)]">
                <th className="px-3.5 py-2.5 font-semibold">Namespace</th>
                <th className="px-3.5 py-2.5 font-semibold">Signature</th>
                <th className="px-3.5 py-2.5 font-semibold">Return</th>
                <th className="px-3.5 py-2.5 font-semibold">
                  {lang === "zh" ? "说明" : "Description"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filteredRows.map((r) => (
                <tr key={r.ns + r.sig}>
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-mono font-semibold text-[var(--accent)]">
                    {r.ns}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono text-[var(--ink)]">{r.sig}</td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-emerald-600 dark:text-emerald-400">
                    {r.ret}
                  </td>
                  <td className="px-3.5 py-2.5 text-[var(--ink-secondary)]">
                    {lang === "zh" ? r.zh : r.en}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Host.http Details */}
      <section id="http-details" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "Host.http 请求参数与响应结构" : "Host.http Request & Response"}
        </h2>
        <CodeBlock
          language="ts"
          filename="http-example.ts"
          code={`// 1. 表单 / JSON 请求
const postRes = await Host.http.request({
  url: "https://api.example.com/v1/search",
  method: "POST",
  params: { client: "livedeck" },
  json: { keyword: "流浪地球", page: 1 },
  headers: { "X-Sign": Host.crypto.md5("secret") },
  timeout: 10
});
const data = postRes.json();

// 2. 多域名 / 分片并发请求（最多 4 并发）
const batchResults = await Host.http.batch([
  { url: "https://cdn1.example.com/feed.json" },
  { url: "https://cdn2.example.com/feed.json" }
], 2);

for (const item of batchResults) {
  if (item.ok && item.response) {
    console.log(item.response.status, item.response.finalUrl);
  }
}`}
        />
      </section>

      {/* Crypto & Codec Examples */}
      <section id="crypto-codec" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "加解密与字符集转码实用片段" : "Crypto & Codec Patterns"}
        </h2>
        <CodeBlock
          language="js"
          filename="crypto-codec.js"
          code={`// AES-128-CBC + PKCS7 解密并从 Base64 输出 UTF-8 明文
const plain = Host.crypto.aesDecrypt({
  data: encryptedBase64,
  dataEncoding: "base64",
  key: "1234567890abcdef",
  keyEncoding: "utf8",
  iv: "fedcba0987654321",
  ivEncoding: "utf8",
  mode: "cbc",
  padding: "pkcs7",
  outputEncoding: "utf8"
});

// 拉取 GBK/GB18030 老站 HTML 并转码
const gbkResp = await Host.http.get("https://legacy.example.com/", { responseType: "base64" });
const html = Host.codec.decodeText(Host.crypto.base64DecodeBytes(gbkResp.bodyBase64), "gb18030");

// Gzip 解压响应数据
const unzippedBytes = Host.codec.gzipDecompress(gbkResp.bodyBase64);
const jsonStr = Host.codec.decodeText(unzippedBytes, "utf-8");`}
        />
      </section>

      {/* Export Contracts */}
      <section id="exports" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "扩展入口导出契约" : "Plugin Export Contracts"}
        </h2>
        <Callout variant="info" title={lang === "zh" ? "VOD 与 Live 的不同全局变量" : "VOD vs Live Globals"}>
          <ul className="list-disc space-y-1 pl-4 text-xs sm:text-sm">
            <li>
              <strong className="text-[var(--ink)]">点播 / 点播弹幕插件 (Manifest script_js)</strong>：导出至{" "}
              <code className="font-mono">globalThis.LiveDeckVod</code>，方法包括{" "}
              <code className="font-mono">home</code>、<code className="font-mono">category</code>、
              <code className="font-mono">search</code>、<code className="font-mono">detail</code>、
              <code className="font-mono">play</code>、可选 <code className="font-mono">proxy</code> /{" "}
              <code className="font-mono">searchDanmaku</code> / <code className="font-mono">getDanmaku</code>。
            </li>
            <li>
              <strong className="text-[var(--ink)]">直播插件 (AngelLive 兼容)</strong>：导出至{" "}
              <code className="font-mono">globalThis.LiveParsePlugin</code>（或{" "}
              <code className="font-mono">module.exports</code>），方法包括{" "}
              <code className="font-mono">getHomeFeed</code>、<code className="font-mono">getCategories</code>、
              <code className="font-mono">getRooms</code>、<code className="font-mono">search</code>、
              <code className="font-mono">getRoomDetail</code>、<code className="font-mono">getPlayback</code>、
              <code className="font-mono">getLiveState</code>、<code className="font-mono">resolveShare</code>、
              <code className="font-mono">getDanmaku</code> 及可选 <code className="font-mono">plugin_js_v1</code> 会话生命周期函数。
            </li>
          </ul>
        </Callout>
      </section>
    </DocsShell>
  );
}
