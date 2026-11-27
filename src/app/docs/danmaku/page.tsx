"use client";

import React from "react";
import { Callout } from "@/components/Callout";
import { CodeBlock } from "@/components/CodeBlock";
import { CodeTabs } from "@/components/CodeTabs";
import { DocsShell, type TocHeading } from "@/components/DocsShell";
import { usePrefs } from "@/components/Providers";

const TOC: TocHeading[] = [
  { id: "vod-danmaku", titleZh: "1. 点播时间轴弹幕引擎", titleEn: "1. VOD Timed Danmaku Engine" },
  { id: "vod-formats", titleZh: "2. 支持格式与字段说明", titleEn: "2. Supported Formats" },
  { id: "vod-providers", titleZh: "3. 接入点播弹幕提供源", titleEn: "3. Building VOD Providers" },
  { id: "live-danmaku", titleZh: "4. 直播实时弹幕 plugin_js_v1", titleEn: "4. Live plugin_js_v1" },
  { id: "live-example", titleZh: "5. WebSocket 实时弹幕完整示例", titleEn: "5. WebSocket Example" },
];

export default function DanmakuDocsPage() {
  const { lang } = usePrefs();

  return (
    <DocsShell toc={TOC}>
      <section className="space-y-3">
        <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
          {lang === "zh" ? "双轨弹幕架构" : "Danmaku Architecture"}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          {lang === "zh" ? "点播时间轴与直播实时弹幕开发指南" : "VOD Timed & Live Real-Time Danmaku"}
        </h1>
        <p>
          {lang === "zh"
            ? "LiveDeck 内置两套高性能原生弹幕引擎：面向上播/番剧/电影的「点播时间轴弹幕引擎（VOD Timed Danmaku）」与面向直播间的「Rust WebSocket/HTTP 实时弹幕状态机（plugin_js_v1）」。所有渲染轨道、密度碰撞检测、屏蔽词过滤和字体透明度控制全部由原生层驱动。"
            : "LiveDeck ships two native danmaku engines: a timeline-synced VOD engine supporting Bilibili XML / DandanPlay / DPlayer formats, and a Rust-driven WebSocket/HTTP state machine (plugin_js_v1) for live rooms."}
        </p>
      </section>

      {/* 1. VOD Priority */}
      <section id="vod-danmaku" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "1. 点播时间轴弹幕收集与自动匹配顺序" : "1. VOD Resolution Order & Matching"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "进入点播播放器时，Rust 弹幕调度器会并发或按优先级采集以下 3 个来源的弹幕轨道，并支持片名正则清洗（自动剥离「4K/1080P/国语/第xx集/HD」等杂质）及手动搜片持久化覆盖："
            : "On playback start, the VOD danmaku engine gathers tracks from three prioritized layers with automatic title/episode normalization:"}
        </p>
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          <li>
            <strong className="text-[var(--ink)]">
              {lang === "zh" ? "片源随片返回 danmakuTracks" : "Embedded play().danmakuTracks"}
            </strong>{" "}
            —{" "}
            {lang === "zh"
              ? "最高优先级（常见于官方直连源如 AcFun / 哔哩哔哩插件）。支持直接内联 comments 数组或传 url 由宿主拉取解析。"
              : "Highest priority. Returned directly by LiveDeckVod.play(), either inline comments[] or external URLs."}
          </li>
          <li>
            <strong className="text-[var(--ink)]">
              {lang === "zh" ? "清单中启用的弹幕源（http_api / script_js）" : "Manifest Providers (http_api / script_js)"}
            </strong>{" "}
            —{" "}
            {lang === "zh"
              ? "若影视条目在 vod.danmakuIds 中显式列出关联提供源 ID，则按顺序给予 +10,000 优先级加权，其余启用的弹幕源按 danmaku.priority 降序依次尝试。"
              : "Sorted by vod.danmakuIds preference (+10,000 boost) followed by provider priority."}
          </li>
          <li>
            <strong className="text-[var(--ink)]">
              {lang === "zh" ? "设置页全局自定义弹幕库 API" : "Global Custom danmu_api Setting"}
            </strong>{" "}
            —{" "}
            {lang === "zh"
              ? "用户在「设置 → 播放 → 自定义影视弹幕库 API」填写的地址（兼容 danmu_api / 弹弹Play OpenAPI），随 WebDAV 与备份同步。"
              : "User-configured custom danmu_api / DandanPlay URL synced across devices."}
          </li>
        </ol>
      </section>

      {/* 2. Formats */}
      <section id="vod-formats" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "2. 原生支持的 3 种时间轴格式" : "2. Supported Timed Formats"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "Rust 侧解析器自动支持 Content-Encoding/Gzip/Deflate 解压与格式自动嗅探（format 为 \"auto\" 时即可准确识别）："
            : "The Rust parser auto-decompresses gzip/deflate payloads and sniffs formats automatically when format is set to \"auto\":"}
        </p>

        <CodeTabs
          tabs={[
            {
              label: "bilibili_xml",
              language: "xml",
              filename: "comment.xml",
              code: `<?xml version="1.0" encoding="UTF-8"?>
<i>
  <!-- p 属性: 秒数,模式(1-3滚动 4底部 5顶部),字号,24位RGB十进制颜色,... -->
  <d p="12.500,1,25,16777215,1700000000,0,abcd,1">前方高能名场面</d>
  <d p="45.200,5,25,16711680,1700000001,0,abcd,2">顶部红字弹幕</d>
</i>`,
            },
            {
              label: "dandanplay_json",
              language: "json",
              filename: "dandanplay.json",
              code: `{
  "comments": [
    {
      "cid": 1001,
      "p": "12.50,1,16777215",
      "m": "来自弹弹Play的时间轴弹幕"
    },
    {
      "cid": 1002,
      "p": "30.00,4,65535",
      "m": "底部固定弹幕"
    }
  ]
}`,
            },
            {
              label: "dplayer_json",
              language: "json",
              filename: "dplayer.json",
              code: `{
  "code": 0,
  "data": [
    [12.5, 0, 16777215, "user1", "DPlayer 滚动弹幕"],
    [25.0, 1, "#ff4d4f", "user2", "DPlayer 顶部弹幕"]
  ]
}`,
            },
          ]}
        />

        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="px-3.5 py-2.5 font-medium">TimedDanmakuComment Field</th>
                <th className="px-3.5 py-2.5 font-medium">Type</th>
                <th className="px-3.5 py-2.5 font-medium">{lang === "zh" ? "取值说明" : "Semantics"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              <tr>
                <td className="px-3.5 py-2.5 font-mono text-[var(--accent)]">timeSec</td>
                <td className="px-3.5 py-2.5 font-mono">number (f64)</td>
                <td className="px-3.5 py-2.5">{lang === "zh" ? "出现时间（秒），支持小数" : "Playback timestamp in seconds"}</td>
              </tr>
              <tr>
                <td className="px-3.5 py-2.5 font-mono text-[var(--accent)]">mode</td>
                <td className="px-3.5 py-2.5 font-mono">0 | 1 | 2</td>
                <td className="px-3.5 py-2.5">{lang === "zh" ? "0=滚动弹幕，1=顶部固定，2=底部固定" : "0=scroll, 1=top fixed, 2=bottom fixed"}</td>
              </tr>
              <tr>
                <td className="px-3.5 py-2.5 font-mono text-[var(--accent)]">color</td>
                <td className="px-3.5 py-2.5 font-mono">number (u32)</td>
                <td className="px-3.5 py-2.5">{lang === "zh" ? "24 位 RGB 整数，如 16777215 代表 #FFFFFF" : "24-bit RGB int (default 16777215 / #FFFFFF)"}</td>
              </tr>
              <tr>
                <td className="px-3.5 py-2.5 font-mono text-[var(--accent)]">text</td>
                <td className="px-3.5 py-2.5 font-mono">string</td>
                <td className="px-3.5 py-2.5">{lang === "zh" ? "弹幕文本正文" : "Danmaku text content"}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. VOD Providers */}
      <section id="vod-providers" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "3. 接入点播弹幕提供源" : "3. Building VOD Danmaku Providers"}
        </h2>
        <CodeTabs
          tabs={[
            {
              label: "http_api（免代码对接）",
              language: "json",
              filename: "danmu-api.json",
              code: `{
  "schema": "livedeck.manifest/v1",
  "id": "danmaku-providers",
  "name": "Danmaku Providers",
  "items": [
    {
      "id": "my-danmu-api",
      "name": "自建 danmu_api",
      "driver": "http_api",
      "capabilities": ["danmaku"],
      "source": { "url": "https://danmu.example.com/token123" },
      "danmaku": {
        "protocol": "danmu_api",
        "format": "dandanplay_json",
        "priority": 120,
        "autoMatch": true
      }
    }
  ]
}`,
            },
            {
              label: "script_js（自定义抓取）",
              language: "js",
              filename: "custom-danmaku.js",
              code: `globalThis.LiveDeckVod = {
  async searchDanmaku({ keyword, year, season, episode, config }) {
    const res = await Host.http.get("https://dm.example.com/search", {
      params: { q: keyword }
    });
    return {
      matches: res.json().list.map((it) => ({
        episodeId: String(it.epId),
        animeTitle: it.title,
        episodeTitle: it.epTitle,
        episodeNumber: it.epNum || episode || 1,
        commentCount: it.count || 0
      }))
    };
  },

  async getDanmaku({ episodeId, title, episode, playUrl, config }) {
    // 方式 A：直接返回标准化的 comments 数组
    const res = await Host.http.get("https://dm.example.com/comments/" + episodeId);
    return {
      comments: res.json().data.map((c) => ({
        timeSec: c.t,
        mode: c.pos === "top" ? 1 : c.pos === "bottom" ? 2 : 0,
        color: c.rgb || 16777215,
        text: c.msg
      }))
    };
    // 方式 B：也可以直接返回 { url: "https://.../1.xml", format: "bilibili_xml" }
  }
};`,
            },
          ]}
        />
      </section>

      {/* 4. Live Danmaku State Machine */}
      <section id="live-danmaku" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "4. 直播实时弹幕状态机 (plugin_js_v1)" : "4. Live Danmaku State Machine (plugin_js_v1)"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "当直播插件的 getDanmaku({ roomId, userId }) 返回的对象包含 runtime: { driver: \"plugin_js_v1\" } 时，Rust 弹幕线程负责维护原生 TCP/WebSocket 连接与定时器，并驱动同一插件沙盒里的 5 个无阻塞生命周期函数："
            : "When a live plugin's getDanmaku() returns runtime: { driver: \"plugin_js_v1\" }, Rust owns the WebSocket connection and drives 5 pure-JS lifecycle callbacks:"}
        </p>

        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="px-3.5 py-2.5 font-medium">Callback</th>
                <th className="px-3.5 py-2.5 font-medium">{lang === "zh" ? "触发时机" : "Trigger"}</th>
                <th className="px-3.5 py-2.5 font-medium">{lang === "zh" ? "返回结构" : "Return Value"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              <tr>
                <td className="px-3.5 py-2.5 font-mono text-[var(--accent)]">createDanmakuSession(ctx)</td>
                <td className="px-3.5 py-2.5">{lang === "zh" ? "WebSocket 建连前初始化状态" : "Before WS connect"}</td>
                <td className="px-3.5 py-2.5 font-mono">{"{ state, writes?, timer?, messages? }"}</td>
              </tr>
              <tr>
                <td className="px-3.5 py-2.5 font-mono text-[var(--accent)]">onDanmakuOpen(ctx)</td>
                <td className="px-3.5 py-2.5">{lang === "zh" ? "WS 握手成功时下发进房认证帧与心跳配置" : "On WS open (send join packet & start timer)"}</td>
                <td className="px-3.5 py-2.5 font-mono">{"{ state, writes, timer: { mode: 'heartbeat', intervalMs } }"}</td>
              </tr>
              <tr>
                <td className="px-3.5 py-2.5 font-mono text-[var(--accent)]">onDanmakuFrame(ctx)</td>
                <td className="px-3.5 py-2.5">{lang === "zh" ? "收到服务端 binary (bytesBase64) 或 text 帧" : "On incoming binary/text WS frame"}</td>
                <td className="px-3.5 py-2.5 font-mono">{"{ state, writes?, messages? }"}</td>
              </tr>
              <tr>
                <td className="px-3.5 py-2.5 font-mono text-[var(--accent)]">onDanmakuTick(ctx)</td>
                <td className="px-3.5 py-2.5">{lang === "zh" ? "心跳定时器每 intervalMs 触发一次" : "Every timer interval"}</td>
                <td className="px-3.5 py-2.5 font-mono">{"{ state, writes?, messages? }"}</td>
              </tr>
              <tr>
                <td className="px-3.5 py-2.5 font-mono text-[var(--accent)]">destroyDanmakuSession(ctx)</td>
                <td className="px-3.5 py-2.5">{lang === "zh" ? "退出直播间或重连关闭旧会话前清理" : "Before session shutdown"}</td>
                <td className="px-3.5 py-2.5 font-mono">void</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. Example */}
      <section id="live-example" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "5. 二进制协议解包 + 表情图文弹幕示例" : "5. Binary Packet Decode + Rich Segments Example"}
        </h2>
        <CodeBlock
          language="js"
          filename="danmaku.js"
          showLineNumbers
          code={`globalThis.createDanmakuSession = function ({ roomId, args }) {
  return { state: { roomId: Number(roomId), token: args.token || "" } };
};

globalThis.onDanmakuOpen = function ({ state }) {
  const joinPayload = JSON.stringify({ roomid: state.roomId, key: state.token, protover: 2 });
  return {
    state,
    writes: [{ kind: "binary", bytesBase64: encodeFrame(7, joinPayload) }],
    timer: { mode: "heartbeat", intervalMs: 30000 }
  };
};

globalThis.onDanmakuTick = function ({ state }) {
  return {
    state,
    writes: [{ kind: "binary", bytesBase64: encodeFrame(2, "[heartbeat]") }]
  };
};

globalThis.onDanmakuFrame = function ({ state, kind, bytesBase64 }) {
  if (kind !== "binary" || !bytesBase64) return { state, messages: [] };
  const rawBytes = Host.crypto.base64DecodeBytes(bytesBase64);
  // 若协议为 zlib 压缩包（如 protover === 2），直接调原生 Rust 解压：
  const plainBytes = isZlibBody(rawBytes) ? Host.runtime.inflateZlib(rawBytes.slice(16)) : rawBytes;
  const messages = decodeDanmakuPackets(plainBytes);
  // 消息支持纯文本 + 表情图混排：
  // { nickname: "观众A", text: "666", color: "#FFFFFF", segments: [{ type: "image", url: "..." }, { type: "text", text: "好球" }] }
  return { state, messages };
};`}
        />
        <Callout variant="tip" title="DanmakuMessage 字段兼容">
          {lang === "zh"
            ? "每条输出消息支持 nickname / userName、text、color（\"#RRGGBB\" 十六进制或 RGB 整数），可选 image: { url, width, height } 或图文混排 segments 数组。"
            : "Each message accepts nickname/userName, text, hex or numeric RGB color, and optional image or segments arrays."}
        </Callout>
      </section>
    </DocsShell>
  );
}
