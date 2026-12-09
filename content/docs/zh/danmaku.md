---
title: 双轨弹幕系统与协议指南
description: 详解 Kinovox 点播时间轴弹幕匹配链路、三大原生解析格式，以及直播间 plugin_js_v1 WebSocket 实时状态机。
---

Kinovox 内置两套独立且互不干扰的原生弹幕系统：**面向电影/剧集/番剧的「点播时间轴弹幕引擎」** 与 **面向直播间的「实时协议状态机 (`plugin_js_v1`)」**。渲染、弹道防重叠碰撞、字体描边、透明度和屏蔽关键词全部由原生 Rust/UI 驱动。

## 一、点播时间轴弹幕（VOD Timed Danmaku）

进入点播播放器后，Rust 弹幕调度器会自动根据剧集标题、年份、集数和播放链接，按**三级优先级链路**收集与匹配弹幕轨道：

1. **片源随片自带轨道（最高优先级）**：`KinovoxVod.play()` 直接返回的 `danmakuTracks[]`（可同时包含外部 `url` 或内联 `comments[]`）。常见于 AcFun / 哔哩哔哩等官方直连源。
2. **Manifest 声明式弹幕源（`http_api` / `script_js`）**：
   - 遍历所有已启用的 `capabilities` 含 `"danmaku"` 且未被 `nsfw` 隐藏的条目；
   - 若当前播放的影视源在 `vod.danmakuIds` 中引用了某弹幕源 ID，则按数组顺序授予 **`+10,000` 优先级加权**；其余启用弹幕源按 `danmaku.priority` 降序排队。
3. **设置页自定义弹幕库 API**：读取用户配置中的 `vodDanmakuApiUrl`（完全兼容自部署 `danmu_api` 和弹弹Play 接口），且该配置随云端备份跨设备同步。

### 片名清洗与手动重绑

自动匹配前，引擎通过 `clean_media_title` 自动清洗剧名中的噪音词（先剥离 `[]`/`【】`/`()` 括号片段与 `第X季`/`Season N`/`SNN`，再移除 `4K`、`1080P`、`720P`、`HDR`、`BD`、`HD`、`国语`、`粤语`、`日语`、`英语`、`双语`、`中字`、`中文字幕`、`完结`、`全集`、`未删减`、`高清`、`修复版` 等标签），并从集数标题提取 `episodeNumber`；用户在播放 HUD 中也可以随时使用「**搜索弹幕**」切换匹配条目或微调时间偏移（如 `±0.5s` / `±2s`），绑定结果按剧集持久化记忆。

### 原生支持的 3 种时间轴格式

当 `format` 为 `"auto"`（默认）或显式指定以下值时，HTTP 请求层会自动处理 `gzip`/`deflate` 传输压缩，随后 Rust 解析器根据解码后的 UTF-8 内容自动嗅探并解析以下 3 种格式：

#### 1. `bilibili_xml`（B 站标准 XML）

`<d p="时间(秒),模式(1-3滚动 4底部 5顶部),字号,24位RGB十进制色值,...">正文</d>`：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<i>
  <d p="12.500,1,25,16777215,1700000000,0,user1,1">前方高能名场面</d>
  <d p="45.200,5,25,16711680,1700000001,0,user2,2">顶部红字提醒</d>
