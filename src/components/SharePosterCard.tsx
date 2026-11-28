import React, { useState } from 'react';
import { Download, Sparkles, Check } from 'lucide-react';
import { FocusSessionRecord, FocusTag } from '../types';
import { formatMinutesHuman, getStationById, LANDSCAPE_META, STATIONS } from '../data/stations';

interface SharePosterCardProps {
  records: FocusSessionRecord[];
  tags: FocusTag[];
}

export const SharePosterCard: React.FC<SharePosterCardProps> = ({ records, tags }) => {
  const [downloaded, setDownloaded] = useState(false);

  const totalSec = records.reduce((s, r) => s + r.durationSec, 0);
  const totalKm = Math.round(records.reduce((s, r) => s + r.distanceKm, 0) * 10) / 10;
  const unlockedStations = new Set(records.map((r) => r.stationId)).size;
  const latest = records[0] ?? null;
  const latestStation = latest ? getStationById(latest.stationId) : STATIONS[2];
  const latestMeta = LANDSCAPE_META[latestStation.landscape];
  const latestTag = latest?.tagId ? tags.find((t) => t.id === latest.tagId) : null;

  // Offline 900x1200 Warm Storybook Watercolor Xiaohongshu 3:4 Poster PNG Export
  const handleDownloadPoster = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawPoster = (img?: HTMLImageElement) => {
      // Warm cream watercolor paper canvas
      ctx.fillStyle = '#FAF4E8';
      ctx.fillRect(0, 0, 900, 1200);

      // Subtle double hand-drawn sketch frame
      ctx.strokeStyle = 'rgba(142, 95, 61, 0.36)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(36, 36, 828, 1128);
      ctx.strokeStyle = 'rgba(120, 153, 113, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(48, 48, 804, 1104);

      // Header
      ctx.fillStyle = '#8E5F3D';
      ctx.font = '600 20px sans-serif';
      ctx.fillText('NIGHTTRAIN · 夜行慢车绘本手账', 80, 108);

      ctx.fillStyle = '#2C303D';
      ctx.font = '700 42px serif';
      ctx.fillText('窗外慢行，桌边热茶刚好', 80, 166);

      // Embedded 16:9 Watercolor Scene Illustration
      if (img) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(80, 200, 740, 416, 22);
        ctx.clip();
        ctx.drawImage(img, 80, 200, 740, 416);
        ctx.restore();
        ctx.strokeStyle = 'rgba(142, 95, 61, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(80, 200, 740, 416, 22);
        ctx.stroke();
      }

      // Vintage Cream Ticket Card below illustration
      ctx.fillStyle = '#FCF7EC';
      ctx.beginPath();
      ctx.roundRect(80, 648, 740, 326, 22);
      ctx.fill();
      ctx.strokeStyle = 'rgba(142, 95, 61, 0.34)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#7A6E5E';
      ctx.font = '500 20px sans-serif';
      ctx.fillText(`最新停靠 · ${latestStation.name}（${latestMeta.label}）`, 116, 704);

      ctx.fillStyle = '#2C303D';
      ctx.font = '700 48px sans-serif';
      ctx.fillText(formatMinutesHuman(totalSec), 116, 780);

      ctx.fillStyle = '#C85A42';
      ctx.fillText(`${totalKm} km`, 450, 780);

      ctx.fillStyle = '#7A6E5E';
      ctx.font = '500 18px sans-serif';
      ctx.fillText('累计心流时长', 116, 816);
      ctx.fillText('累计驶行里程', 450, 816);

      // Dashed divider
      ctx.setLineDash([8, 7]);
      ctx.strokeStyle = 'rgba(112, 82, 56, 0.28)';
      ctx.beginPath();
      ctx.moveTo(112, 854);
      ctx.lineTo(788, 854);
      ctx.stroke();
      ctx.setLineDash([]);

      // Quote
      ctx.fillStyle = '#4E4840';
      ctx.font = 'italic 23px serif';
      const quote = latest?.note?.trim() || latestStation.stampQuote;
      ctx.fillText(`“${quote.slice(0, 26)}”`, 116, 906);

      ctx.fillStyle = '#7A6E5E';
      ctx.font = '500 19px sans-serif';
      ctx.fillText(
        `已点亮 ${unlockedStations}/${STATIONS.length} 座车站 · 收藏 ${records.length} 张车票${latestTag ? ` · #${latestTag.name}` : ''}`,
        116,
        948
      );

      // Red wax stamp
      ctx.save();
      ctx.translate(716, 756);
      ctx.rotate(-0.18);
      ctx.strokeStyle = '#C85A42';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 50, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#C85A42';
      ctx.font = '700 19px serif';
      ctx.textAlign = 'center';
      ctx.fillText('准点抵达', 0, 6);
      ctx.restore();

      // Sage pixel lamp strip
      for (let i = 0; i < 16; i++) {
        const shades = ['rgba(142,95,61,0.1)', '#D8E3CE', '#B6C9A5', '#789971'];
        ctx.fillStyle = shades[(i * 5 + records.length) % shades.length];
        ctx.beginPath();
        ctx.roundRect(80 + i * 47, 1006, 36, 36, 7);
        ctx.fill();
      }

      // Footer
      ctx.fillStyle = '#6C6458';
      ctx.font = '500 19px sans-serif';
      ctx.fillText('不内卷时长，不惩罚断签 · 陪你安静把事情做完', 80, 1094);
      ctx.fillStyle = '#6A8B64';
      ctx.font = '600 19px sans-serif';
      ctx.fillText('#夜行慢车NightTrain  #绘本番茄钟打卡', 80, 1130);

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `nighttrain-storybook-${new Date().toISOString().slice(0, 10)}.png`;
      a.click();
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2600);
    };

    const sceneImg = new Image();
    sceneImg.onload = () => drawPoster(sceneImg);
    sceneImg.onerror = () => drawPoster();
    sceneImg.src = latestMeta.sceneImage;
  };

  return (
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
          <div style={{ fontSize: '11.5px', color: 'var(--wood-brown)', fontWeight: 600, letterSpacing: '0.08em' }}>
            XIAOHONGSHU 3:4 POSTER · 小红书绘本长图
          </div>
          <div className="font-storybook-serif" style={{ fontSize: '16px', fontWeight: 700, marginTop: '2px' }}>
            复古暖纸车票手账卡片
          </div>
        </div>

        <button type="button" className="storybook-pill-primary" style={{ padding: '8px 16px', fontSize: '13px' }} onClick={handleDownloadPoster}>
          {downloaded ? <Check size={15} /> : <Download size={15} />}
          <span>{downloaded ? '已保存高清 PNG' : '导出分享长图'}</span>
        </button>
      </div>

      {/* Live 3:4 Warm Watercolor Storybook Poster Preview */}
      <div
        style={{
          maxWidth: '340px',
          margin: '0 auto',
          aspectRatio: '3 / 4',
          borderRadius: '20px',
          padding: '16px',
          background: '#FAF4E8',
          border: '2px solid rgba(142, 95, 61, 0.32)',
          boxShadow: 'var(--shadow-paper)',
          color: '#2C303D',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '10px',
        }}
      >
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', color: '#8E5F3D', letterSpacing: '0.1em', fontWeight: 600 }}>
            <span>NIGHTTRAIN JOURNAL</span>
            <Sparkles size={12} />
          </div>
          <div className="font-storybook-serif" style={{ fontSize: '19px', fontWeight: 700, marginTop: '2px' }}>
            窗外慢行，桌边热茶刚好
          </div>
        </div>

        {/* Real Watercolor Scene Art Thumbnail */}
        <div
          style={{
            width: '100%',
            aspectRatio: '16 / 9',
            borderRadius: '12px',
            overflow: 'hidden',
            border: '1.5px solid rgba(142, 95, 61, 0.28)',
          }}
        >
          <img
            src={latestMeta.sceneImage}
            alt={latestMeta.label}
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
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#7A6E5E' }}>
            <span>最新停靠 · {latestStation.name}</span>
            <span className="tabular-nums">{latest?.ticketNo ?? 'NT-261128'}</span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '8px',
              marginTop: '7px',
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

          <div style={{ marginTop: '7px', fontSize: '11px', color: '#534C43', fontStyle: 'italic' }}>
            “{latest?.note?.trim() || latestStation.stampQuote}”
          </div>
          <div style={{ marginTop: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', color: '#7A6E5E' }}>
            <span>已点亮 {unlockedStations}/{STATIONS.length} 站</span>
            {latestTag && (
              <span style={{ padding: '1px 6px', borderRadius: '999px', background: `${latestTag.color}26`, color: '#2C303D', fontWeight: 600 }}>
                #{latestTag.name}
              </span>
            )}
          </div>
        </div>

        {/* Footer & Sage Pixel Strip */}
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '4px', marginBottom: '7px' }}>
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                style={{
                  aspectRatio: '1',
                  borderRadius: '3px',
                  background:
                    i % 4 === 0
                      ? 'rgba(142,95,61,0.1)'
                      : i % 3 === 0
                        ? '#6D8E66'
                        : '#B6C9A5',
                }}
              />
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', color: '#7A6E5E' }}>
            <span>#夜行慢车NightTrain</span>
            <span>0 焦虑 · 绘本心流</span>
          </div>
        </div>
      </div>
    </div>
  );
};
