"use client";

import React from "react";
import { Callout } from "@/components/Callout";
import { CodeBlock } from "@/components/CodeBlock";
import { DocsShell, type TocHeading } from "@/components/DocsShell";
import { usePrefs } from "@/components/Providers";

const TOC: TocHeading[] = [
  { id: "package-layout", titleZh: "1. 插件包目录与 manifest.json", titleEn: "1. Package Layout" },
  { id: "live-parse", titleZh: "2. LiveParsePlugin 9 个导出方法", titleEn: "2. LiveParsePlugin Methods" },
  { id: "live-example", titleZh: "3. 完整直播插件代码模板", titleEn: "3. Live Plugin Template" },
  { id: "auth-cookie", titleZh: "4. 登录态与 Cookie 事务注入", titleEn: "4. Cookie & Login Transactions" },
  { id: "publish", titleZh: "5. 打包与发布 plugins.json 仓库", titleEn: "5. Packaging & Publishing" },
];

export default function LivePluginsDocsPage() {
  const { lang } = usePrefs();

  return (
    <DocsShell toc={TOC}>
      <section className="space-y-3">
        <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
          {lang === "zh" ? "直播扩展协议" : "Live Extension Protocol"}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          {lang === "zh"
            ? "制作直播扩展插件（AngelLive 兼容）"
            : "Building Live Plugins (AngelLive Compatible)"}
        </h1>
        <p>
          {lang === "zh"
            ? "LiveDeck 完整兼容 AngelLive .zip 直播插件规范与 plugin_repo 订阅协议，允许通过 QuickJS 运行直播首页聚合、分区浏览、全网搜主播、多 CDN 清晰度流提取，以及基于 WebView / 扫码登录的平台 Cookie 鉴权。"
            : "LiveDeck is wire-compatible with AngelLive .zip packages and plugin_repo subscriptions, running LiveParsePlugin inside QuickJS with full cookie-vault and login-transaction support."}
        </p>
      </section>

      <section id="package-layout" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "1. 直播插件包目录与 manifest.json" : "1. Package Structure & manifest.json"}
        </h2>

        <CodeBlock
          language="text"
          filename="example-live-1.0.0.zip"
          code={`example-live/
├── manifest.json          # 插件元信息（禁止使用 playlist: 前缀的 pluginId）
├── index.js               # entry 入口脚本（导出 globalThis.LiveParsePlugin）
├── danmaku.js             # 可选：列入 preloadScripts 中供实时弹幕状态机使用
└── assets/
    └── icon.png           # 可选：平台展示图标`}
        />

        <CodeBlock
          language="json"
          filename="manifest.json"
          code={`{
  "pluginId": "example-live",
  "version": "1.0.0",
  "apiVersion": 1,
  "entry": "index.js",
  "preloadScripts": ["danmaku.js"],
  "platform": "example",
  "platformName": "示例直播",
  "displayName": "示例直播插件",
  "platformDescription": "支持蓝光 FLV/HLS 播放与实时弹幕",
  "icon": "assets/icon.png",
  "capabilities": {
    "home": { "status": "available" },
    "categories": { "status": "available" },
    "search": { "status": "available" },
    "danmaku": { "status": "available" }
  }
}`}
        />
      </section>

      <section id="live-parse" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "2. LiveParsePlugin 导出方法契约" : "2. LiveParsePlugin Export Contract"}
        </h2>
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="px-3.5 py-2.5 font-medium">Method</th>
                <th className="px-3.5 py-2.5 font-medium">Payload</th>
                <th className="px-3.5 py-2.5 font-medium">{lang === "zh" ? "返回说明" : "Return Shape"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {[
                ["getHomeFeed", "{}", "{ schemaVersion, banners, sections: [{ id, title, items, seeAll? }] }", "{ schemaVersion, banners, sections }"],
                ["getCategories", "{}", "Category[]（每项可包含 subList: SubCategory[]）", "Category[] with optional subList"],
                ["getRooms", "{ id, parentId?, page }", "兼容 RoomItem[] 或 { hasMore, rooms: RoomItem[] }", "RoomItem[] or { hasMore, rooms }"],
                ["search", "{ keyword, page }", "兼容 RoomItem[] 或 { hasMore, rooms: RoomItem[] }", "RoomItem[] or { hasMore, rooms }"],
                ["getRoomDetail", "{ roomId, userId? }", "标准化 LiveRoom 详情对象", "Normalized LiveRoom detail"],
                ["getPlayback", "{ roomId, userId? }", "[{ cdn, qualitys: [{ roomId, title, qn, url, liveCodeType, liveType, userAgent?, headers?, playbackHints? }] }]", "CDN line list with qualities and playbackHints"],
                ["getLiveState", "{ roomId, userId? }", "{ state, rawState?, isLive? }", "{ state, rawState?, isLive? }"],
                ["resolveShare", "{ shareCode }", "标准化 RoomItem 或 { roomId, ... }", "Normalized RoomItem from share text/link"],
                ["getDanmaku", "{ roomId, userId? }", "{ args, headers, transport, runtime: { driver: 'plugin_js_v1' } }", "Danmaku transport & plugin_js_v1 descriptor"],
              ].map(([m, p, zh, en]) => (
                <tr key={m}>
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-mono font-medium text-[var(--accent)]">{m}</td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-[var(--ink)]">{p}</td>
                  <td className="px-3.5 py-2.5 text-[var(--ink-secondary)]">{lang === "zh" ? zh : en}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="live-example" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "3. 完整 index.js 编写示例" : "3. Complete index.js Template"}
        </h2>
        <CodeBlock
          language="js"
          filename="index.js"
          showLineNumbers
          code={`/// <reference path="./livedeck-sdk.d.ts" />
(function () {
  const BASE = "https://live.example.com";

  globalThis.LiveParsePlugin = {
    async getCategories() {
      return [
        { id: "game", name: "热门游戏", subList: [{ id: "lol", name: "英雄联盟", parentId: "game" }] },
        { id: "irl", name: "户外生活", subList: [] }
      ];
    },

    async getRooms({ id, parentId, page }) {
      const res = await Host.http.get(BASE + "/api/rooms", { params: { cid: id, page } });
      const list = res.json().data || [];
      return {
        hasMore: list.length >= 20,
        rooms: list.map((r) => ({
          roomId: String(r.id),
          userId: String(r.uid),
          title: r.title,
          userName: r.anchorName,
          userAvatar: r.avatar,
          cover: r.cover,
          online: r.viewerCount || 0,
          isLive: true
        }))
      };
    },

    async search({ keyword, page }) {
      const res = await Host.http.get(BASE + "/api/search", { params: { kw: keyword, page } });
      return { hasMore: false, rooms: res.json().items || [] };
    },

    async getRoomDetail({ roomId, userId }) {
      const res = await Host.http.get(BASE + "/api/room/" + roomId);
      const d = res.json();
      return {
        roomId: String(d.id),
        title: d.title,
        userName: d.nick,
        cover: d.cover,
        isLive: Boolean(d.living)
      };
    },

    async getPlayback({ roomId }) {
      const res = await Host.http.get(BASE + "/api/play/" + roomId);
      const d = res.json();
      return [
        {
          cdn: "主线 CDN",
          qualitys: [
            {
              roomId,
              title: "原画 1080P",
              qn: 10000,
              url: d.flvUrl,
              liveCodeType: "flv",
              liveType: "http-flv",
              headers: { Referer: BASE + "/" }
            }
          ]
        }
      ];
    },

    async getDanmaku({ roomId }) {
      return {
        transport: { kind: "websocket", url: "wss://ws.example.com/chat" },
        args: { roomId },
        runtime: { driver: "plugin_js_v1" }
      };
    }
  };
})();`}
        />
      </section>

      <section id="auth-cookie" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "4. 登录鉴权与 Cookie 注入模式" : "4. Platform Cookies & Login Transactions"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "部分直播平台需要登录后才能提取高画质或弹幕连接 Token。Host.http.request 支持两种形态的自动凭据注入：设置 authMode: \"platform_cookie\" 自动合并用户在「账号管理」保存的平台 Cookie；或使用 authMode: \"login_transaction\" 与 Host.session.seedTransactionCookies 共享登录事务会话。"
            : "Set authMode: \"platform_cookie\" in Host.http.request to auto-attach saved account cookies, or use \"login_transaction\" for multi-step login flows."}
        </p>
        <CodeBlock
          language="js"
          filename="auth-envelope.js"
          code={`// 兼容 AngelLive 认证信封形态与平铺形态
const res = await Host.http.request({
  platformId: "example-live",
  authMode: "platform_cookie",
  request: {
    url: "https://api.example.com/user/vip_stream",
    method: "GET"
  }
});
// 亦可主动读取保存的 Cookie 字符串：
const cookieStr = Host.session.getCookieHeader("example-live");`}
        />
      </section>

      <section id="publish" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "5. 打包发布插件仓库 (plugins.json)" : "5. Packaging & Publishing plugins.json"}
        </h2>
        <CodeBlock
          language="bash"
          filename="package-live-plugin.sh"
          code={`# 将 manifest.json + index.js (+ danmaku.js / assets/) 打包为 zip
zip -r example-live-1.0.0.zip manifest.json index.js assets/

# 计算 sha256 写入 plugins.json（LiveDeck 下载后强校验，防止篡改或损坏）
sha256sum example-live-1.0.0.zip`}
        />
        <Callout variant="tip" title="自动升级与墓碑保护">
          {lang === "zh"
            ? "每次提高 manifest.json 与 plugins.json 中的 SemVer 版本号，LiveDeck 在启动与扩展页打开时（60 秒节流）会自动升级已安装的直播插件，同时不会擅自重装用户主动卸载过的扩展。"
            : "Bumping the SemVer version automatically updates installed plugins while respecting user uninstalls."}
        </Callout>
      </section>
    </DocsShell>
  );
}
