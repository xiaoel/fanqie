import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { invoke } from '@tauri-apps/api/core';
import { Download, Sparkles, Check, Copy, X } from 'lucide-react';
import { CustomSkin, FocusSessionRecord, FocusTag } from '../types';
import { formatMinutesHuman, getStationById, LANDSCAPE_META, STATIONS } from '../data/stations';
import { resolveSkinMeta } from '../data/skins';
import { isDesktopRuntime } from '../utils/desktopWindow';

interface SharePosterCardProps {
  records: FocusSessionRecord[];
  tags: FocusTag[];
  activeSkinId: string;
  customSkins?: CustomSkin[];
}

interface RecentDayLamp {
  key: string;
  dateLabel: string;
  minutes: number;
  level: 0 | 1 | 2 | 3 | 4;
}

interface GeneratedPoster {
  previewUrl: string;
  blob: Blob;
  filename: string;
}

function formatLocalDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatShortJournalDate(d: Date): string {
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yy}.${mm}.${dd}`;
}

function buildLast12DaysStats(records: FocusSessionRecord[]): RecentDayLamp[] {
  const minutesByDay = new Map<string, number>();
  records.forEach((rec) => {
    const d = new Date(rec.endedAt);
    if (Number.isNaN(d.getTime())) return;
    const key = formatLocalDateKey(d);
    const mins = Math.max(0, Math.round(rec.durationSec / 60));
    minutesByDay.set(key, (minutesByDay.get(key) ?? 0) + mins);
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const days: RecentDayLamp[] = [];
  for (let offset = 11; offset >= 0; offset -= 1) {
    const cur = new Date(today);
    cur.setDate(today.getDate() - offset);
    const key = formatLocalDateKey(cur);
    const minutes = minutesByDay.get(key) ?? 0;

    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (minutes >= 90) level = 4;
    else if (minutes >= 55) level = 3;
    else if (minutes >= 25) level = 2;
    else if (minutes > 0) level = 1;

    days.push({
      key,
      dateLabel: `${cur.getMonth() + 1}月${cur.getDate()}日`,
      minutes,
      level,
    });
  }
  return days;
}

function lampColorForLevel(level: 0 | 1 | 2 | 3 | 4): string {
  switch (level) {
    case 1:
      return '#D8E3CE';
    case 2:
      return '#B6C9A5';
    case 3:
      return '#88A77E';
    case 4:
      return '#5D8056';
    default:
      return 'rgba(142, 95, 61, 0.11)';
  }
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (iw <= 0 || ih <= 0) return;

  const targetRatio = w / h;
  const srcRatio = iw / ih;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;

  if (srcRatio > targetRatio) {
    sw = ih * targetRatio;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / targetRatio;
    sy = (ih - sh) / 2;
  }

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized || maxLines <= 0) return y;

  const chars = Array.from(normalized);
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const candidate = current + ch;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
      continue;
    }

    if (lines.length + 1 >= maxLines) {
      let truncated = current;
      while (truncated.length > 0 && ctx.measureText(`${truncated}…`).width > maxWidth) {
        truncated = truncated.slice(0, -1);
      }
      lines.push(`${truncated}…`);
      current = '';
      break;
    }

    if (current.length > 0) {
      lines.push(current);
      current = ch === ' ' ? '' : ch;
    } else {
      lines.push(ch);
      current = '';
    }
  }

  if (current.length > 0 && lines.length < maxLines) {
    lines.push(current);
  }

  lines.forEach((line, idx) => {
    ctx.fillText(line, x, y + idx * lineHeight);
  });

  return y + lines.length * lineHeight;
}

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function triggerBrowserBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 2000);
}

export const SharePosterCard: React.FC<SharePosterCardProps> = ({
  records,
  tags,
  activeSkinId,
  customSkins = [],
}) => {
  const [exporting, setExporting] = useState(false);
  const [generatedPoster, setGeneratedPoster] = useState<GeneratedPoster | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  const previewUrlRef = useRef<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const hasRecords = records.length > 0;
  const totalSec = useMemo(
    () => records.reduce((sum, r) => sum + Math.max(0, r.durationSec), 0),
    [records]
  );
  const totalKm = useMemo(
    () => Math.round(records.reduce((sum, r) => sum + Math.max(0, r.distanceKm), 0) * 10) / 10,
    [records]
  );
  const unlockedStations = useMemo(
    () => new Set(records.map((r) => r.stationId)).size,
    [records]
  );
  const recent12Days = useMemo(() => buildLast12DaysStats(records), [records]);

  const latest = records[0] ?? null;
  const skinMeta = useMemo(
    () => resolveSkinMeta(latest?.skinId ?? activeSkinId, customSkins),
    [latest?.skinId, activeSkinId, customSkins]
  );

  const coverImageUrl =
    latest && skinMeta.isAutoDynamic
      ? LANDSCAPE_META[latest.landscape].sceneImage
      : skinMeta.imageUrl;

  const headerStationLabel = latest
    ? `最新停靠 · ${latest.stationName}`
    : `当前窗景 · ${skinMeta.stationName}`;

  const ticketBadgeLabel = latest ? latest.ticketNo : formatShortJournalDate(new Date());

  const latestTag = latest?.tagId ? tags.find((t) => t.id === latest.tagId) ?? null : null;

  const displayQuote = latest
    ? latest.note.trim() || getStationById(latest.stationId).stampQuote
    : '选好喜欢的窗景，开启第一程静谧专注吧';

  const summaryLine = hasRecords
    ? `已点亮 ${unlockedStations}/${STATIONS.length} 座车站 · 收藏 ${records.length} 张车票${
        latestTag ? ` · #${latestTag.name}` : ''
      }`
    : `已点亮 0/${STATIONS.length} 座车站 · 等待开启第一程`;

  const saveBlobToDevice = async (blob: Blob, filename: string): Promise<string> => {
    if (isDesktopRuntime()) {
      const arrayBuffer = await blob.arrayBuffer();
      const bytes = Array.from(new Uint8Array(arrayBuffer));
      const savedPath = await invoke<string>('save_poster_image', { filename, bytes });
      return `已保存至下载目录：${savedPath}`;
    }
    triggerBrowserBlobDownload(blob, filename);
    return '已保存至浏览器下载目录';
  };

  const renderPosterToBlob = async (): Promise<GeneratedPoster> => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('绘图环境暂不可用');
    }

    const coverImg = await loadImageSafe(coverImageUrl);

    // Warm cream watercolor paper background
    ctx.fillStyle = '#FAF4E8';
    ctx.fillRect(0, 0, 900, 1200);

    // Double hand-drawn sketch frame
    ctx.strokeStyle = 'rgba(142, 95, 61, 0.36)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(36, 36, 828, 1128);
    ctx.strokeStyle = 'rgba(120, 153, 113, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(48, 48, 804, 1104);

    // Top Header
    ctx.fillStyle = '#8E5F3D';
    ctx.font = '600 20px "PingFang SC", "Microsoft YaHei UI", sans-serif';
    ctx.fillText('夜行慢车 · 绘本手账', 80, 106);

    ctx.fillStyle = '#2C303D';
    ctx.font = '700 42px "Songti SC", "Noto Serif SC", Georgia, serif';
    ctx.fillText('窗外慢行，桌边热茶刚好', 80, 164);

    // 16:9 Cover Illustration (center-cropped cover mode, safe fallback on error)
    if (coverImg) {
      drawCoverImage(ctx, coverImg, 80, 200, 740, 416, 22);
    } else {
      ctx.fillStyle = '#EFE6D5';
      ctx.beginPath();
      ctx.roundRect(80, 200, 740, 416, 22);
      ctx.fill();
      ctx.fillStyle = '#8E5F3D';
      ctx.font = '600 26px "Songti SC", "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText(skinMeta.stationName, 450, 418);
      ctx.textAlign = 'start';
    }
    ctx.strokeStyle = 'rgba(142, 95, 61, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(80, 200, 740, 416, 22);
    ctx.stroke();

    // Vintage Cream Ticket Summary Panel
    ctx.fillStyle = '#FCF7EC';
    ctx.beginPath();
    ctx.roundRect(80, 646, 740, 326, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(142, 95, 61, 0.34)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top station row (strictly clamped to left 490px so it never touches the right wax stamp)
    ctx.fillStyle = '#7A6E5E';
    ctx.font = '600 20px "PingFang SC", "Microsoft YaHei UI", sans-serif';
    drawWrappedText(ctx, headerStationLabel, 114, 694, 490, 26, 1);

    ctx.fillStyle = '#8E5F3D';
    ctx.font = '500 18px "PingFang SC", "Microsoft YaHei UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(ticketBadgeLabel, 784, 694);
    ctx.textAlign = 'start';

    // Metrics Row (left zone safely clear of stamp at x=722)
    ctx.fillStyle = '#2C303D';
    ctx.font = '700 44px "PingFang SC", "Microsoft YaHei UI", sans-serif';
    ctx.fillText(formatMinutesHuman(totalSec), 114, 764);

    ctx.fillStyle = '#C85A42';
    ctx.fillText(`${totalKm} km`, 376, 764);

    ctx.fillStyle = '#7A6E5E';
    ctx.font = '500 17px "PingFang SC", "Microsoft YaHei UI", sans-serif';
    ctx.fillText('累计心流时长', 114, 796);
    ctx.fillText('累计驶行里程', 376, 796);

    // Dashed Divider
    ctx.setLineDash([8, 7]);
    ctx.strokeStyle = 'rgba(112, 82, 56, 0.28)';
    ctx.beginPath();
    ctx.moveTo(112, 826);
    ctx.lineTo(788, 826);
    ctx.stroke();
    ctx.setLineDash([]);

    // Quote (wrapped safely within 490px width, up to 2 lines, never overlaps stamp)
    ctx.fillStyle = '#4E4840';
    ctx.font = 'italic 22px "Songti SC", "Noto Serif SC", Georgia, serif';
    drawWrappedText(ctx, `“${displayQuote}”`, 114, 868, 490, 31, 2);

    // Bottom Summary (wrapped safely within 490px width, 1 line)
    ctx.fillStyle = '#7A6E5E';
    ctx.font = '500 18px "PingFang SC", "Microsoft YaHei UI", sans-serif';
    drawWrappedText(ctx, summaryLine, 114, 944, 490, 24, 1);

    // Wax Stamp on right side (x=722, y=762; muted when 0 records, wax red when recorded)
    ctx.save();
    ctx.translate(722, 764);
    ctx.rotate(-0.18);
    const stampColor = hasRecords ? '#C85A42' : 'rgba(142, 95, 61, 0.44)';
    ctx.strokeStyle = stampColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 41, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = stampColor;
    ctx.font = '700 19px "Songti SC", "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText(hasRecords ? '准点抵达' : '待发车', 0, 6);
    ctx.restore();

    // Real Last-12-Days Lamp Strip (100% consistent with live preview card)
    ctx.fillStyle = '#847B6E';
    ctx.font = '500 16px "PingFang SC", "Microsoft YaHei UI", sans-serif';
    ctx.fillText('近 12 日点灯记录', 80, 1004);

    const tileSize = 48;
    const stepX = (740 - tileSize) / 11;
    recent12Days.forEach((day, idx) => {
      const tx = 80 + idx * stepX;
      ctx.fillStyle = lampColorForLevel(day.level);
      ctx.beginPath();
      ctx.roundRect(tx, 1018, tileSize, tileSize, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(112, 82, 56, 0.16)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    // Footer
    ctx.fillStyle = '#6C6458';
    ctx.font = '500 18px "PingFang SC", "Microsoft YaHei UI", sans-serif';
    ctx.fillText('不内卷时长，不惩罚断签 · 陪你安静把事情做完', 80, 1110);
    ctx.fillStyle = '#5D8056';
    ctx.font = '600 18px "PingFang SC", "Microsoft YaHei UI", sans-serif';
    ctx.fillText('#夜行慢车NightTrain  #绘本手账打卡', 80, 1142);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error('生成手账长图失败'));
        }
      }, 'image/png');
    });

    const filename = `nighttrain-journal-${formatLocalDateKey(new Date())}.png`;
    const previewUrl = URL.createObjectURL(blob);
    return { previewUrl, blob, filename };
  };

  const handleExportPoster = async () => {
    if (exporting) return;
    setExporting(true);
    setCopyFeedback(null);

    try {
      const poster = await renderPosterToBlob();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      previewUrlRef.current = poster.previewUrl;
      setGeneratedPoster(poster);

      try {
        const msg = await saveBlobToDevice(poster.blob, poster.filename);
        setSaveFeedback(msg);
      } catch {
        setSaveFeedback('长图已生成，可点击下方按钮复制或重新保存');
      }
    } catch {
      setSaveFeedback('生成手账长图时遇到一点小状况，请稍后再试');
    } finally {
      setExporting(false);
    }
  };

  const handleSaveAnotherCopy = async () => {
    if (!generatedPoster) return;
    try {
      const now = new Date();
      const stamp = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
      const copyFilename = `nighttrain-journal-${formatLocalDateKey(now)}-${stamp}.png`;
      const msg = await saveBlobToDevice(generatedPoster.blob, copyFilename);
      setSaveFeedback(msg);
    } catch {
      setSaveFeedback('保存失败，请尝试点击「复制图片」直接粘贴分享');
    }
  };

  const handleCopyPosterImage = async () => {
    if (!generatedPoster) return;
    const showCopyMsg = (msg: string) => {
      setCopyFeedback(msg);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopyFeedback(null);
        copyTimerRef.current = null;
      }, 2800);
    };

    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.write === 'function' &&
        typeof ClipboardItem !== 'undefined'
      ) {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': generatedPoster.blob }),
        ]);
        showCopyMsg('已复制图片，可直接粘贴分享');
      } else {
        showCopyMsg('当前环境暂不支持直接复制图片，请使用已保存的文件');
      }
    } catch {
      showCopyMsg('复制未成功，可直接使用已保存的本地长图');
    }
  };

  const handleCloseModal = () => {
    setGeneratedPoster(null);
    setCopyFeedback(null);
  };

  return (
    <>
      <div className="paper-sheet-card" style={{ padding: '18px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            marginBottom: '14px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: '11.5px', color: 'var(--wood-brown)', fontWeight: 600, letterSpacing: '0.06em' }}>
              手账长图分享
            </div>
            <div className="font-storybook-serif" style={{ fontSize: '16px', fontWeight: 700, marginTop: '2px' }}>
              复古暖纸车票手账卡片
            </div>
          </div>

          <button
            type="button"
            className="storybook-pill-primary"
            style={{ padding: '8px 16px', fontSize: '13px', opacity: exporting ? 0.72 : 1 }}
            onClick={() => void handleExportPoster()}
            disabled={exporting}
          >
            <Download size={15} />
            <span>{exporting ? '正在绘制长图…' : '导出分享长图'}</span>
          </button>
        </div>

        {/* Live 3:4 Warm Watercolor Storybook Poster Preview */}
        <div
          style={{
            maxWidth: '340px',
            minHeight: '446px',
            margin: '0 auto',
            borderRadius: '20px',
            padding: '16px',
            background: '#FAF4E8',
            border: '2px solid rgba(142, 95, 61, 0.32)',
            boxShadow: 'var(--shadow-paper)',
            color: '#2C303D',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '11px',
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '10.5px',
                color: '#8E5F3D',
                letterSpacing: '0.06em',
                fontWeight: 600,
              }}
            >
              <span>夜行慢车 · 绘本手账</span>
              <Sparkles size={12} />
            </div>
            <div className="font-storybook-serif" style={{ fontSize: '19px', fontWeight: 700, marginTop: '2px' }}>
              窗外慢行，桌边热茶刚好
            </div>
          </div>

          {/* Active Skin / Latest Trip Cover Illustration */}
          <div
            style={{
              width: '100%',
              aspectRatio: '16 / 9',
              borderRadius: '12px',
              overflow: 'hidden',
              border: '1.5px solid rgba(142, 95, 61, 0.28)',
              background: '#EFE6D5',
            }}
          >
            <img
              src={coverImageUrl}
              alt={skinMeta.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          </div>

          {/* Mini Cream Ticket Summary */}
          <div
            style={{
              background: '#FCF8EE',
              borderRadius: '14px',
              padding: '11px 12px',
              border: '1.2px solid rgba(142, 95, 61, 0.26)',
              display: 'flex',
              flexDirection: 'column',
              gap: '7px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                fontSize: '10.5px',
                color: '#7A6E5E',
              }}
            >
              <span
                style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {headerStationLabel}
              </span>
              <span className="tabular-nums" style={{ flexShrink: 0, color: '#8E5F3D', fontWeight: 600 }}>
                {ticketBadgeLabel}
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '8px',
                paddingBottom: '7px',
                borderBottom: '1.2px dashed rgba(112,82,56,0.24)',
              }}
            >
              <div>
                <div style={{ fontSize: '9.5px', color: '#7A6E5E' }}>累计心流</div>
                <div className="tabular-nums" style={{ fontSize: '17px', fontWeight: 700 }}>
                  {formatMinutesHuman(totalSec)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '9.5px', color: '#7A6E5E' }}>累计里程</div>
                <div className="tabular-nums" style={{ fontSize: '17px', fontWeight: 700, color: '#C85A42' }}>
                  {totalKm} km
                </div>
              </div>
            </div>

            <div
              style={{
                fontSize: '11.5px',
                color: '#534C43',
                fontStyle: 'italic',
                lineHeight: 1.45,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              “{displayQuote}”
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '6px',
                fontSize: '10px',
                color: '#7A6E5E',
                flexWrap: 'wrap',
              }}
            >
              <span>
                已点亮 {unlockedStations}/{STATIONS.length} 站{hasRecords ? ` · ${records.length} 张票` : ''}
              </span>
              {latestTag ? (
                <span
                  style={{
                    padding: '1px 6px',
                    borderRadius: '999px',
                    background: `${latestTag.color}26`,
                    color: '#2C303D',
                    fontWeight: 600,
                  }}
                >
                  #{latestTag.name}
                </span>
              ) : (
                <span
                  style={{
                    padding: '1px 6px',
                    borderRadius: '999px',
                    background: hasRecords ? 'rgba(200, 90, 66, 0.12)' : 'rgba(142, 95, 61, 0.1)',
                    color: hasRecords ? '#C85A42' : '#8E5F3D',
                    fontWeight: 600,
                  }}
                >
                  {hasRecords ? '准点抵达' : '待发车'}
                </span>
              )}
            </div>
          </div>

          {/* Real Last-12-Days Lamp Strip & Footer */}
          <div>
            <div style={{ fontSize: '9.5px', color: '#847B6E', marginBottom: '4px' }}>
              近 12 日点灯记录
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '4px', marginBottom: '7px' }}>
              {recent12Days.map((day) => (
                <div
                  key={day.key}
                  title={`${day.dateLabel} · ${day.minutes > 0 ? `${day.minutes} 分钟` : '未发车'}`}
                  style={{
                    aspectRatio: '1',
                    borderRadius: '3.5px',
                    background: lampColorForLevel(day.level),
                    border: '1px solid rgba(112, 82, 56, 0.16)',
                  }}
                />
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', color: '#7A6E5E' }}>
              <span>#夜行慢车NightTrain</span>
              <span>不内卷 · 绘本心流</span>
            </div>
          </div>
        </div>
      </div>

      {/* Warm Paper Generated Poster Preview Modal (portaled to body to escape ancestor transform) */}
      {generatedPoster &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 75,
              background: 'rgba(54, 40, 28, 0.42)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
              overflowY: 'auto',
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) handleCloseModal();
            }}
          >
            <div
              className="paper-sheet-card anim-sheet-up"
              style={{
                width: '100%',
                maxWidth: '460px',
                maxHeight: '92vh',
                overflowY: 'auto',
                margin: 'auto',
                padding: '16px 18px 18px',
                background: 'var(--paper-card)',
                boxShadow: '0 22px 54px rgba(54, 38, 22, 0.3)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--sage-clock)', fontWeight: 700 }}>
                    手账长图已生成
                  </div>
                  <div className="font-storybook-serif" style={{ fontSize: '17px', fontWeight: 700 }}>
                    保存或复制即可分享打卡
                  </div>
                </div>
                <button
                  type="button"
                  className="paper-whisper-chip"
                  style={{ padding: '4px 10px' }}
                  onClick={handleCloseModal}
                  aria-label="关闭长图预览"
                >
                  <X size={14} />
                  <span>关闭</span>
                </button>
              </div>

              {saveFeedback && (
                <div
                  style={{
                    padding: '8px 11px',
                    borderRadius: '11px',
                    background: 'var(--sage-soft)',
                    border: '1px solid var(--sage-deep)',
                    color: 'var(--ink-primary)',
                    fontSize: '12px',
                    lineHeight: 1.45,
                    wordBreak: 'break-all',
                  }}
                >
                  {saveFeedback}
                </div>
              )}

              <div
                style={{
                  borderRadius: '14px',
                  overflow: 'hidden',
                  border: '1.5px solid var(--paper-border)',
                  background: '#FAF4E8',
                  display: 'flex',
                  justifyContent: 'center',
                }}
              >
                <img
                  src={generatedPoster.previewUrl}
                  alt="夜行慢车手账分享长图"
                  style={{
                    width: '100%',
                    maxHeight: '56vh',
                    objectFit: 'contain',
                    display: 'block',
                  }}
                />
              </div>

              {copyFeedback && (
                <div
                  style={{
                    textAlign: 'center',
                    fontSize: '12px',
                    color: 'var(--sage-clock)',
                    fontWeight: 600,
                  }}
                >
                  {copyFeedback}
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="storybook-pill-primary"
                  style={{ flex: '1 1 130px', padding: '9px 14px', fontSize: '13px' }}
                  onClick={() => void handleCopyPosterImage()}
                >
                  {copyFeedback?.includes('已复制') ? <Check size={14} /> : <Copy size={14} />}
                  <span>复制图片</span>
                </button>

                <button
                  type="button"
                  className="storybook-pill-secondary"
                  style={{ flex: '1 1 110px', padding: '9px 14px', fontSize: '13px' }}
                  onClick={() => void handleSaveAnotherCopy()}
                >
                  <Download size={14} />
                  <span>再存一份</span>
                </button>

                <button
                  type="button"
                  className="storybook-pill-secondary"
                  style={{ padding: '9px 14px', fontSize: '13px' }}
                  onClick={handleCloseModal}
                >
                  <span>关闭</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
