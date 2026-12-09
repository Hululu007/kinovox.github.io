---
title: 网盘源开发指南（个人网盘 + 网盘影视站）
description: 使用完全相同的 script_js 与 Host.cloud 开发夸克网盘个人目录、多网盘分享链接影视站、多线路字幕匹配与自定义网盘扩展。
---

Kinovox 中的**个人网盘目录**与**网盘影视站**复用完全同一套点播扩展协议（`driver: "script_js"`、`KinovoxVod`、QuickJS 沙盒与播放中继），不需要单独发明新的接口或提高 `apiVersion`（始终为 `1`）。

宿主已经内置了高阶模块 **[`Host.cloud`](/docs/js-sdk/)**（也可通过 `Host.runtime.loadBuiltinScript("cloud")` 获取），并且对所有网盘源自动提供两项专属保护：
1. **默认超时放宽到 20 秒**：凡是在 `manifest.json` 的 `auth.slots` 中声明了任意 `cloud:*` 槽位的源，`home` / `detail` / `play` 默认执行超时自动从 8 秒放宽到 **20 秒**（最高可通过 `network.timeoutMs` 配置到 `30000` ms）。
2. **自适应并发分片加速中转**：为了绕开网盘 CDN 或海外直连节点对单连接 `Range: bytes=X-` 的限速，凡声明了 `cloud:*` 槽位的源（或流/清单显式设置 `relay: "always"` 的非 HLS 直链），均会**自动经过本地 `VodRelayServer`**——首片 `256 KiB` 并行起步，高速源保持温和 `4` 并发 × `2 MiB` 预取窗口，检测到单连接 `< 250 KiB/s` 时自动切换到 `512 KiB` 分片并平滑扩容至克制上限 `10` 并发（配 `12s` 慢块 hedge 重试）。

---

## 1. 内置网盘登录槽位与清单声明

客户端已在 **设置 → 平台登录 → 网盘账号** 中内置以下 8 个凭据槽位（默认开启 WebDAV 备份时出于隐私考虑不会上传网盘 Cookie，除非用户在 WebDAV 设置中手动打开「同步网盘登录凭据」）：

| 槽位 ID (`auth.slots`) | 网盘 | 客户端内置登录方式 |
| :--- | :--- | :--- |
| `cloud:quark` | 夸克网盘 | 原生扫码 + 内置网页捕获 + 手动 Cookie |
| `cloud:uc` | UC 网盘 | 原生扫码 + 内置网页捕获 + 手动 Cookie |
| `cloud:115` | 115 网盘 | 原生扫码 + 内置网页捕获 + 手动 Cookie |
| `cloud:aliyun` | 阿里云盘 | 内置网页登录 + 手动 Token/Cookie |
| `cloud:tianyi` | 天翼云盘 | 内置网页登录 + 手动 Cookie |
| `cloud:baidu` | 百度网盘 | 内置网页登录 + 手动 Cookie |
| `cloud:123` | 123 云盘 | 内置网页登录 + 手动凭据 |
| `cloud:pikpak` | PikPak | 内置网页登录 + 手动凭据 |

### 清单配置模板（`manifest.json`）

- 个人网盘源：仅在 `auth.slots` 声明对应槽位（如 `["cloud:quark"]`）；
- 网盘影视站：若站点同时聚合夸克和 UC 分享链接，可声明 `["cloud:quark", "cloud:uc"]`，`Host.cloud.resolveShareSources` 会自动按用户已登录的网盘提取并展开所有线路。

