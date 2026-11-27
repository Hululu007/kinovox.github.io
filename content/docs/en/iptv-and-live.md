---
title: Live Plugins (AngelLive) & IPTV Playlists
description: AngelLive plugin_repo subscriptions, LiveParsePlugin export contract, cookie transaction injection, and M3U / #genre# TXT IPTV playlists.
---

LiveDeck natively supports **AngelLive JS live plugin repositories (`plugin_repo`)** alongside **IPTV M3U/M3U8 & TXT playlists (`playlist:<uuid>`)**.

## 1. AngelLive Live Plugins

- **Repository feeds (`plugins.json`)**: `apiVersion: 1`, `zipURL` with `zipURLs[]` mirror failover, mandatory `sha256` verification, Zip-Slip protection, SemVer auto-updates for installed plugins, and offline local repository hosting (`local://subscriptions/`).
- **Package layout**: `manifest.json` (`pluginId` cannot start with `playlist:`), `index.js` (`entry`), optional `preloadScripts[]`, and `assets/icon.png`.
- **9 `LiveParsePlugin` methods** (sync or `Promise`): `getHomeFeed`, `getCategories`, `getRooms`, `search`, `getRoomDetail`, `getPlayback`, `getLiveState`, `resolveShare`, and `getDanmaku`.
- **Auth & Cookies**: `Host.http.request` handles both flat options and AngelLive envelope payloads (`platformId`, `authMode: "platform_cookie" | "login_transaction"`, `transactionId`, `request: {...}`), automatically capturing `Set-Cookie`.

## 2. IPTV Playlists (`M3U / M3U8 / #genre# TXT`)

- **M3U / M3U8**: `#EXTM3U`, `#PLAYLIST`, `#EXTINF` (`tvg-name`, `tvg-logo`, `group-title`), `#EXTGRP`, `#EXTVLCOPT:http-user-agent=...`, `#EXTVLCOPT:http-referrer=...`, and `#KODIPROP:inputstream.adaptive.stream_headers=...`.
- **TXT (`#genre#`)**: Automatic UTF-8 and GB18030 detection, `#` multi-source URL merging per channel, `#EXT-X-STREAM-INF` multi-bitrate detection, and HTTP header forwarding to `libmpv`.

```m3u
#EXTM3U
#EXTINF:-1 tvg-logo="https://example.com/cctv1.png" group-title="General",Channel 1
#EXTVLCOPT:http-user-agent=LivePlayer/2.0
https://cdn1.example.com/ch1.m3u8#https://cdn2.example.com/ch1.m3u8
```
