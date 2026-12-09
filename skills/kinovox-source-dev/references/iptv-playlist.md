# IPTV Playlists (`playlist`: M3U / M3U8)

Kinovox treats IPTV / Radio playlists as first-class `driver: "playlist"` sources (`capabilities: ["live"]`), both as standalone M3U/M3U8 imports (`playlist:<uuid>`) and directly inside `kinovox.manifest/v1` (`playlist:m:<manifestId>:<itemId>`). It supports **UTF-8** and legacy **GB18030** text encoding, merges multi-line backup streams sharing a channel name (`$` / `#`), and extracts per-stream headers (`#EXTVLCOPT` / `#KODIPROP`) automatically.

## 1. M3U / M3U8 Format & Supported Directives

### File Header Directives
```m3u
#EXTM3U
#PLAYLIST:Free TV Channels
```

### Per-Channel Attributes (`#EXTINF`)
```m3u
#EXTINF:-1 tvg-id="CCTV1" tvg-name="CCTV-1" tvg-logo="https://img.example.com/cctv1.png" group-title="央视",CCTV-1 综合
https://cdn1.example.com/cctv1/playlist.m3u8$HD 备用#https://cdn2.example.com/cctv1/playlist.m3u8$4K 主线
```
- **`group-title`**: category tab name; `#EXTGRP:央视` on its own line is also supported.
- **`$remark` suffix**: appending `$LineName` to the stream URL creates a selectable quality/line label (`"HD 备用"`, `"4K 主线"`).
- **Backup lines**: chain backup URLs with `#` on the stream line (`url1$Label1#url2$Label2`) OR list separate `#EXTINF` entries sharing the same `(group, channelName)` — bare consecutive URL lines without `#EXTINF` are ignored by the parser.

### Player & Network Directives (`#EXTVLCOPT` & `#KODIPROP`)
```m3u
#EXTINF:-1 tvg-id="sports-hd" group-title="体育",Sports HD
#EXTVLCOPT:http-user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64)
#EXTVLCOPT:http-referrer=https://origin.example.com/
#EXTVLCOPT:http-origin=https://origin.example.com
#KODIPROP:inputstream.adaptive.stream_headers=Cookie=sid%3Dabc&X-Token=123
https://stream.example.com/sports/index.m3u8
```
- `#EXTVLCOPT:http-user-agent=...` -> request `User-Agent`
- `#EXTVLCOPT:http-referrer=...` -> request `Referer`
- `#EXTVLCOPT:http-origin=...` -> request `Origin`
- `#KODIPROP:inputstream.adaptive.stream_headers=...` / `manifest_headers=...` -> URL-encoded `&`-separated request headers (`Key=Val&...`)

### Master Playlist Adaptation (`#EXT-X-STREAM-INF`)
If a channel URL directly points to an HLS Master Playlist containing `#EXT-X-STREAM-INF:BANDWIDTH=...,RESOLUTION=1920x1080`, Kinovox automatically exposes resolution/bitrate choices inside the player quality menu.

---

## 2. Manifest Registration Example

```json
{
  "id": "iptv.home.lan",
  "name": "Home IPTV Channels",
  "driver": "playlist",
  "capabilities": ["live"],
  "requiredPermissions": ["network:public", "network:lan"],
  "source": {
    "url": "https://cdn.example.com/iptv/channels.m3u",
    "format": "auto"
  },
  "playback": {
    "userAgent": "AptvPlayer/1.4.2",
    "headers": { "Referer": "https://iptv.example.com/" }
  }
}
```
> When `driver: "playlist"` runs inside `kinovox.manifest/v1`, `source.urls[]` + root `mirrors[]` failover, `source.sha256`, `network.headers`/`userAgent`/`retry`/`insecureTls`, and `playback.userAgent`/`headers` are all honored automatically.
