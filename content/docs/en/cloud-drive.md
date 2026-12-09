---
title: Cloud-Drive Sources (Personal Drive & Pan VOD Sites)
description: Author Quark/UC personal-drive browsers and multi-provider cloud VOD share-link plugins using standard script_js, Host.cloud, and automatic chunked Range relay.
---

Kinovox **personal cloud-drive browsers** and **cloud VOD share-link sites** use the exact same `driver: "script_js"` and `KinovoxVod` plugin contract — no new driver or `apiVersion` bump (`apiVersion` remains `1`).

The built-in **[`Host.cloud`](/docs/js-sdk/)** SDK (also exposed via `Host.runtime.loadBuiltinScript("cloud")`) provides high-level Quark & UC helpers, and declaring any `cloud:*` slot in `manifest.json` automatically enables two host-side optimizations:
1. **Relaxed 20s Default Timeout**: Items with `cloud:*` in `auth.slots` automatically get **20,000 ms** default execution timeout on `home`, `detail`, and `play` (configurable up to `30,000 ms` via `network.timeoutMs`).
2. **Adaptive Bounded Parallel Range Relay**: Non-HLS streams from `cloud:*` sources (or any non-HLS stream/item with `relay: "always"`) automatically route through Kinovox's local `VodRelayServer` — starting with a parallel `256 KiB` first chunk and a `4 × 2 MiB` prefetch window on fast origins, then adaptively switching to `512 KiB` chunks and scaling smoothly up to a polite `10`-worker cap (with a `12s` straggler hedge) whenever per-connection throughput drops below `250 KiB/s`.

---

## 1. Built-in `cloud:*` Account Slots & Manifest Template

Configure users' cloud credentials in **Settings → Accounts → Cloud Drives**:
- **Native QR + WebView + Manual Cookie**: `cloud:quark`, `cloud:uc`, `cloud:115`
- **WebView Cookie Capture + Manual Credentials**: `cloud:aliyun`, `cloud:tianyi`, `cloud:baidu`, `cloud:123`, `cloud:pikpak`

```json
{
  "$schema": "https://kinovox.github.io/schemas/kinovox.manifest.v1.schema.json",
  "schema": "kinovox.manifest/v1",
  "id": "cloud-sources-starter",
  "name": "Cloud VOD Examples",
  "items": [
    {
      "id": "quark-drive-js",
      "name": "Quark Personal Drive",
      "driver": "script_js",
      "capabilities": ["vod"],
      "requiredPermissions": ["network:public", "auth:session", "local_proxy", "storage"],
      "source": { "url": "https://example.com/scripts/quark_drive.js", "format": "js", "version": "1.1.0", "apiVersion": 1 },
      "auth": { "mode": "cookie", "methods": ["cookie"], "slots": ["cloud:quark"] },
      "playback": { "relay": "always" },
      "vod": { "searchable": true, "quickSearch": true }
    },
    {
      "id": "duoduo-pan-js",
      "name": "Duoduo Pan VOD",
      "driver": "script_js",
      "capabilities": ["vod"],
      "requiredPermissions": ["network:public", "auth:session", "local_proxy", "storage"],
      "source": { "url": "https://example.com/scripts/duoduo_pan.js", "format": "js", "version": "1.1.0", "apiVersion": 1 },
      "auth": { "mode": "cookie", "methods": ["cookie"], "slots": ["cloud:quark", "cloud:uc"] },
      "playback": { "relay": "always" },
      "vod": { "searchable": true, "quickSearch": true }
    }
  ]
}
```

---

## 2. Example 1: Personal Quark Drive Browser (`quark_drive.js`)

Supports browsing multi-level folder hierarchies, keyword search via `quark.searchFiles()`, matching `.srt/.ass` subtitles via `cloud.matchSubtitles()`, and returning direct + transcoded streams (`renewable: true`):

