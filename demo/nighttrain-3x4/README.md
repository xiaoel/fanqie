# 夜行慢车 · 小红书竖版 22.5s

用 [onetake](https://github.com/feitangyuan/onetake) 做的 3:4 竖版介绍片，画面用产品真实的水彩素材与真实页面截图。

- `nighttrain-3x4-2160x2880-male.mp4` — **2160×2880 · 60 fps · 22.5 s**（豆包男声·阳光青年·开心，发布用）
- `nighttrain-3x4-2160x2880-vo.mp4` — 2160×2880 · 60 fps（Edge 女声版）
- `nighttrain-3x4-2160x2880.mp4` — 2160×2880 · 60 fps · 22.5 MB（无配音版）
- `nighttrain-3x4-1080x1440-male.mp4` — 1080×1440 · 30 fps（豆包男声预览）
- `nighttrain-3x4-1080x1440-vo.mp4` — 1080×1440 · 30 fps（Edge 女声预览）
- `nighttrain-3x4.mp4` — 1080×1440 · 30 fps · 8.9 MB（无配音预览）
- `poster-2160x2880.png` — 高清封面帧（月夜麦田，可直接当小红书封面）
- `poster.png` — 1080 封面帧
- `contact.png` — 6 帧缩略
- `source/` — 合成源码（`comp-3x4.html` + `comp-3x4.js` + `motion.js` + `sfx_score.py` + 页面截图）

## 配音

中文女声口播（Edge TTS · zh-CN-XiaoyiNeural，语速 +36%），与画面字幕逐句对齐：

| 时间 | 台词 |
|---|---|
| 0.45 | 天啊，我挖到个宝藏软件！ |
| 3.05 | 把二十五分钟，坐成一段旅程。 |
| 5.85 | 专注越久，车窗外走得越远。 |
| 8.80 | 没有排行榜，也完全免费。 |
| 11.95 | 十二套手绘窗景，随时换一扇。 |
| 14.80 | 走过的每一程，都留在手账里。 |
| 17.55 | 雨声炉火，自己调。 |
| 20.30 | 下一班，正在等你。 |

音效在配音段自动压低了 62%，人声峰值 −3.6 dBFS，无削波。

**豆包男声版**：`multi_male_yangguangqingnian_v3_uranus_bigtts`，情感 `happy`，语速 1.15，用 `doubao-tts` skill 生成；
台词与时间轴在 `source/vo_doubao/lines.json`，混音脚本 `source/vo_doubao/mix_doubao.py`。
生成与混音脚本：`source/make_vo.py`、`source/mix_vo.py`，成品音轨 `source/vo_mix.wav`。

## 结构

| 时间 | 段落 | 画面 | 文案 |
|---|---|---|---|
| 0.0–2.4 | 报幕 | 车票落在奶白纸上 | 夜行慢车 / 把 25 分钟，坐成一段旅程 / 完全免费 · 无广告 · 无需登录 |
| 2.4–3.0 | 转场 | 镜头推进火漆印，封印打开成窗景 | — |
| 3.1–11.4 | 四季旅程 | 星夜近郊 → 月夜麦田 → 雪山隧道 → 海上日出 | 专注时长，决定窗外的风景 / 专注越久，车窗外走得越远 / 没有排行榜，也完全免费 / 每一程，到站都盖一枚火漆印 |
| 11.9–14.3 | 皮肤市场 | 真实页面，12 套手绘窗景 | 12 套手绘窗景，随时换一扇 |
| 14.3–16.3 | 手账足迹 | 真实页面，里程 / 路线 / 印章 | 走过的每一程，都留在手账里 |
| 16.3–18.1 | 轻声工坊 | 真实页面，雨声 / 炉火 / 钟摆 | 雨声、炉火、钟摆，自己调 |
| 18.1–19.0 | 转场 | 太阳收成火漆红 | — |
| 19.0–22.5 | 品牌卡 | 火漆红 | 完全免费 · 无广告 / 夜行慢车 / 下一班，正在等你。 / 专注计时 · 皮肤市场 · 手账足迹 |

“完全免费”一共出现 4 次：开场副题、第 3 段讲解、页面段常驻角标、结尾徽章。

## 小红书规格

| 项 | 值 |
|---|---|
| 比例 | 3:4 |
| 分辨率 | 2160×2880（2×）/ 预览版 1080×1440 |
| 帧率 | 60 fps（预览版 30 fps） |
| 编码 | H.264 / mp4 |
| 时长 | 22.5 s |
| 音频 | AAC 48 kHz |

## 重新渲染

```bash
cd <onetake 仓库>
python scripts/render.py <此目录>/source/comp-3x4.html --out out.mp4 \
       --sfx <此目录>/source/sfx.wav --width 1080 --height 1440
```

`source/art/` 里需要放：`wenkai.woff2`、`page_market.png`、`page_atlas.png`、`page_workshop.png`，
以及本项目 `public/art/scene_*.jpg` 四张。

## 许可证 · 重要

onetake 是 **PolyForm Noncommercial 1.0.0**：个人、学习、研究免费，**不允许商业使用**。
账号有流量分成、广告、带货或商单时通常属于商业用途，需要购买 [onetake Pro](https://onetakemotion.com)（$79）。
本片仅用于评估与试看。
