"use client";

import React, { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { Callout } from "@/components/Callout";
import { CodeBlock } from "@/components/CodeBlock";
import { DocsShell, type TocHeading } from "@/components/DocsShell";
import { usePrefs } from "@/components/Providers";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ApiMethodRow {
  ns: string;
  sig: string;
  ret: string;
  zh: string;
  en: string;
}

const API_ROWS: ApiMethodRow[] = [
  { ns: "Global", sig: "require(specifier: string)", ret: "unknown", zh: "沙盒内相对路径 CommonJS 加载（./ 或 ../，限包目录 .js/.json，<=4MB）", en: "Jailed relative CommonJS loader (.js/.json inside package root)" },
  { ns: "Global", sig: "new URL(input, base?) / new URLSearchParams(init?)", ret: "URL / URLSearchParams", zh: "标准 URL 解析与查询串构造器", en: "Standard URL & URLSearchParams globals" },
  { ns: "Global", sig: "new TextEncoder() / new TextDecoder()", ret: "TextEncoder / TextDecoder", zh: "UTF-8 字符串与 Uint8Array 互转", en: "UTF-8 encode/decode helpers" },
  { ns: "Global", sig: "atob(b64) / btoa(str) / console.*", ret: "string / void", zh: "Base64 编解码与日志空桩（同时挂载 window = self = globalThis）", en: "atob/btoa helpers and console stubs (window=self=globalThis)" },
  { ns: "Host.capabilities", sig: "Host.capabilities", ret: "HostCapabilities", zh: "运行时能力探测标志位（http, html, xml, crypto, des, rsa, codec, text, cache, require, runtime, danmaku, resolvers, localProxy 等）", en: "Runtime capability flags" },
  { ns: "Host.http", sig: "Host.http.request(options: HostHttpRequestOptions)", ret: "Promise<HostHttpResponse>", zh: "全能 HTTP 客户端（params/json/form/bodyBase64/cookieJar/insecureTls/responseType/authMode）", en: "Full HTTP client supporting params, json, form, cookieJar & responseType" },
  { ns: "Host.http", sig: "Host.http.get(url, options?)", ret: "Promise<HostHttpResponse>", zh: "GET 请求快捷方法", en: "HTTP GET shorthand" },
  { ns: "Host.http", sig: "Host.http.post(url, body?, options?)", ret: "Promise<HostHttpResponse>", zh: "POST 请求快捷方法（也可用 options.json / options.form）", en: "HTTP POST shorthand" },
  { ns: "Host.http", sig: "Host.http.head(url, options?)", ret: "Promise<HostHttpResponse>", zh: "HEAD 请求探测重定向与响应头", en: "HTTP HEAD shorthand" },
  { ns: "Host.http", sig: "Host.http.batch(requests, concurrency = 4)", ret: "Promise<HostHttpBatchItemResult[]>", zh: "原生多线程并发批量请求，返回 [{ ok, response?, error? }]", en: "Concurrent native HTTP batch execution" },
  { ns: "Host.html", sig: "Host.html.select(html, selector)", ret: "DomNodeSnapshot | null", zh: "CSS 选择器匹配首个元素，返回 { tag, text, html, attrs }", en: "First element matching CSS selector" },
  { ns: "Host.html", sig: "Host.html.selectAll(html, selector)", ret: "DomNodeSnapshot[]", zh: "CSS 选择器匹配全部元素快照数组", en: "All elements matching CSS selector" },
  { ns: "Host.html", sig: "Host.html.selectTexts(html, selector)", ret: "string[]", zh: "提取所有匹配节点的去空白文本数组", en: "Trimmed text array for all matching nodes" },
  { ns: "Host.html", sig: "Host.html.selectAttrs(html, selector, attrName)", ret: "string[]", zh: "提取所有匹配节点的指定属性值（忽略大小写兜底）", en: "Attribute values for all matching nodes" },
  { ns: "Host.html", sig: "Host.html.text / attr / rawHtml(html, selector, ...)", ret: "string / string | null", zh: "快捷提取首个匹配元素的文本、属性或内部 HTML", en: "Quick first-node text, attr, or raw HTML" },
  { ns: "Host.html", sig: "Host.html.xpath / xpathOne / xpathNodes(html, expr)", ret: "string[] / string | null / DomNodeSnapshot[]", zh: "原生 XPath 表达式求值", en: "Native XPath evaluation" },
  { ns: "Host.html", sig: "Host.html.pdfa(html, rule) / pdfh(html, rule) / pd(html, rule, base?)", ret: "string[] / string", zh: "drpy 风格选择器（支持 && 链式、Text/Html/@attr 与 URL 绝对化）", en: "drpy-style stage CSS rules (pdfa, pdfh, pd)" },
  { ns: "Host.xml", sig: "Host.xml.select / selectAll / xpath / xpathOne / xpathNodes", ret: "DomNodeSnapshot / string", zh: "严格 XML 解析树上的 CSS / XPath 查询", en: "Strict XML DOM & XPath queries" },
  { ns: "Host.xml", sig: "Host.xml.toJson(xml)", ret: "Record<string, unknown>", zh: "将 XML 文档直接转为 JSON 对象", en: "Convert XML string directly into JSON object" },
  { ns: "Host.crypto", sig: "Host.crypto.md5 / sha1 / sha256 / sha512(input)", ret: "string", zh: "小写 Hex 摘要（sha1/256/512 支持 string/ArrayBuffer/Uint8Array/number[]）", en: "Lowercase hex digests" },
  { ns: "Host.crypto", sig: "Host.crypto.hmac(algo, key, data)", ret: "string", zh: "支持 md5 | sha1 | sha256 | sha512 HMAC-Hex 签名", en: "HMAC hex signature" },
  { ns: "Host.crypto", sig: "Host.crypto.aesEncrypt(opts) / aesDecrypt(opts)", ret: "string", zh: "AES（cbc | ecb | ctr | gcm，padding: pkcs7 | pkcs5 | zero | none）", en: "AES cipher (cbc/ecb/ctr/gcm)" },
  { ns: "Host.crypto", sig: "Host.crypto.desEncrypt / desDecrypt / tripleDesEncrypt / tripleDesDecrypt", ret: "string", zh: "DES / 3DES 加解密（cbc | ecb）", en: "DES & 3DES encryption/decryption" },
  { ns: "Host.crypto", sig: "Host.crypto.rsaEncrypt / rsaDecrypt / rsaPublicDecrypt", ret: "string", zh: "PEM 公私钥 RSA 加解密与公钥解密", en: "RSA PEM encryption/decryption" },
  { ns: "Host.crypto", sig: "Host.crypto.rc4(key, data, opts?)", ret: "string", zh: "RC4 流加密/解密（支持 utf8/base64/hex 输入输出）", en: "RC4 stream cipher" },
  { ns: "Host.crypto", sig: "Host.crypto.randomBytes(len, enc?) / uuid()", ret: "string | number[]", zh: "CSPRNG 随机字节与 UUID v4 生成", en: "CSPRNG random bytes and UUID v4" },
  { ns: "Host.crypto", sig: "Host.crypto.base64Encode / base64Decode / base64DecodeBytes", ret: "string / number[]", zh: "标准 Base64 编码、解码及字节数组解码", en: "Standard Base64 helpers" },
  { ns: "Host.crypto", sig: "Host.crypto.base64UrlEncode / base64UrlDecode / hexEncode / hexDecode", ret: "string | number[]", zh: "URL-safe Base64 与 Hex 编解码", en: "Base64Url & hex helpers" },
  { ns: "Host.codec", sig: "Host.codec.gzipCompress / gzipDecompress / zlib* / deflate*", ret: "number[]", zh: "Gzip / Zlib / Deflate 压缩与解压，返回字节数组", en: "Gzip, Zlib & Deflate compression" },
  { ns: "Host.codec", sig: "Host.codec.decodeText(input, encoding?) / encodeText(text, encoding?)", ret: "string / number[]", zh: "支持 gbk、gb18030、big5、utf-8 等编码互转", en: "Multi-charset text decode/encode (gbk, gb18030, big5)" },
  { ns: "Host.codec", sig: "Host.codec.urlEncode(str) / urlDecode(str)", ret: "string", zh: "URL 百分号编码与解码", en: "URL percent encoding/decoding" },
  { ns: "Host.text", sig: "Host.text.extractJson(html, prefix?)", ret: "string | null", zh: "从 HTML/JS 文本中按花括号配对提取首个完整 JSON 对象", en: "Extract balanced JSON literal after optional prefix" },
  { ns: "Host.text", sig: "Host.text.between(str, left, right)", ret: "string | null", zh: "截取左右边界字符串之间的子串", en: "Substring between delimiters" },
  { ns: "Host.text", sig: "Host.text.resolveUrl(base, rel)", ret: "string", zh: "基于基准 URL 补全相对路径（含 // 协议继承）", en: "Resolve relative URL against base" },
  { ns: "Host.text", sig: "Host.text.s2t(str) / t2s(str)", ret: "string", zh: "内置 OpenCC 风格的简体↔繁体中文转换", en: "Simplified <-> Traditional Chinese conversion" },
  { ns: "Host.text", sig: "Host.text.parseDelimitedSources(playFrom, playUrl)", ret: "SdkVodPlaySource[]", zh: "将 $$$ / # / $ 分隔串直接解析为标准多线路剧集数组", en: "Parse $$$ / # / $ delimited episode strings" },
  { ns: "Host.cache", sig: "Host.cache.get(key) / set(key, val, ttlSec=300) / del(key)", ret: "T | null / void", zh: "进程内高频缓存（最多 256 条 / 8MB）", en: "In-memory TTL cache (256 keys / 8 MB)" },
  { ns: "Host.storage", sig: "Host.storage.get(key) / set(key, value)", ret: "T | null / void", zh: "按插件 ID 隔离的磁盘持久化 KV 存储", en: "Per-plugin persistent KV storage" },
  { ns: "Host.session", sig: "Host.session.getCookieHeader(platformId?) / seedTransactionCookies(...)", ret: "string / void", zh: "读取平台 Cookie 保险库或注入登录事务 Cookie", en: "Read platform cookies or seed transaction cookies" },
  { ns: "Host.time", sig: "Host.time.nowMillis() / sleep(ms)", ret: "number / void", zh: "毫秒时间戳与受预算控制等待", en: "Epoch ms and bounded sleep" },
  { ns: "Host.ws", sig: "Host.ws.open({ url, headers? }) -> { onMessage, send, close }", ret: "Promise<HostWsConnection>", zh: "受 SSRF 校验的原生 WebSocket 客户端", en: "SSRF-guarded native WebSocket client" },
  { ns: "Host.runtime", sig: "Host.runtime.inflateZlib(in) / inflateGzip(in) / decompressGzip(in)", ret: "number[]", zh: "AngelLive 兼容的二进制 zlib/gzip 解压入口", en: "AngelLive binary zlib/gzip decompression" },
  { ns: "Host", sig: "Host.makeError(code, msg, ctx?) / Host.raise(code, msg, ctx?)", ret: "Error / never", zh: "抛出结构化插件错误供宿主捕捉提示", en: "Structured plugin errors" },
];

const TOC: TocHeading[] = [
  { id: "sandbox", titleZh: "1. 沙盒运行环境与配额", titleEn: "1. Sandbox & Quotas" },
  { id: "search", titleZh: "2. 全量 Host.* API 检索", titleEn: "2. API Explorer" },
  { id: "http", titleZh: "3. Host.http 参数与响应详表", titleEn: "3. Host.http Reference" },
  { id: "html-xml", titleZh: "4. Host.html / xml 与规则语法", titleEn: "4. Host.html & xml Rules" },
  { id: "crypto", titleZh: "5. Host.crypto 加解密选项详表", titleEn: "5. Host.crypto Options" },
  { id: "codec-text", titleZh: "6. Host.codec & Host.text 详例", titleEn: "6. Host.codec & text" },
  { id: "state-ws", titleZh: "7. Cache / Storage / Session / WS", titleEn: "7. Cache, Storage, Session & WS" },
];

export default function JsSdkDocsPage() {
  const { lang } = usePrefs();
  const [filter, setFilter] = useState("");
  const [nsFilter, setNsFilter] = useState("ALL");

  const namespaces = [
    "ALL", "Global", "Host.capabilities", "Host.http", "Host.html", "Host.xml",
    "Host.crypto", "Host.codec", "Host.text", "Host.cache", "Host.storage",
    "Host.session", "Host.time", "Host.ws", "Host.runtime", "Host",
  ];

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
          <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
            QuickJS Runtime SDK
          </div>
          <a href="/sdk/livedeck-sdk.d.ts" download>
            <Button variant="outline" size="sm" className="font-mono">
              <Download className="h-3.5 w-3.5" />
              <span>livedeck-sdk.d.ts</span>
            </Button>
          </a>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          {lang === "zh" ? "QuickJS 沙盒库与 Host.* 函数详册" : "QuickJS Sandbox & Host.* SDK Reference"}
        </h1>
        <p>
          {lang === "zh"
            ? "LiveDeck 通过 rquickjs 将现代 ES2023 JavaScript 引擎直接静态编译进 Rust 二进制中，为 script_js 点播插件与 AngelLive 直播插件提供高性能原生网络、DOM/XPath 解析、全系列加密算法、编码压缩与持久化存储桥接。"
            : "LiveDeck embeds QuickJS directly into Rust via rquickjs, exposing native HTTP, CSS/XPath/pdfh scraping, full cryptography, encoding conversion, caching, storage & WebSockets."}
        </p>
      </section>

      {/* 1. Sandbox Limits */}
      <section id="sandbox" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "1. 沙盒环境特性与硬性配额" : "1. Sandbox Quotas & Hard Limits"}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: lang === "zh" ? "单 Worker 堆上限" : "Heap Limit", value: "32 MB" },
            { label: lang === "zh" ? "调用栈上限" : "Stack Limit", value: "512 KB" },
            { label: lang === "zh" ? "单次调用超时" : "Call Timeout", value: "8s VOD / 30s Live" },
            { label: lang === "zh" ? "最大 Worker 池" : "Worker Pool", value: "4 / 45s Idle GC" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
              <div className="text-[11px] text-[var(--ink-muted)]">{stat.label}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-[var(--ink)]">{stat.value}</div>
            </div>
          ))}
        </div>
        <ul className="list-disc space-y-1 pl-5 text-xs sm:text-sm">
          <li>{lang === "zh" ? "体积限制：单文件 .js <= 4 MB；ZIP 包 <= 16 MB；require() 读取单模块 <= 4 MB 且仅限包根目录内 .js / .json。" : "Size caps: 4 MB single JS, 16 MB ZIP, 4 MB jailed require()."}</li>
          <li>{lang === "zh" ? "SSRF 边界：默认阻止请求回环（127.0.0.1 / ::1）和私网地址，并对 301/302 重定向目标逐跳校验。" : "SSRF guard: blocks loopback & RFC1918 targets including redirect hops by default."}</li>
          <li>{lang === "zh" ? "缓存与存储：Host.cache 进程内存缓存上限 256 键 / 8 MB；Host.storage 按插件 ID 隔离落地磁盘。" : "Host.cache caps at 256 entries / 8 MB; Host.storage persists isolated per-plugin KV data on disk."}</li>
        </ul>
      </section>

      {/* 2. API Explorer */}
      <section id="search" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "2. 全量 Host.* 函数检索表" : "2. Interactive Host.* Explorer"}
        </h2>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={lang === "zh" ? "筛选 API，例如 aes / pdfh / batch / gbk / cache..." : "Filter API (e.g. aes, pdfh, batch, gbk)..."}
              className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div className="w-full sm:w-48">
            <Select value={nsFilter} onValueChange={setNsFilter}>
              <SelectTrigger className="font-mono"><SelectValue /></SelectTrigger>
              <SelectContent>
                {namespaces.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="px-3.5 py-2.5 font-medium">Namespace</th>
                <th className="px-3.5 py-2.5 font-medium">Signature</th>
                <th className="px-3.5 py-2.5 font-medium">Return</th>
                <th className="px-3.5 py-2.5 font-medium">{lang === "zh" ? "说明" : "Description"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filteredRows.map((r) => (
                <tr key={r.ns + r.sig}>
                  <td className="whitespace-nowrap px-3.5 py-2 font-mono font-medium text-[var(--accent)]">{r.ns}</td>
                  <td className="px-3.5 py-2 font-mono text-[var(--ink)]">{r.sig}</td>
                  <td className="whitespace-nowrap px-3.5 py-2 font-mono text-[var(--ink-secondary)]">{r.ret}</td>
                  <td className="px-3.5 py-2 text-[var(--ink-secondary)]">{lang === "zh" ? r.zh : r.en}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Host.http */}
      <section id="http" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "3. Host.http 请求选项与响应对象详表" : "3. Host.http Options & Response Reference"}
        </h2>
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="px-3.5 py-2.5 font-medium">Option</th>
                <th className="px-3.5 py-2.5 font-medium">Type</th>
                <th className="px-3.5 py-2.5 font-medium">{lang === "zh" ? "说明" : "Description"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {[
                ["url / method", "string", "目标 URL 与方法（GET | POST | HEAD | PUT | PATCH | DELETE）"],
                ["headers / params", "Record<string, string>", "请求头与自动 URL 编码拼接的查询参数"],
                ["body / bodyBase64", "string", "原始文本请求体或 Base64 编码二进制请求体"],
                ["json / form", "unknown / Record<string,string>", "自动序列化 JSON（附带 application/json）或表单 application/x-www-form-urlencoded"],
                ["timeout", "number", "单次请求超时时间（秒）"],
                ["followRedirects / maxRedirects", "boolean / number", "控制 30x 重定向跟踪策略"],
                ["responseType", '"text" | "bytes" | "base64"', "返回形式；二进制响应（图片/TS/密文）推荐选 base64 或 bytes"],
                ["cookieJar / platformId / authMode", "boolean / string", '支持 "platform_cookie" | "login_transaction" 自动合并及保存 Set-Cookie'],
              ].map(([o, t, d]) => (
                <tr key={o}>
                  <td className="px-3.5 py-2 font-mono font-medium text-[var(--accent)]">{o}</td>
                  <td className="whitespace-nowrap px-3.5 py-2 font-mono">{t}</td>
                  <td className="px-3.5 py-2 text-[var(--ink-secondary)]">{d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-[var(--ink-secondary)]">
          <strong>HostHttpResponse 字段：</strong>
          <code className="font-mono">{"{ ok, status, statusCode, url, finalUrl, headers, setCookieHeaders, body, bodyText, bodyBase64, bytes?, json<T>() }"}</code>。其中{" "}
          <code className="font-mono">headers</code> 同时支持原始大小写和小写键访问。
        </p>
      </section>

      {/* 4. Host.html & xml */}
      <section id="html-xml" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "4. Host.html / xml 解析与 pdfa/pdfh/pd 规则" : "4. Host.html, Host.xml & Rule Syntax"}
        </h2>
        <CodeBlock
          language="js"
          filename="html-xml-rules.js"
          code={`const html = '<div class="list"><a class="card" href="/v/1" title="示例"><img data-src="/p/1.jpg"><span>HD</span></a></div>';

// 1. 标准 CSS 选择器 -> DomNodeSnapshot { tag, text, html, attrs }
const node = Host.html.select(html, "a.card");
// node.attrs.title === "示例"

// 2. drpy 风格分段规则 (&& 连接选择器与取值方式: Text / Html / 属性名)
const cards = Host.html.pdfa(html, ".list a.card");
const title = Host.html.pdfh(cards[0], "a&&title");               // "示例"
const badge = Host.html.pdfh(cards[0], "span&&Text");             // "HD"
const img   = Host.html.pd(cards[0], "img&&data-src", "https://ex.com"); // "https://ex.com/p/1.jpg"

// 3. 原生 XPath 与 XML -> JSON
const titles = Host.html.xpath(html, "//a[@class='card']/@title");
const obj = Host.xml.toJson("<rss><list><video><id>10</id><name>Movie</name></video></list></rss>");`}
        />
      </section>

      {/* 5. Host.crypto */}
      <section id="crypto" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "5. Host.crypto 参数详表与 RSA/AES/RC4 示例" : "5. Host.crypto Options & Examples"}
        </h2>
        <p className="text-sm">
          <code className="font-mono">aesEncrypt / aesDecrypt</code> 与{" "}
          <code className="font-mono">des* / tripleDes*</code> 均接收结构化选项对象，编码参数{" "}
          <code className="font-mono">ByteEncoding</code> 支持{" "}
          <code className="font-mono">&quot;utf8&quot; | &quot;base64&quot; | &quot;base64url&quot; | &quot;hex&quot;</code>：
        </p>
        <CodeBlock
          language="js"
          filename="crypto-examples.js"
          code={`// 1. AES-GCM 带 AAD 认证加密/解密
const gcmPlain = Host.crypto.aesDecrypt({
  data: cipherHex,
  dataEncoding: "hex",
  key: keyBase64,
  keyEncoding: "base64",
  iv: nonceHex,
  ivEncoding: "hex",
  aad: "livedeck-aad",
  aadEncoding: "utf8",
  mode: "gcm",
  padding: "none",
  outputEncoding: "utf8"
});

// 2. RSA 公钥解密 / 加密 (PEM 格式)
const verified = Host.crypto.rsaPublicDecrypt({
  data: signedBase64,
  publicKey: "-----BEGIN PUBLIC KEY-----\\n...\\n-----END PUBLIC KEY-----",
  dataEncoding: "base64",
  outputEncoding: "utf8"
});

// 3. RC4 + Hex + Random
const streamOut = Host.crypto.rc4("my-key", hexStr, { dataEncoding: "hex", outputEncoding: "utf8" });
const nonce = Host.crypto.randomBytes(16, "hex");`}
        />
      </section>

      {/* 6. Host.codec & text */}
      <section id="codec-text" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "6. Host.codec & Host.text 常见实战" : "6. Host.codec & Host.text Recipes"}
        </h2>
        <CodeBlock
          language="js"
          filename="codec-text.js"
          code={`// 1. 一行解析老式苹果 CMS / TVBox 的 $$$ / # / $ 播放串
const sources = Host.text.parseDelimitedSources(
  "主线$$$备用",
  "第1集$https://a.com/1.m3u8#第2集$https://a.com/2.m3u8$$$HD$https://b.com/1.mp4"
);
// 输出: [{ sourceId: "主线", name: "主线", episodes: [...] }, { sourceId: "备用", ... }]

// 2. 读取 GBK/GB18030 网页编码
const raw = await Host.http.get("https://old.example.com/", { responseType: "base64" });
const html = Host.codec.decodeText(Host.crypto.base64DecodeBytes(raw.bodyBase64), "gb18030");

// 3. 繁简转换 & JSON 抽取
const simplified = Host.text.t2s("繁體標題"); // "繁体标题"
const playerJson = Host.text.extractJson(html, "var player_aaaa=");`}
        />
      </section>

      {/* 7. State, Session, WS */}
      <section id="state-ws" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "7. Host.cache / storage / session / ws" : "7. Cache, Storage, Session & WebSocket"}
        </h2>
        <CodeBlock
          language="js"
          filename="state-and-ws.js"
          code={`// 持久化保存设备标识或签名种子（重启保留）
if (!Host.storage.get("deviceId")) {
  Host.storage.set("deviceId", Host.crypto.uuid());
}

// 发起受 SSRF 校验的原生 WebSocket 连接
const ws = await Host.ws.open({ url: "wss://ws.example.com/live", headers: { Origin: "https://example.com" } });
ws.onMessage((ev) => {
  if (ev.type === "text") console.log("WS:", ev.text);
});
await ws.send(JSON.stringify({ op: "hello" }));
await ws.close();`}
        />
        <Callout variant="info" title={lang === "zh" ? "需要查看返回数据结构？" : "Looking for return schemas?"}>
          {lang === "zh"
            ? "请继续阅读「数据结构与错误码」章节查看 LiveDeckVod 各方法完整返回类型与 VodErrorCode。"
            : "See the Types & Error Codes chapter for complete LiveDeckVod return interfaces and VodErrorCode meanings."}
        </Callout>
      </section>
    </DocsShell>
  );
}