```json
{
  "$schema": "https://kinovox.github.io/schemas/kinovox.manifest.v1.schema.json",
  "schema": "kinovox.manifest/v1",
  "id": "cloud-sources-starter",
  "name": "网盘点播订阅示例",
  "items": [
    {
      "id": "quark-drive-js",
      "name": "夸克网盘（个人目录）",
      "driver": "script_js",
      "capabilities": ["vod"],
      "requiredPermissions": ["network:public", "auth:session", "local_proxy", "storage"],
      "source": {
        "url": "https://example.com/scripts/quark_drive.js",
        "format": "js",
        "version": "1.1.0",
        "apiVersion": 1
      },
      "auth": { "mode": "cookie", "methods": ["cookie"], "slots": ["cloud:quark"] },
      "playback": { "relay": "always" },
      "vod": { "searchable": true, "quickSearch": true }
    },
    {
      "id": "duoduo-pan-js",
      "name": "多多网盘",
      "driver": "script_js",
      "capabilities": ["vod"],
      "requiredPermissions": ["network:public", "auth:session", "local_proxy", "storage"],
      "source": {
        "url": "https://example.com/scripts/duoduo_pan.js",
        "format": "js",
        "version": "1.1.0",
        "apiVersion": 1
      },
      "auth": { "mode": "cookie", "methods": ["cookie"], "slots": ["cloud:quark", "cloud:uc"] },
      "playback": { "relay": "always" },
      "vod": { "searchable": true, "quickSearch": true }
    }
  ]
}
```

---

## 2. 完整示例 1：夸克网盘个人目录（`quark_drive.js`）

使用 `Host.cloud.quark` 直接浏览根目录与多级剧集子目录、支持关键词搜索（`searchFiles`）、自动关联同目录 `.srt/.ass` 外挂字幕（`matchSubtitles`），并在 `play()` 返回原画直连 + 多档官方转码清晰度（`renewable: true`）。

