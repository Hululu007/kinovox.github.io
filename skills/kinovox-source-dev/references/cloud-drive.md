# Cloud-Drive VOD Sources (`Host.cloud` + `auth.slots` + `relay: "always"`)

Personal cloud-drive browsers and cloud-share VOD sites use the exact same `driver: "script_js"` and `KinovoxVod` contract as standard VOD scripts, backed by the built-in native `Host.cloud` SDK (also accessible via `Host.runtime.loadBuiltinScript("cloud" | "cloud:quark" | "cloud:uc")`).

## 1. Host Protections Automatically Activated by `cloud:*` Slots

When a manifest item declares any `cloud:*` slot in `auth.slots`:

1. **Relaxed Default Timeout (20s)**: Default execution timeout for `home`, `detail`, and `play` automatically widens from `8s` to **`20s`** (configurable up to `30000` ms via `network.timeoutMs`).
2. **Adaptive Concurrent Prefetch Relay (`VodRelayServer`)**: Unless a stream explicitly sets `relay: "off"`, non-HLS direct links with `cloud:*` (or `relay: "always"`) automatically route through Kinovox's local `VodRelayServer` — fetching a parallel `256 KiB` first chunk plus a `4 × 2 MiB` window on fast origins, and adaptively switching to `512 KiB` chunks with up to a polite `10`-worker cap (+ `12s` straggler hedge) when per-connection throughput is `< 250 KiB/s`. Set `"playback": { "relay": "always" }` in the manifest and return `renewable: true` in `MediaPlayResult` so expired direct URLs refresh seamlessly.

## 2. All 8 Built-In `cloud:*` Credential Slots

Kinovox manages all 8 credential slots under **Settings -> Accounts -> Cloud Drives** (excluded from WebDAV cloud backups unless the user explicitly enables credential sync):

| Slot ID (`auth.slots`) | Cloud Provider | Client Login Methods |
| :--- | :--- | :--- |
| `cloud:quark` | Quark Pan | Native QR + built-in WebView capture + manual Cookie |
| `cloud:uc` | UC Pan | Native QR + built-in WebView capture + manual Cookie |
| `cloud:115` | 115 Pan | Native QR + built-in WebView capture + manual Cookie |
| `cloud:aliyun` | Alipan (Aliyun Drive) | Built-in WebView capture + manual Token/Cookie |
| `cloud:tianyi` | Tianyi Cloud (189) | Built-in WebView capture + manual Cookie |
| `cloud:baidu` | Baidu Netdisk | Built-in WebView capture + manual Cookie |
| `cloud:123` | 123 Pan | Built-in WebView capture + manual credentials |
| `cloud:pikpak` | PikPak | Built-in WebView capture + manual credentials |

### Manifest Template (`kinovox.manifest/v1`)

