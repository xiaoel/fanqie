# nighttrain-15s · 车票穿过四季

A 15 s demo for **夜行慢车 / NightTrain**, made with [onetake](https://github.com/feitangyuan/onetake)
(PolyForm Noncommercial 1.0.0 — noncommercial use only).

## The concept

> 一张车票上的火漆封印打开成整片夜行风景，四季从同一个圆里长出来。

The product's real mechanic is the story: focus duration decides which landscape you ride through
(25 min 星夜近郊 / 45 min 月夜麦田 / 90 min 雪山隧道 / 120 min 海上日出). The film never leaves the
train window, and the clock counts 25:00 → 00:00 across the whole ride.

## 文案 / 报幕

| 时间 | 位置 | 文字 |
|---|---|---|
| 0.24 | 左上 · 报幕 | 夜行慢车（NIGHT TRAIN · 绘本窗边心流伴侣） |
| 0.55 / 0.92 | 左上 · 主张 | 把 25 分钟 / 坐成一段旅程 |
| 1.85 | 左上 · 副题 | 专注越久，窗外的风景越远。 |
| 3.30 | 顶部 · 讲解 | 专注时长，决定窗外的风景 |
| 5.70 | 顶部 · 讲解 | 专注越久，车窗外走得越远 |
| 7.80 | 顶部 · 讲解 | 没有排行榜，只有一扇窗和一只猫 |
| 9.90 | 顶部 · 讲解 | 每一程，到站都盖一枚火漆印 |
| 12.12 | 居中 · 品牌 | 夜行慢车 / NIGHT TRAIN |
| 13.38 | 居中 · 收尾 | 下一班，正在等你。 |
| 13.92 | 居中 · 功能标签 | 专注计时 · 皮肤市场 · 手账足迹 |

## Beat sheet

| t | beat | what moves | what is still | what carries |
|---|---|---|---|---|
| 0.00–2.00 | 车票落在桌上 | 三条字从下方弹落，琥珀色横线画出 | 纸面大留白 | 车票 |
| 2.00–2.45 | 推近火漆印 | 整张桌子以印章为原点放大 1.0→1.55 | 印章本身不动 | 印章（镜头原点） |
| 2.45–2.95 | 封印打开世界 | 圆从印章处张开到满幅 | 纸面 | 同一个圆（iris） |
| 3.12–5.55 | 星夜近郊 · 25 分钟 | 计时显示 25:00，画面缓慢推 5% | 推完后完全静止 | 计时器 / 车厢 |
| 5.55–7.65 | 月夜麦田 · 45 分钟 | 新风景从月光处张开，计时跳到 17:42 | — | 光点（iris） |
| 7.65–9.75 | 雪山隧道 · 90 分钟 | 从雪峰光点张开，计时跳到 11:24 | — | 光点 |
| 9.75–11.45 | 海上日出 · 120 分钟 | 从日出处张开，计时跳到 05:06，随后 00:00 到站 | 日出静止 | 太阳 |
| 11.45–12.05 | 日落成印 | 太阳扩大成火漆红，覆盖全幅 | — | 太阳 → 品牌底色 |
| 12.12–15.00 | 品牌卡 | 四个字逐字落下（落地压扁） | 13.5 后全静止 | 火的颜色 |

## Files

| file | what |
|---|---|
| `comp.html` / `comp.js` | the composition — every value is `f(t)`, `window.__seek(t)` |
| `motion.js` | onetake's move library (`window.OM`) |
| `art/scene_*.jpg` | the product's own watercolour art, copied from `public/art/` |
| `art/wenkai.woff2` | LXGW WenKai subset to the 189 glyphs this film sets (OFL) |
| `sfx_score.py` | the score — 29 events, five materials, one room |
| `draft.mp4` | 1920×1080 · 30 fps · h264 · 180° shutter motion blur |

## Numbers

- 450 frames, adaptive shutter samples sized by `window.__motion` (gap 6 px, 4–48 captures/frame)
- carry score **1.00** (`probe.py`: 1 boundary, carried)
- peak move 162 px/frame at 30 fps — rendered with the real shutter, not a CSS blur
- sound peak −8 dBFS, 48 kHz stereo

## Rebuild

```bash
cd onetake
python scripts/stills.py cases/nighttrain-15s/comp.html --times 1.6,3.4,6.3 --out stills.png
python scripts/probe.py cases/nighttrain-15s/comp.html
cd cases/nighttrain-15s && python sfx_score.py && cd ../..
python scripts/render.py cases/nighttrain-15s/comp.html --out cases/nighttrain-15s/draft.mp4 \
       --sfx cases/nighttrain-15s/sfx.wav
```

Requires `ffmpeg`/`ffprobe`, Node, and Python with playwright + chromium, numpy, scipy, Pillow, matplotlib.