```js
/// <reference path="../sdk/kinovox-sdk.d.ts" />

(function () {
  const cloud = Host.cloud;
  const quark = cloud.quark;
  const IGNORED_FOLDERS = { _Kinovox_Temp: true };

  function isIgnoredFolder(file) {
    if (!file || file.file) return false;
    const name = Host.text.htmlUnescape(file.file_name || "").trim();
    return Boolean(IGNORED_FOLDERS[name]);
  }

  function mapEntryToVodItem(file, parentFid) {
    const name = Host.text.htmlUnescape(file.file_name || "未命名");
    if (!file.file) {
      return {
        vodId: "dir:" + file.fid + ":" + encodeURIComponent(name),
        title: name,
        remark: "文件夹",
        kind: "series",
      };
    }
    return {
      vodId: "file:" + file.fid + ":" + (parentFid || file.pdir_fid || "0"),
      title: name,
      poster: file.thumbnail || undefined,
      remark: cloud.formatBytes(file.size) || "视频",
      kind: "movie",
    };
  }

  function mapEpisodes(videos, subs) {
    return videos.map((v, idx) => {
      const epName = Host.text.htmlUnescape(v.file_name || "视频 " + (idx + 1));
      return {
        episodeId: v.fid,
        name: epName + (v.size ? " (" + cloud.formatBytes(v.size) + ")" : ""),
        index: idx + 1,
        playData: JSON.stringify({ fid: v.fid, subs: cloud.matchSubtitles(epName, subs) }),
      };
    });
  }

  globalThis.KinovoxVod = {
    async home() {
      const { list } = await quark.listFolder("0", 1, 100);
      const rootDirs = [];
      const featured = [];
      list.forEach((f) => {
        if (!f.file) {
          if (!isIgnoredFolder(f)) rootDirs.push(f);
        } else if (cloud.isVideoFile(f)) {
          featured.push(mapEntryToVodItem(f, "0"));
        }
      });

      const categories = [];
      const probed = rootDirs.slice(0, 16);
      const childMap = await quark.listFoldersBatch(
        probed.map((f) => f.fid),
        50,
      );
      rootDirs.forEach((f, idx) => {
        const name = Host.text.htmlUnescape(f.file_name || "") || "文件夹";
        if (idx < probed.length) {
          const childRes = childMap[String(f.fid)] || { list: [], total: 0 };
          const directVideos = childRes.list.filter(cloud.isVideoFile);
          const subDirs = childRes.list.filter((c) => !c.file && !isIgnoredFolder(c));
          if (directVideos.length === 0 && subDirs.length > 0 && subDirs.length <= 12) {
            subDirs.forEach((sf) => {
              const sfName = Host.text.htmlUnescape(sf.file_name || "") || "子目录";
              categories.push({ id: String(sf.fid), name: name + " / " + sfName });
            });
            return;
          }
        }
        categories.push({ id: String(f.fid), name });
      });

      return { categories, featured };
    },

    async category({ categoryId, page }) {
      const pg = Math.max(1, Number(page || 1));
      const pageSize = 100;
      const { list, total } = await quark.listFolder(categoryId || "0", pg, pageSize);
      const items = [];
      list.forEach((f) => {
        if (isIgnoredFolder(f)) return;
        if (!f.file || cloud.isVideoFile(f)) {
          items.push(mapEntryToVodItem(f, categoryId || "0"));
        }
      });
      return { items, page: pg, hasMore: pg * pageSize < total };
    },

    async search({ keyword, page }) {
      const pg = Math.max(1, Number(page || 1));
      const { list, total } = await quark.searchFiles(keyword, pg, 50);
      const items = [];
      list.forEach((f) => {
        if (isIgnoredFolder(f)) return;
        if (!f.file || cloud.isVideoFile(f)) {
          items.push(mapEntryToVodItem(f, f.pdir_fid || "0"));
        }
      });
      return { items, page: pg, hasMore: pg * 50 < total };
    },

    async detail({ vodId }) {
      const raw = String(vodId || "");
      const parts = raw.split(":");
      if (parts[0] === "dir") {
        const dirFid = parts[1] || "0";
        const dirTitle = parts[2] ? decodeURIComponent(parts.slice(2).join(":")) : "夸克文件夹";
        const { list } = await quark.listFolder(dirFid, 1, 200);
        const videos = list.filter(cloud.isVideoFile);
        const subs = list.filter(cloud.isSubtitleFile);
        const subFolders = list.filter((f) => !f.file && !isIgnoredFolder(f)).slice(0, 48);
        const sources = [];
        if (videos.length > 0) {
          sources.push({
            sourceId: "dir-" + dirFid,
            name: "当前目录",
            episodes: mapEpisodes(videos, subs),
          });
        }

        const subMap = await quark.listFoldersBatch(
          subFolders.map((sf) => sf.fid),
          200,
        );
        const grandSubs = [];
        subFolders.forEach((sf) => {
          const sfName = Host.text.htmlUnescape(sf.file_name || "子目录");
          const sfRes = subMap[String(sf.fid)] || { list: [], total: 0 };
          const sfVideos = sfRes.list.filter(cloud.isVideoFile);
          if (sfVideos.length > 0) {
            sources.push({
              sourceId: "sub-" + sf.fid,
              name: sfName,
              episodes: mapEpisodes(sfVideos, sfRes.list.filter(cloud.isSubtitleFile)),
            });
          }
          sfRes.list
            .filter((c) => !c.file && !isIgnoredFolder(c))
            .forEach((gsf) => {
              if (grandSubs.length < 48) grandSubs.push({ parentName: sfName, folder: gsf });
            });
        });

        if (grandSubs.length > 0) {
          const grandMap = await quark.listFoldersBatch(
            grandSubs.map((g) => g.folder.fid),
            200,
          );
          grandSubs.forEach((g) => {
            const gsf = g.folder;
            const gsfName = Host.text.htmlUnescape(gsf.file_name || "子目录");
            const gsfRes = grandMap[String(gsf.fid)] || { list: [], total: 0 };
            const gsfVideos = gsfRes.list.filter(cloud.isVideoFile);
            if (gsfVideos.length > 0) {
              sources.push({
                sourceId: "sub-" + gsf.fid,
                name: g.parentName + " / " + gsfName,
                episodes: mapEpisodes(gsfVideos, gsfRes.list.filter(cloud.isSubtitleFile)),
              });
            }
          });
        }

        return { vodId: raw, title: dirTitle, sources };
      }

      const fileFid = parts[1] || raw;
      const pdirFid = parts[2] || "0";
      const { list } = await quark.listFolder(pdirFid, 1, 200);
      const target = list.find((f) => f.fid === fileFid);
      const fileTitle = target ? Host.text.htmlUnescape(target.file_name || fileFid) : fileFid;
      const subs = list.filter(cloud.isSubtitleFile);
      return {
        vodId: raw,
        title: fileTitle,
        sources: [
          {
            sourceId: "quark-file",
            name: "夸克原画",
            episodes: [
              {
                episodeId: fileFid,
                name: fileTitle,
                index: 1,
                playData: JSON.stringify({ fid: fileFid, subs: cloud.matchSubtitles(fileTitle, subs) }),
              },
            ],
          },
        ],
      };
    },

    async play({ playData }) {
      let parsed = { fid: String(playData || ""), subs: [] };
      try {
        if (String(playData || "").trim().startsWith("{")) parsed = JSON.parse(playData);
      } catch (_) {}
      return await quark.playFile(parsed.fid, parsed.subs || []);
    },
  };
})();
```