```js
/// <reference path="../sdk/kinovox-sdk.d.ts" />

(function () {
  const cloud = Host.cloud;
  const quark = cloud.quark;
  const IGNORED_FOLDERS = { _Kinovox_Temp: true };

  function isIgnoredFolder(file) {
    if (!file || file.file) return false;
    return Boolean(IGNORED_FOLDERS[Host.text.htmlUnescape(file.file_name || "").trim()]);
  }

  function mapEntryToVodItem(file, parentFid) {
    const name = Host.text.htmlUnescape(file.file_name || "Untitled");
    if (!file.file) {
      return { vodId: "dir:" + file.fid + ":" + encodeURIComponent(name), title: name, remark: "Folder", kind: "series" };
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
      const childMap = await quark.listFoldersBatch(probed.map((f) => f.fid), 50);
      rootDirs.forEach((f, idx) => {
        const name = Host.text.htmlUnescape(f.file_name || "") || "Folder";
        if (idx < probed.length) {
          const childRes = childMap[String(f.fid)] || { list: [], total: 0 };
          const directVideos = childRes.list.filter(cloud.isVideoFile);
          const subDirs = childRes.list.filter((c) => !c.file && !isIgnoredFolder(c));
          if (directVideos.length === 0 && subDirs.length > 0 && subDirs.length <= 12) {
            subDirs.forEach((sf) => categories.push({ id: String(sf.fid), name: name + " / " + Host.text.htmlUnescape(sf.file_name || "Subfolder") }));
            return;
          }
        }
        categories.push({ id: String(f.fid), name });
      });
      return { categories, featured };
    },

    async category({ categoryId, page }) {
      const pg = Math.max(1, Number(page || 1));
      const { list, total } = await quark.listFolder(categoryId || "0", pg, 100);
      const items = list
        .filter((f) => !isIgnoredFolder(f) && (!f.file || cloud.isVideoFile(f)))
        .map((f) => mapEntryToVodItem(f, categoryId || "0"));
      return { items, page: pg, hasMore: pg * 100 < total };
    },

    async search({ keyword, page }) {
      const pg = Math.max(1, Number(page || 1));
      const { list, total } = await quark.searchFiles(keyword, pg, 50);
      const items = list
        .filter((f) => !isIgnoredFolder(f) && (!f.file || cloud.isVideoFile(f)))
        .map((f) => mapEntryToVodItem(f, f.pdir_fid || "0"));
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
        const sources = videos.length ? [{ sourceId: "dir-" + dirFid, name: "Current Folder", episodes: mapEpisodes(videos, subs) }] : [];
        const subMap = await quark.listFoldersBatch(subFolders.map((sf) => sf.fid), 200);
        subFolders.forEach((sf) => {
          const sfRes = subMap[String(sf.fid)] || { list: [] };
          const sfVideos = sfRes.list.filter(cloud.isVideoFile);
          if (sfVideos.length > 0) {
            sources.push({
              sourceId: "sub-" + sf.fid,
              name: Host.text.htmlUnescape(sf.file_name || "Subfolder"),
              episodes: mapEpisodes(sfVideos, sfRes.list.filter(cloud.isSubtitleFile)),
            });
          }
        });
        return { vodId: raw, title: dirTitle, sources };
      }
      const fileFid = parts[1] || raw;
      const pdirFid = parts[2] || "0";
      const { list } = await quark.listFolder(pdirFid, 1, 200);
      const target = list.find((f) => f.fid === fileFid);
      const fileTitle = target ? Host.text.htmlUnescape(target.file_name || fileFid) : fileFid;
      return {
        vodId: raw,
        title: fileTitle,
        sources: [{
          sourceId: "quark-file",
          name: "Quark Original",
          episodes: [{ episodeId: fileFid, name: fileTitle, index: 1, playData: JSON.stringify({ fid: fileFid, subs: cloud.matchSubtitles(fileTitle, list.filter(cloud.isSubtitleFile)) }) }],
        }],
      };
    },

    async play({ playData }) {
      const parsed = String(playData || "").trim().startsWith("{") ? JSON.parse(playData) : { fid: String(playData || ""), subs: [] };
      return await quark.playFile(parsed.fid, parsed.subs || []);
    },
  };
})();
```

---

## 3. Example 2 & 3: HTML & JSON Cloud VOD Sites (`Host.cloud.resolveShareSources`)

Scrape site listings/search and hand the detail HTML or share URLs straight to `Host.cloud.resolveShareSources()` and `Host.cloud.playShare()`:

```js
// Example 2: HTML Pan VOD site (e.g. duoduo_pan.js, ouge_pan.js, huban_pan.js)
globalThis.KinovoxVod = {
  async home() { /* fetch site "/" -> { categories, featured } */ },
  async category({ categoryId, page }) { /* parse cards -> { items, page, hasMore } */ },
  async search({ keyword, page }) { /* parse search cards -> { items, page, hasMore } */ },
  async detail({ vodId }) {
    const res = await Host.http.get(vodId, { timeout: 12 });
    const html = res.bodyText;
    return {
      vodId,
      title: Host.text.htmlUnescape(Host.html.text(html, "h1")).trim(),
      synopsis: Host.text.stripHtml(Host.html.rawHtml(html, ".video-info-content")) || undefined,
      sources: await Host.cloud.resolveShareSources(html),
    };
  },
  async play({ playData }) {
    return await Host.cloud.playShare(playData);
  },
};

// Example 3: JSON API Pan VOD site (e.g. quark4k_pan.js, aipan_pan.js)
globalThis.KinovoxVod = {
  async home() { /* fetch JSON discussions -> { categories, featured } */ },
  async category({ categoryId, page }) { /* fetch paginated JSON */ },
  async search({ keyword, page }) { /* fetch search JSON */ },
  async detail({ vodId }) {
    const id = String(vodId || "").replace(/^disc:/, "");
    const payload = (await Host.http.get("https://quark4k.com/api/discussions/" + encodeURIComponent(id), { timeout: 15 })).json();
    const html = (payload.included || []).map((x) => (x.attributes && x.attributes.contentHtml) || "").join("\n");
    return {
      vodId,
      title: Host.text.htmlUnescape((payload.data && payload.data.attributes && payload.data.attributes.title) || ""),
      sources: await Host.cloud.resolveShareSources(html),
    };
  },
  async play({ playData }) {
    return await Host.cloud.playShare(playData);
  },
};
```

---

## 4. Registering Custom Cloud Providers (`Host.cloud.registerProvider`)

`Host.cloud.extractShares(text)` extracts shares for 7 providers (`quark`, `uc`, `aliyun`, `115`, `tianyi`, `baidu`, `123`). Scripts can register additional providers dynamically:

```js
Host.cloud.registerProvider("aliyun", {
  isLoggedIn: () => Boolean(Host.session.getCookieHeader("cloud:aliyun").trim()),
  async resolveShares(shares) { return [/* SdkVodPlaySource */]; },
  async playShare(playData) { return { streams: [/* ... */], renewable: true }; },
});
```