</i>
```

#### 2. `dandanplay_json`（弹弹Play / `danmu_api`）

```json
{
  "comments": [
    { "cid": 1001, "p": "12.50,1,16777215", "m": "弹弹Play 滚动弹幕" },
    { "cid": 1002, "p": "30.00,4,65535", "m": "底部蓝色弹幕" }
  ]
}
```

#### 3. `dplayer_json`

```json
{
  "code": 0,
  "data": [
    [12.5, 0, 16777215, "user1", "DPlayer 滚动弹幕"],
    [25.0, 1, "#ff4d4f", "user2", "DPlayer 顶部红字"]
  ]
}
```

### 接入点播弹幕源

#### 方式 A：`driver: "http_api"`（零代码接入 `danmu_api` / 弹弹Play）

```json
{
  "schema": "kinovox.manifest/v1",
  "id": "my-danmaku-sources",
  "name": "弹幕提供源",
  "items": [
    {
      "id": "selfhosted-danmu",
      "name": "我的 danmu_api",
      "driver": "http_api",
      "capabilities": ["danmaku"],
      "source": { "url": "https://danmu.example.com/your-token" },
      "danmaku": {
        "protocol": "danmu_api",
        "format": "dandanplay_json",
        "priority": 120,
        "autoMatch": true
      }
    }
  ]
}
```

#### 方式 B：`driver: "script_js"`（自定义脚本搜片拉取）

实现 `searchDanmaku` 与 `getDanmaku`：

```js
/// <reference path="../sdk/kinovox-sdk.d.ts" />
globalThis.KinovoxVod = {
  async searchDanmaku({ keyword, year, season, config }) {
    const res = await Host.http.get("https://dm.example.com/search", {
      params: { q: keyword }
    });
    return {
      matches: (res.json().items || []).map((it) => ({
        episodeId: String(it.epId),
        animeTitle: it.title,
        episodeTitle: it.epName,
        episodeNumber: it.epNum || 1,
        commentCount: it.count || 0
      }))
    };
  },

  async getDanmaku({ episodeId, title, episode, playUrl, config }) {
    // 方式 1：直接返回标准化的 TimedDanmakuComment[]
    const res = await Host.http.get("https://dm.example.com/ep/" + episodeId);
    return {
      comments: res.json().list.map((c) => ({
        timeSec: Number(c.t),
        mode: c.pos === "top" ? 1 : c.pos === "bottom" ? 2 : 0, // 0=滚动, 1=顶部, 2=底部
        color: c.rgb || 16777215, // 24位 RGB 整数
        text: c.text
      }))
    };
    // 方式 2：也可以直接返回 { url: "https://.../comment.xml", format: "bilibili_xml" }
  }
};
```

---

## 二、直播实时弹幕状态机（`plugin_js_v1`）

当直播插件（`LiveParsePlugin`）的 `getDanmaku({ roomId, userId })` 返回结构中包含 `runtime: { driver: "plugin_js_v1" }` 时，**Rust 弹幕工作线程负责全部原生 WebSocket I/O 与心跳调度**，并从 `LiveParsePlugin`（或 `module.exports`）上调用以下 5 个同步无阻塞状态机回调（由 JS 侧自行以 `connectionId` 映射表维护会话状态）：

| 回调函数（`LiveParsePlugin.*`） | 触发时机与入参 | 返回契约 |
| :--- | :--- | :--- |
| `createDanmakuSession(payload)` | 建连之前初始化：`{ connectionId, protocolId, protocolVersion, roomId, userId, args, headers, transport }` | `{ writes?, timer?, poll?, messages? }` |
| `onDanmakuOpen(payload)` | WebSocket 握手成功：`{ connectionId }` | 下发认证包 `writes` 与定时器 `{ mode: "heartbeat", intervalMs }` |
| `onDanmakuFrame(payload)` | 收到服务端消息帧：`{ connectionId, frameType: "binary" \| "text", bytesBase64?, text? }` | `{ writes?, timer?, poll?, messages? }` |
| `onDanmakuTick(payload)` | 到达 `intervalMs` 心跳间隔：`{ connectionId, reason }` | `{ writes?, timer?, poll?, messages? }` |
| `destroyDanmakuSession(payload)` | 离开直播间或断线清理：`{ connectionId, reason }` | `void` |

### 实时弹幕脚本示例（带 zlib 解包与表情混排）

```js
// preloadScripts: ["danmaku.js"] —— 挂载在 LiveParsePlugin（不可挂在顶层孤立全局函数）
(function () {
  const sessions = new Map();
  const plugin = (globalThis.LiveParsePlugin = globalThis.LiveParsePlugin || {});

  plugin.createDanmakuSession = function ({ connectionId, roomId, args }) {
    sessions.set(connectionId, { roomId: Number(roomId), token: (args && args.token) || "" });
    return {};
  };

  plugin.onDanmakuOpen = function ({ connectionId }) {
    const s = sessions.get(connectionId);
    if (!s) return {};
    const authBody = JSON.stringify({ roomid: s.roomId, key: s.token, protover: 2 });
    return {
      writes: [{ kind: "binary", bytesBase64: buildWsPacket(7, authBody) }],
      timer: { mode: "heartbeat", intervalMs: 30000 }
    };
  };

  plugin.onDanmakuTick = function () {
    return {
      writes: [{ kind: "binary", bytesBase64: buildWsPacket(2, "[heartbeat]") }]
    };
  };

  plugin.onDanmakuFrame = function ({ frameType, bytesBase64 }) {
    if (frameType !== "binary" || !bytesBase64) return { messages: [] };
    const rawBytes = Host.crypto.base64DecodeBytes(bytesBase64);
    // 若协议为 zlib 压缩包，直接调用 Rust 原生解压（毫秒级零卡顿）
    const plainBytes = isZlibBody(rawBytes)
      ? Host.runtime.inflateZlib(rawBytes.slice(16))
      : rawBytes;

    // 支持纯文本 + 内嵌表情图混合 segments：
    const messages = parsePackets(plainBytes);
    return { messages };
  };

  plugin.destroyDanmakuSession = function ({ connectionId }) {
    sessions.delete(connectionId);
  };
})();
```

每条直播 `DanmakuMessage` 兼容字段：`nickname` / `userName`、`text`、`color`（`"#RRGGBB"` 或数字色值）、可选 `image: { url, alt?, width?, height? }` 或图文混排数组 `segments: [{ type: "text" | "image", text?, url?, alt? }]`。
