# IPTV Playlists (`playlist`: M3U / M3U8 / `#genre#` TXT)

LiveDeck treats IPTV / Radio playlists as first-class `driver: "playlist"` sources (`capabilities: ["live"]`) alongside AngelLive streams. Internally LiveDeck assigns them the reserved prefix `playlist:<id>`, supports **UTF-8** and legacy **GB18030** text encoding, merges multi-line backup streams sharing a channel name, and extracts per-stream headers/DRM/catchup directives automatically.

## 1. M3U / M3U8 Format & Supported Directives

### File Header Directives
```m3u
#EXTM3U x-tvg-url="https://epg.example.com/e.xml.gz" catchup="append" catchup-source="?playseek={utc:YmdHMS}-{utcend:YmdHMS}"
#PLAYLIST:Free TV Channels
```
- `x-tvg-url` / `url-tvg`: EPG XMLTV feed (overrides or complements `item.live.epgUrl`).

### Per-Channel Attributes (`#EXTINF`)
```m3u
#EXTINF:-1 tvg-id="CCTV1" tvg-name="CCTV-1" tvg-logo="https://img.example.com/cctv1.png" group-title="央视" catchup="append" catchup-source="?playseek=${(b)yyyyMMddHHmmss}-${(e)yyyyMMddHHmmss}",CCTV-1 综合
https://cdn1.example.com/cctv1/playlist.m3u8$HD 备用
https://cdn2.example.com/cctv1/playlist.m3u8$4K 主线
```
- **`group-title`**: category tab name; `#EXTGRP:央视` on its own line is also supported.
- **`$remark` suffix**: appending `$LineName` to the stream URL creates a selectable quality/line label (`"HD 备用"`, `"4K 主线"`).
- **Backup lines**: multiple stream URLs under one `#EXTINF` (or identical channel names across `#EXTINF` blocks) automatically merge into multi-line sources for seamless failover.

### Player & Network Directives (`#EXTVLCOPT` & `#KODIPROP`)
```m3u
#EXTINF:-1 tvg-id="sports-hd" group-title="体育",Sports HD
#EXTVLCOPT:http-user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64)
#EXTVLCOPT:http-referrer=https://origin.example.com/
#KODIPROP:inputstream.adaptive.license_type=org.w3c.clearkey
#KODIPROP:inputstream.adaptive.license_key=0123456789abcdef0123456789abcdef:fedcba9876543210fedcba9876543210
https://stream.example.com/sports/index.mpd
```
- `#EXTVLCOPT:http-user-agent=...` -> request `User-Agent`
- `#EXTVLCOPT:http-referrer=...` -> request `Referer`
- `#KODIPROP:inputstream.adaptive.manifest_type=hls|dash` -> demuxer hint
- `#KODIPROP:inputstream.adaptive.license_type=...` & `license_key=...` -> DRM / ClearKey hint

### Master Playlist Adaptation (`#EXT-X-STREAM-INF`)
If a channel URL directly points to an HLS Master Playlist containing `#EXT-X-STREAM-INF:BANDWIDTH=...,RESOLUTION=1920x1080`, LiveDeck automatically exposes resolution/bitrate choices inside the player quality menu.

---

## 2. `#genre#` TXT Format (Classic Chinese IPTV Layout)

Common TXT lists using `#genre#` group headers and `ChannelName,StreamURL` rows are parsed natively (UTF-8 or GB18030):

```text
央视频道,#genre#
CCTV-1 综合,http://192.168.1.2:8080/cctv1.m3u8$高清
CCTV-1 综合,http://backup.example.com/cctv1.m3u8$备用
CCTV-5 体育,http://192.168.1.2:8080/cctv5.m3u8

卫视频道,#genre#
湖南卫视,https://cdn.example.com/hunan.m3u8
浙江卫视,https://cdn.example.com/zhejiang.m3u8#https://cdn2.example.com/zhejiang.m3u8
```

### TXT Parsing Rules
1. Lines ending with `,#genre#` open a new group category until the next `,#genre#`.
2. **`#` multi-URL splitting**: a single row with `ChannelName,url1#url2#url3` splits into 3 selectable backup lines under `ChannelName`.
3. Duplicate `ChannelName` entries inside the same category also merge into selectable lines.
4. `$label` on any URL sets the line display label (`高清`, `备用`, etc.).
5. Lines starting with `;` or empty lines are ignored safely.

---

## 3. Manifest Registration Example

```json
{
  "id": "iptv.home.lan",
  "name": "Home IPTV & EPG",
  "driver": "playlist",
  "capabilities": ["live"],
  "requiredPermissions": ["network:public", "network:lan"],
  "source": {
    "url": "https://cdn.example.com/iptv/channels.m3u",
    "format": "auto"
  },
  "live": {
    "epgUrl": "https://epg.example.com/e.xml.gz",
    "catchup": "append"
  },
  "playback": {
    "relay": "auto",
    "userAgent": "AptvPlayer/1.4.2",
    "playerHints": {
      "lowLatency": true,
      "hwdec": "auto-safe"
    }
  }
}
```
> Use `"relay": "always"` when upstream servers reject player range requests or require header/cookie rewriting through LiveDeck's local HTTP relay.
