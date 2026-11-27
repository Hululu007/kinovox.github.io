---
title: Quickstart & User Guide
description: Importing subscriptions, VOD gestures and timed danmaku, DLNA LAN proxy casting, WebDAV 90-day tombstone sync, and the 5-tap NSFW toggle.
---

## 1. Importing Sources

Open **Extensions → Add Subscription** and paste an HTTPS URL or pick a local file. LiveDeck automatically detects:

1. **`livedeck.manifest/v1`**: Displays an interactive item checklist and copies local manifests into managed storage (`data_dir/local_manifests/`) so they survive external cleanup.
2. **AngelLive `plugin_repo` (`plugins.json`)**: Supports one-click batch installation, `sha256` verification, and automatic updates on launch.
3. **IPTV Playlists (M3U / M3U8 / `#genre#` TXT)**: Previews channels and groups with automatic UTF-8 / GB18030 decoding.

## 2. VOD Controls & Timed Danmaku

- **Cumulative Double-Tap Seek**: Double-tap left/right to rewind or advance (`5s / 10s / 15s / 30s` step); rapid consecutive taps stack the seek offset.
- **Long-Press Speed**: Hold the player to scrub at custom speed (`1.5x–3.0x`, default `2.0x`), returning seamlessly on release.
- **Auto Intro / Outro Skip**: Uses global skip thresholds or per-source `skip.intro` / `skip.outro` timestamps.
- **Timed Danmaku Controls**: Switch between embedded/provider tracks, nudge timeline offset (`±0.5s` / `±2s`), or search manually to bind an episode persistently. Custom `danmu_api` URLs can be configured under **Settings → Playback**.

## 3. Casting (DLNA LAN Proxy & AirPlay)

Enable **LAN Relay Proxy** in the Cast dialog whenever streams validate `Referer`, `User-Agent`, `Cookie`, or run via `livedeck-proxy://`. LiveDeck proxies and rewrites streams over your LAN IP so TVs play cleanly without `403` errors. macOS builds also support native AirPlay.

## 4. Dual-Track Storage & WebDAV Sync

LiveDeck isolates device-local state (`local/`) from syncable collections (`synced/`):

```text
data_dir/
├── local/
│   ├── device.json              # Appearance, language, volume, desktop mode, allowNsfw (never synced)
│   └── webdav.json              # WebDAV credentials (device-local only)
├── synced/
│   ├── settings.json            # Synced playback/danmaku prefs
│   ├── manifests.json           # Manifest snapshots + 90-day tombstones
│   ├── subscriptions.json       # Plugin repos + 90-day tombstones
│   ├── playlists.json           # IPTV playlists + 90-day tombstones
│   ├── live_favorites.json      # Favorites + 90-day tombstones
│   ├── vod_favorites.json       # VOD favorites + 90-day tombstones
│   └── vod_history.json         # Playback progress + 90-day tombstones
└── local_manifests/             # Managed local manifest copies
```

> [!TIP]
> **90-Day Tombstones**: Deleting items on one device stamps a tombstone so stale snapshots on other devices never resurrect deleted sources during WebDAV merges. Full `.zip` backups and AngelLive / SimpleLive JSON imports are built in.

## 5. Hidden NSFW Toggle (Tap Version 5 Times)

Items tagged with `meta.nsfw: true` are hidden across Extensions, import selection, VOD home, search, and Rust backend dispatch by default.

1. Open **Settings → General → About**.
2. Tap the version pill (e.g. `v0.0.1`) **5 times within 2.5 seconds**.
3. Toggle **Enable NSFW Content** on to immediately reveal already-imported NSFW manifest entries without re-importing.

> [!WARNING]
> `allowNsfw` is stored strictly in `local/device.json` and is never exported or synced across devices.
