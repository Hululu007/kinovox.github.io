# Migration Cheatsheet (Python / TVBox / drpy / CMS / AngelLive -> LiveDeck)

## 1. Python Spider / CatVod / FongMi -> `LiveDeckVod`
- `homeContent(filter)` -> `LiveDeckVod.home({ config })` -> `{ categories, featured }`
- `categoryContent(tid, pg, filter, extend)` -> `LiveDeckVod.category({ categoryId, page, filters, config })` -> `{ items, page, hasMore }`
- `searchContent(key, quick, pg)` -> `LiveDeckVod.search({ keyword, page, config })` -> `{ items, page, hasMore }`
- `detailContent(ids)` -> `LiveDeckVod.detail({ vodId, config })` -> `SdkVodDetail`
- `playerContent(flag, id, vipFlags)` -> `LiveDeckVod.play({ vodId, sourceId, episodeId, playData, config })` -> `SdkMediaPlayResult`
- `localProxy(params)` -> Return `livedeck-proxy://<path>?...` in `play()` and handle `LiveDeckVod.proxy({ path, query, params, headers, config })`

### Field Rename Mapping
- `vod_id` -> `vodId`
- `vod_name` -> `title`
- `vod_pic` -> `poster`
- `vod_remarks` -> `remark`
- `vod_content` -> `synopsis`
- `vod_actor` -> `actors` (`string[]`)
- `vod_director` -> `directors` (`string[]`)
- `vod_play_from` + `vod_play_url` -> `Host.text.parseDelimitedSources(playFrom, playUrl)` -> `sources`

## 2. Standard Library Replacements
- `requests` / `aiohttp` -> `await Host.http.get / post / batch`
- `BeautifulSoup` / `pyquery` / `lxml` -> `Host.html.selectAll / xpath / pdfa / pdfh / pd`
- `pycryptodome` / `CryptoJS` -> `Host.crypto.*`
- `opencc` -> `Host.text.s2t` / `Host.text.t2s`
- `gzip` / `zlib` / `gbk` -> `Host.codec.gzipDecompress` / `Host.codec.decodeText(bytes, "gb18030")`

## 3. Declarative Conversions (Zero JS)
- TVBox `type: 0` or `type: 1` (MacCMS V10 JSON/XML) -> `driver: "cms"`, `capabilities: ["vod"]`
- TVBox `type: 4` -> `driver: "t4"`, `capabilities: ["vod"]`
- `danmu_api` / DandanPlay -> `driver: "http_api"`, `capabilities: ["danmaku"]`, `danmaku: { protocol: "danmu_api" | "dandanplay", priority: 100, autoMatch: true }`