---

## 3. 完整示例 2：HTML 网页网盘影视站（`duoduo_pan.js`）

站点脚本只需抓列表页、分类页、搜索页和详情页 HTML，然后在 `detail()` 里把 HTML 交给 `Host.cloud.resolveShareSources(html)`、在 `play()` 里交给 `Host.cloud.playShare(playData)`，即可用约 110 行同时兼容夸克与 UC 网盘分享。

```js
/// <reference path="../sdk/kinovox-sdk.d.ts" />

(function () {
  const HOSTS = ["https://tv.yydsys.top", "https://tv.214521.xyz"];
  const SITE_UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
  const CATEGORIES = [
    { id: "1", name: "电影" },
    { id: "2", name: "剧集" },
    { id: "3", name: "综艺" },
    { id: "4", name: "动漫" },
    { id: "5", name: "短剧" },
  ];

  async function fetchSite(pathOrUrl) {
    if (/^https?:\/\//i.test(pathOrUrl)) {
      const r = await Host.http.get(pathOrUrl, { headers: { "User-Agent": SITE_UA }, insecureTls: true, timeout: 12 });
      return { base: new URL(pathOrUrl).origin, html: (r && (r.bodyText || r.body)) || "" };
    }
    for (let i = 0; i < HOSTS.length; i++) {
      const base = HOSTS[i];
      try {
        const r = await Host.http.get(base + pathOrUrl, {
          headers: { "User-Agent": SITE_UA, Referer: base + "/" },
          insecureTls: true,
          timeout: 12,
        });
        const html = (r && (r.bodyText || r.body)) || "";
        if (r && r.ok && html.length > 500) return { base, html };
      } catch (_) {}
    }
    Host.raise("NETWORK_ERROR", "多多网盘站点暂时无法连接");
  }

  function parseCards(base, html) {
    const items = [];
    const seen = Object.create(null);
    Host.html.selectAll(html, "div.module-item").forEach((card) => {
      const ch = card.html || "";
      const a = Host.html.select(ch, "a[href*='/vod/detail/id/']") || Host.html.select(ch, "a[href]");
      const href = a && a.attrs && a.attrs.href;
      if (!href || !/\/vod\/detail\/id\/\d+/.test(href)) return;
      const vodId = Host.text.resolveUrl(base, href);
      if (seen[vodId]) return;
      seen[vodId] = true;
      const img = Host.html.select(ch, "img");
      const rawPic = (img && img.attrs && (img.attrs["data-src"] || img.attrs["data-original"] || img.attrs.src)) || "";
      const poster = rawPic ? Host.text.resolveUrl(base, rawPic) : undefined;
      const title = Host.text.htmlUnescape((a.attrs && a.attrs.title) || Host.html.text(ch, ".module-item-title") || (img && img.attrs && img.attrs.alt) || "").trim();
      if (!title) return;
      const remark = Host.html.text(ch, ".module-item-note").trim() || Host.html.text(ch, ".module-item-caption").trim() || undefined;
      items.push({ vodId, title, poster, remark });
    });
    return items;
  }

  function parseSearchCards(base, html) {
    const items = [];
    const seen = Object.create(null);
    Host.html.selectAll(html, "div.module-search-item").forEach((card) => {
      const ch = card.html || "";
      let href = (Host.html.attr(ch, "a[href*='/vod/detail/id/']", "href") || "").trim();
      if (!href) {
        const playHref = Host.html.attr(ch, "a[href*='/vod/play/id/']", "href") || "";
        const pm = /\/vod\/play\/id\/(\d+)/.exec(playHref);
        if (pm) href = "/index.php/vod/detail/id/" + pm[1] + ".html";
      }
      if (!href) return;
      const vodId = Host.text.resolveUrl(base, href);
      if (seen[vodId]) return;
      seen[vodId] = true;
      const img = Host.html.select(ch, "img");
      const rawPic = (img && img.attrs && (img.attrs["data-src"] || img.attrs["data-original"] || img.attrs.src)) || "";
      const poster = rawPic ? Host.text.resolveUrl(base, rawPic) : undefined;
      const title = Host.text.htmlUnescape(Host.html.text(ch, "h3") || Host.html.attr(ch, ".video-info-header a", "title") || (img && img.attrs && img.attrs.alt) || "").trim();
      if (!title) return;
      const remark = Host.html.text(ch, ".video-serial").trim() || undefined;
      items.push({ vodId, title, poster, remark });
    });
    return items.length > 0 ? items : parseCards(base, html);
  }

  globalThis.KinovoxVod = {
    async home() {
      const { base, html } = await fetchSite("/");
      return { categories: CATEGORIES, featured: parseCards(base, html).slice(0, 30) };
    },
    async category({ categoryId, page }) {
      const pg = Math.max(1, Number(page || 1));
      const { base, html } = await fetchSite(`/index.php/vod/show/id/${encodeURIComponent(categoryId || "1")}/page/${pg}.html`);
      const items = parseCards(base, html);
      return { items, page: pg, hasMore: items.length >= 24 };
    },
    async search({ keyword, page }) {
      const pg = Math.max(1, Number(page || 1));
      const kw = encodeURIComponent(String(keyword || "").trim());
      const { base, html } = await fetchSite(`/index.php/vod/search.html?wd=${kw}&page=${pg}`);
      const items = parseSearchCards(base, html);
      return { items, page: pg, hasMore: items.length >= 10 };
    },
    async detail({ vodId }) {
      const { base, html } = await fetchSite(vodId);
      const title = Host.text.htmlUnescape(Host.html.text(html, "h1") || Host.html.text(html, ".video-info-header h1") || "未知影片").trim();
      const rawPic = Host.html.attr(html, ".module-item-pic img", "data-src") || Host.html.attr(html, ".module-item-pic img", "src") || "";
      const poster = rawPic ? Host.text.resolveUrl(base, rawPic) : undefined;
      const synopsis = Host.text.stripHtml(Host.html.rawHtml(html, ".video-info-content")) || undefined;
      const sources = await Host.cloud.resolveShareSources(html);
      return { vodId, title, poster, synopsis, sources };
    },
    async play({ playData }) {
      return await Host.cloud.playShare(playData);
    },
  };
})();
```

