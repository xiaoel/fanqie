# 夜行慢车 · 15s demo

用 [onetake](https://github.com/feitangyuan/onetake) 做的一条 15 秒概念短片，素材是 `public/art/` 里的水彩原图。

- `nighttrain-15s.mp4` — 1920×1080 · 30 fps · h264 · 带音效 · 15.0 s
- `poster.png` — 封面帧
- `contact.png` — 6 帧缩略
- `source/` — 合成源码（`comp.html` + `comp.js` + `motion.js` + `sfx_score.py`）

## 片子讲什么

> 一张车票上的火漆封印打开成整片夜行风景，四季从同一个圆里长出来。

计时器每过一站跳一次（25:00 → 17:42 → 11:24 → 05:06 → 00:00），专注时长决定窗外是哪片风景（25 分钟星夜近郊 / 45 分钟月夜麦田 /
90 分钟雪山隧道 / 120 分钟海上日出），最后太阳收成火漆红，落成品牌卡。


## 片中文案

| 时间 | 文字 |
|---|---|
| 0.24 | 夜行慢车（NIGHT TRAIN · 绘本窗边心流伴侣） |
| 0.55 / 0.92 | 把 25 分钟 / 坐成一段旅程 |
| 1.85 | 专注越久，窗外的风景越远。 |
| 3.30 | 专注时长，决定窗外的风景 |
| 5.70 | 专注越久，车窗外走得越远 |
| 7.80 | 没有排行榜，只有一扇窗和一只猫 |
| 9.90 | 每一程，到站都盖一枚火漆印 |
| 12.12 | 夜行慢车 / NIGHT TRAIN |
| 13.38 | 下一班，正在等你。 |
| 13.92 | 专注计时 · 皮肤市场 · 手账足迹 |

## 重新渲染

```bash
cd <onetake 仓库>
python scripts/render.py <此目录>/source/comp.html --out draft.mp4 --sfx <此目录>/source/sfx.wav
```

`comp.html` 引用 `art/scene_*.jpg`（来自本项目 `public/art/`）与 `art/wenkai.woff2`，渲染前把这两个
目录放到 `source/` 下即可。

## 许可证 · 重要

onetake 是 **PolyForm Noncommercial 1.0.0**：个人、学习、研究免费，**不允许商业使用**。
自媒体账号一旦有流量分成、广告、带货或商单，通常就属于商业用途。要商用需要购买
[onetake Pro](https://onetakemotion.com)（一次性 $79，含商业授权与每部片子的源码）。
本 demo 仅用于评估与试看。