```json
{
  "$schema": "https://kinovox.github.io/schemas/kinovox.manifest.v1.schema.json",
  "schema": "kinovox.manifest/v1",
  "id": "cloud-sources-starter",
  "name": "Cloud-Drive VOD Sources",
  "items": [
    {
      "id": "quark-drive-js",
      "name": "Quark Personal Drive",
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
      "name": "Cloud Share Site",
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

## 3. `Host.cloud` & `HostCloudClient` API Reference

- **High-level Share Resolvers** (built-in recognition for `quark`, `uc`, `aliyun`, `115`, `tianyi`, `baidu`, `123`):
  - `Host.cloud.extractShares(text) -> CloudShareRef[]` (`{ provider, pwdId, passcode, url }`)
  - `await Host.cloud.resolveShareSources(sharesOrText, options?) -> SdkVodPlaySource[]` (`options?: { maxShares?, maxFolders?, apiBase?, apiBaseByProvider? }`)
  - `await Host.cloud.playShare(playData, options?) -> SdkMediaPlayResult`
- **Provider Registry & Helpers**:
  - `Host.cloud.isLoggedIn(provider?) -> boolean`
  - `Host.cloud.listProviders() -> string[]`
  - `Host.cloud.registerProvider(name, client) -> HostCloudClient`
  - `Host.cloud.isVideoFile(file)` / `isSubtitleFile(file)` / `formatBytes(n)` / `matchSubtitles(baseName, subFiles, maxFolderWide?)`
  - Constant: `Host.cloud.TEMP_DIR_NAME` (`"_Kinovox_Temp"`)
- **Built-in Provider Clients** (`Host.cloud.quark`, `Host.cloud.uc` implementing `HostCloudClient`):
  - `client.isLoggedIn()`
  - `await client.request(pathname, { method?, params?, json?, headers?, timeout?, apiBase? })`
  - `await client.listFolder(pdirFid, page?, size?, { apiBase? }) -> { list, total }`
  - `await client.listFoldersBatch(fids, size?, { apiBase?, timeout? }) -> Record<string, { list, total }>`
  - `await client.searchFiles(keyword, page?, size?, { apiBase? }) -> { list, total }`
  - `await client.playFile(fid, subs?, { apiBase? }) -> SdkMediaPlayResult`
  - `await client.resolveShares(shares, { maxShares?, maxFolders?, apiBase? }) -> SdkVodPlaySource[]`
  - `await client.playShare(playData, { apiBase? }) -> SdkMediaPlayResult`

---

## 4. Example 1: Personal Quark Drive Browser (`quark_drive.js`)

Supports multi-level folders via `listFoldersBatch`, keyword search via `searchFiles`, automatic `.srt`/`.ass` subtitle matching via `matchSubtitles`, and original + transcoded playback via `quark.playFile`:

```js
/// <reference path="../assets/kinovox-sdk.d.ts" />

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
    const name = Host.text.htmlUnescape(file.file_name || "Untitled");
    if (!file.file) {
      return {
        vodId: "dir:" + file.fid + ":" + encodeURIComponent(name),
        title: name,
        remark: "Folder",
        kind: "series",
      };
    }
    return {
      vodId: "file:" + file.fid + ":" + (parentFid || file.pdir_fid || "0"),
      title: name,
      poster: file.thumbnail || undefined,
      remark: cloud.formatBytes(file.size) || "Video",
      kind: "movie",
    };
  }

  function mapEpisodes(videos, subs) {
    return videos.map((v, idx) => {
      const epName = Host.text.htmlUnescape(v.file_name || "Video " + (idx + 1));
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
        const name = Host.text.htmlUnescape(f.file_name || "") || "Folder";
        if (idx < probed.length) {
          const childRes = childMap[String(f.fid)] || { list: [], total: 0 };
          const directVideos = childRes.list.filter(cloud.isVideoFile);
          const subDirs = childRes.list.filter((c) => !c.file && !isIgnoredFolder(c));
          if (directVideos.length === 0 && subDirs.length > 0 && subDirs.length <= 12) {
            subDirs.forEach((sf) => {
              const sfName = Host.text.htmlUnescape(sf.file_name || "") || "Subfolder";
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
        const dirTitle = parts[2] ? decodeURIComponent(parts.slice(2).join(":")) : "Quark Folder";
        const { list } = await quark.listFolder(dirFid, 1, 200);
        const videos = list.filter(cloud.isVideoFile);
        const subs = list.filter(cloud.isSubtitleFile);
        const subFolders = list.filter((f) => !f.file && !isIgnoredFolder(f)).slice(0, 48);
        const sources = [];
        if (videos.length > 0) {
          sources.push({
            sourceId: "dir-" + dirFid,
            name: "Current Folder",
            episodes: mapEpisodes(videos, subs),
          });
        }

        const subMap = await quark.listFoldersBatch(
          subFolders.map((sf) => sf.fid),
          200,
        );
        const grandSubs = [];
        subFolders.forEach((sf) => {
          const sfName = Host.text.htmlUnescape(sf.file_name || "Subfolder");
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
            const gsfName = Host.text.htmlUnescape(gsf.file_name || "Subfolder");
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
            name: "Quark Original",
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

## 5. Example 2: HTML Cloud-Share VOD Site (`duoduo_pan.js`)

Scrape HTML cards via `Host.html.*`, then pass the entire detail HTML to `Host.cloud.resolveShareSources(html)` in `detail()` and `Host.cloud.playShare(playData)` in `play()` to expand Quark + UC share trees automatically:

```js
/// <reference path="../assets/kinovox-sdk.d.ts" />

(function () {
  const HOSTS = ["https://site.example.com", "https://backup.example.com"];
  const SITE_UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
  const CATEGORIES = [
    { id: "1", name: "Movies" },
    { id: "2", name: "Series" },
    { id: "3", name: "Variety" },
    { id: "4", name: "Anime" },
    { id: "5", name: "Shorts" },
  ];

  async function fetchSite(pathOrUrl) {
    if (/^https?:\/\//i.test(pathOrUrl)) {
      const r = await Host.http.get(pathOrUrl, { headers: { "User-Agent": SITE_UA }, timeout: 12 });
      return { base: new URL(pathOrUrl).origin, html: (r && (r.bodyText || r.body)) || "" };
    }
    for (let i = 0; i < HOSTS.length; i++) {
      const base = HOSTS[i];
      try {
        const r = await Host.http.get(base + pathOrUrl, {
          headers: { "User-Agent": SITE_UA, Referer: base + "/" },
          timeout: 12,
        });
        const html = (r && (r.bodyText || r.body)) || "";
        if (r && r.ok && html.length > 500) return { base, html };
      } catch (_) {}
    }
    Host.raise("NETWORK_ERROR", "Cloud VOD mirrors unreachable");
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
      const title = Host.text.htmlUnescape(Host.html.text(html, "h1") || Host.html.text(html, ".video-info-header h1") || "Unknown").trim();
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

## 6. Example 3: JSON API / Flarum Cloud Forum (`quark4k_pan.js`)

```js
/// <reference path="../assets/kinovox-sdk.d.ts" />

(function () {
  const BASE_URL = "https://forum.example.com";
  const SITE_UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
  const CATEGORIES = [
    { id: "movies", name: "Movies & TV" },
    { id: "anime", name: "Anime" },
    { id: "docs", name: "Documentaries" },
  ];

  async function fetchApi(pathname, params) {
    const res = await Host.http.get(BASE_URL + pathname, {
      params: params || {},
      headers: { "User-Agent": SITE_UA, Accept: "application/json" },
      timeout: 15,
    });
    if (!res || !res.ok) Host.raise("NETWORK_ERROR", "Forum API HTTP " + (res ? res.status : 0));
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
      const title = Host.text.htmlUnescape(attrs.title || "").trim();
      if (!title) return;
      items.push({ vodId: "disc:" + disc.id, title, poster, remark: "4K Cloud" });
    });
    return items;
  }

  globalThis.KinovoxVod = {
    async home() {
      const payload = await fetchApi("/api/discussions", {
        "filter[tag]": "movies",
        "page[limit]": "20",
        include: "firstPost",
      });
      return { categories: CATEGORIES, featured: mapDiscussions(payload) };
    },
    async category({ categoryId, page }) {
      const pg = Math.max(1, Number(page || 1));
      const payload = await fetchApi("/api/discussions", {
        "filter[tag]": String(categoryId || "movies"),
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
      const title = Host.text.htmlUnescape(attrs.title || "Cloud VOD").trim();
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

## 7. Extending More Providers (`Host.cloud.registerProvider`)

`Host.cloud.extractShares(text)` already recognizes **7 share providers** (`quark`, `uc`, `aliyun`, `115`, `tianyi`, `baidu`, `123`). Register custom handlers at script init or inside a ZIP module so `resolveShareSources()` and `playShare()` dispatch to them automatically:

```js
Host.cloud.registerProvider("aliyun", {
  isLoggedIn() {
    return Boolean(Host.session.getCookieHeader("cloud:aliyun").trim());
  },
  async resolveShares(shares, options) {
    // Receives [{ provider: "aliyun", pwdId, passcode, url }]
    return [/* SdkVodPlaySource */];
  },
  async playShare(playData, options) {
    return {
      streams: [{ label: "Original", url: directUrl, headers: { Referer: "https://www.alipan.com/" }, relay: "always" }],
      renewable: true,
    };
  },
});
```