---

## 4. 完整示例 3：JSON API 网盘论坛/资源站（`quark4k_pan.js`）

对于 Flarum / JSON 接口类网盘站，只需请求 JSON 拼出帖子 HTML 或正文文本，同样一行 `Host.cloud.resolveShareSources` 完成全剧集展开：

```js
/// <reference path="../sdk/kinovox-sdk.d.ts" />

(function () {
  const BASE_URL = "https://quark4k.com";
  const SITE_UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
  const CATEGORIES = [
    { id: "yingshiziyuan", name: "影视资源" },
    { id: "dongmanziyuan", name: "动漫资源" },
    { id: "zhzl", name: "综合资料" },
  ];

  async function fetchApi(pathname, params) {
    const res = await Host.http.get(BASE_URL + pathname, {
      params: params || {},
      headers: { "User-Agent": SITE_UA, Accept: "application/json" },
      insecureTls: true,
      timeout: 15,
    });
    if (!res || !res.ok) Host.raise("UPSTREAM_ERROR", "夸克4K接口请求失败: HTTP " + (res ? res.status : 0));
    return res.json();
  }

  function mapDiscussions(payload) {
    const postById = Object.create(null);
    ((payload && payload.included) || []).forEach((inc) => {
      if (inc && inc.type === "posts" && inc.id) {
        postById[String(inc.id)] = inc.attributes || {};
      }
    });
    const items = [];
    ((payload && payload.data) || []).forEach((disc) => {
      const attrs = disc.attributes || {};
      if (attrs.isSticky) return;
      const fp = disc.relationships && disc.relationships.firstPost && disc.relationships.firstPost.data;
      const post = fp && fp.id ? postById[String(fp.id)] : null;
      const contentHtml = (post && post.contentHtml) || "";
      const imgM = /src="(https?:\/\/[^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/i.exec(contentHtml);
      const poster = imgM ? imgM[1] : undefined;
      const rawTitle = Host.text.htmlUnescape(attrs.title || "").trim();
      if (!rawTitle) return;
      const title = rawTitle.replace(/\s*夸克网盘下载\s*$/i, "").trim();
      items.push({ vodId: "disc:" + disc.id, title, poster, remark: "4K夸克" });
    });
    return items;
  }

  globalThis.KinovoxVod = {
    async home() {
      const payload = await fetchApi("/api/discussions", {
        "filter[tag]": "yingshiziyuan",
        "page[limit]": "20",
        include: "firstPost",
      });
      return { categories: CATEGORIES, featured: mapDiscussions(payload) };
    },
    async category({ categoryId, page }) {
      const pg = Math.max(1, Number(page || 1));
      const payload = await fetchApi("/api/discussions", {
        "filter[tag]": String(categoryId || "yingshiziyuan"),
        "page[offset]": String((pg - 1) * 20),
        "page[limit]": "20",
        include: "firstPost",
      });
      const items = mapDiscussions(payload);
      return { items, page: pg, hasMore: Boolean(payload.links && payload.links.next) };
    },
    async search({ keyword, page }) {
      const pg = Math.max(1, Number(page || 1));
      const payload = await fetchApi("/api/discussions", {
        "filter[q]": String(keyword || "").trim(),
        "page[offset]": String((pg - 1) * 20),
        "page[limit]": "20",
        include: "firstPost",
      });
      const items = mapDiscussions(payload);
      return { items, page: pg, hasMore: Boolean(payload.links && payload.links.next) };
    },
    async detail({ vodId }) {
      const id = String(vodId || "").replace(/^disc:/, "");
      const payload = await fetchApi("/api/discussions/" + encodeURIComponent(id), {});
      const attrs = (payload.data && payload.data.attributes) || {};
      const title = Host.text.htmlUnescape(attrs.title || "夸克4K").replace(/\s*夸克网盘下载\s*$/i, "").trim();
      let allHtml = "";
      ((payload && payload.included) || []).forEach((inc) => {
        if (inc && inc.type === "posts" && inc.attributes && inc.attributes.contentHtml) {
          allHtml += "\n" + inc.attributes.contentHtml;
        }
      });
      const imgM = /src="(https?:\/\/[^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/i.exec(allHtml);
      const poster = imgM ? imgM[1] : undefined;
      const sources = await Host.cloud.resolveShareSources(allHtml);
      return { vodId, title, poster, sources };
    },
    async play({ playData }) {
      return await Host.cloud.playShare(playData);
    },
  };
})();
```

---

## 5. 扩展更多网盘（`Host.cloud.registerProvider`）

`Host.cloud.extractShares(text)` 已经内置识别 **7 家网盘**（`quark`、`uc`、`aliyun`、`115`、`tianyi`、`baidu`、`123`）。除了开箱即用的 `quark` 与 `uc`，你也可以用 `Host.cloud.registerProvider(name, client)` 把自定义网盘模块（例如独立 ZIP 里的 `pan_aliyun.js`）动态注册进去，注册后 `resolveShareSources` 与 `playShare` 会自动路由：

```js
Host.cloud.registerProvider("aliyun", {
  isLoggedIn() {
    return Boolean(Host.session.getCookieHeader("cloud:aliyun").trim());
  },
  async resolveShares(shares, options) {
    // 接收 extractShares 产出的 [{ provider: "aliyun", pwdId, passcode, url }]
    return [/* SdkVodPlaySource */];
  },
  async playShare(parsedPlayData, options) {
    return {
      streams: [{ label: "阿里云盘原画", url: directUrl, headers: { Referer: "https://www.alipan.com/" }, relay: "always" }],
      renewable: true,
    };
  },
});
```
