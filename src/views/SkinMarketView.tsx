import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Sparkles,
  Volume2,
  Upload,
  Trash2,
  Lock,
  Fish,
  ImagePlus,
  Coffee,
} from 'lucide-react';
import { AppSettings, CustomSkin, FocusSessionRecord } from '../types';
import {
  BUILT_IN_SKINS,
  BuiltInSkin,
  formatRecommendedMixLabel,
  SkinCategory,
  skinMixToSoundMix,
} from '../data/skins';
import { getFishCoinBalance } from '../utils/storage';
import { SupportTipModal } from '../components/SupportTipModal';

interface SkinMarketViewProps {
  settings: AppSettings;
  records: FocusSessionRecord[];
  onBackToDesk: () => void;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
  onNotifyDesk?: (msg: string) => void;
}

type MarketFilter = 'all' | SkinCategory | 'custom';

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('图片解析失败'));
      img.onload = () => {
        const maxW = 1600;
        const maxH = 900;
        let { width, height } = img;
        const ratio = Math.min(1, maxW / width, maxH / height);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('画布初始化失败'));
          return;
        }
        ctx.fillStyle = '#FAF4E8';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const SkinMarketView: React.FC<SkinMarketViewProps> = ({
  settings,
  records,
  onBackToDesk,
  onUpdateSettings,
  onNotifyDesk,
}) => {
  const [filter, setFilter] = useState<MarketFilter>('all');
  const [notice, setNotice] = useState<string | null>(null);
  const [showSupportModal, setShowSupportModal] = useState(false);

  // Custom local skin upload form state
  const [customPreviewUrl, setCustomPreviewUrl] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');
  const [customStation, setCustomStation] = useState('');
  const [customSubtitle, setCustomSubtitle] = useState('');
  const [uploading, setUploading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const fishCoins = getFishCoinBalance(records, settings);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
      noticeTimerRef.current = null;
    }, 3600);
  };

  const isSkinAvailable = (skin: BuiltInSkin) =>
    skin.cost === 0 ||
    settings.unlockAllSkinsPreview ||
    settings.unlockedSkinIds.includes(skin.id);

  const handleUnlockSkin = (skin: BuiltInSkin) => {
    if (fishCoins < skin.cost) {
      const missingCoins = skin.cost - fishCoins;
      const missingMins = missingCoins * 5;
      showToast(`小鱼干还差 ${missingCoins} 条（约 ${missingMins} 分钟专注），也可直接开启右上「全部皮肤免费体验」哦！`);
      return;
    }

    const shortTitle = skin.name.split('·')[0];
    onUpdateSettings((prev) => ({
      ...prev,
      spentFishCoins: prev.spentFishCoins + skin.cost,
      unlockedSkinIds: Array.from(new Set([...prev.unlockedSkinIds, skin.id])),
      activeSkinId: skin.id,
    }));
    onNotifyDesk?.(`已兑换并换上《${shortTitle}》`);
    onBackToDesk();
  };

  const handleEquipVisualOnly = (skinId: string, skinName: string) => {
    const shortTitle = skinName.split('·')[0];
    onUpdateSettings((prev) => ({
      ...prev,
      activeSkinId: skinId,
    }));
    onNotifyDesk?.(`已换上《${shortTitle}》`);
    onBackToDesk();
  };

  const handleEquipWithSound = (skin: BuiltInSkin) => {
    const shortTitle = skin.name.split('·')[0];
    const nextMix = skinMixToSoundMix(skin.recommendedMix);
    onUpdateSettings((prev) => ({
      ...prev,
      activeSkinId: skin.id,
      soundMix: nextMix,
    }));
    onNotifyDesk?.(`已换上《${shortTitle}》并搭配推荐声景`);
    onBackToDesk();
  };

  const handleSelectImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setCustomPreviewUrl(dataUrl);
      if (!customName.trim()) {
        const cleanBase = file.name.replace(/\.[^.]+$/, '').slice(0, 14);
        setCustomName(cleanBase || '我的定制窗景');
      }
      if (!customStation.trim()) {
        setCustomStation('私藏自习站');
      }
    } catch {
      showToast('图片处理失败，请更换一张本地图片再试试。');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveCustomSkin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPreviewUrl) {
      showToast('请先选择一张本地图片作为书桌背景。');
      return;
    }
    const name = customName.trim() || '我的定制窗景';
    const stationName = customStation.trim() || '私藏自习站';
    const subtitle = customSubtitle.trim() || '来自本地导入的专属心流书桌';

    const newSkin: CustomSkin = {
      id: `custom-${Date.now()}`,
      name,
      stationName,
      subtitle,
      imageDataUrl: customPreviewUrl,
      createdAt: Date.now(),
    };

    onUpdateSettings((prev) => ({
      ...prev,
      customSkins: [newSkin, ...prev.customSkins],
      activeSkinId: newSkin.id,
    }));

    setCustomPreviewUrl(null);
    setCustomName('');
    setCustomStation('');
    setCustomSubtitle('');
    onNotifyDesk?.(`已换上《${name}》`);
    onBackToDesk();
  };

  const handleDeleteCustomSkin = (skin: CustomSkin) => {
    onUpdateSettings((prev) => ({
      ...prev,
      customSkins: prev.customSkins.filter((s) => s.id !== skin.id),
      activeSkinId: prev.activeSkinId === skin.id ? 'nighttrain-auto' : prev.activeSkinId,
    }));
    showToast(`已移除自定义皮肤「${skin.name}」`);
  };

  const filteredBuiltIn =
    filter === 'custom'
      ? []
      : filter === 'all'
        ? BUILT_IN_SKINS
        : BUILT_IN_SKINS.filter((s) => s.category === filter);

  const showCustomList = filter === 'all' || filter === 'custom';

  const filterTabs: Array<{ id: MarketFilter; label: string }> = [
    { id: 'all', label: `全部 (${BUILT_IN_SKINS.length + settings.customSkins.length})` },
    { id: 'scenery', label: '静谧风物' },
    { id: 'railway', label: '列车站台' },
    { id: 'illustrated', label: '萌宠绘本' },
    { id: 'pixel', label: '复古像素' },
    { id: 'custom', label: `我的导入 (${settings.customSkins.length})` },
  ];

  return (
    <div
      className="anim-sheet-up"
      style={{
        minHeight: '100vh',
        background: 'var(--paper-cream)',
        padding: '18px 18px 48px',
      }}
    >
      <div style={{ maxWidth: '1080px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
        {/* ================= TOP HEADER BAR ================= */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            paddingBottom: '12px',
            borderBottom: '1.5px dashed var(--paper-border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="storybook-pill-secondary"
              style={{ padding: '7px 14px', fontSize: '13px' }}
              onClick={onBackToDesk}
            >
              <ArrowLeft size={15} />
              <span>返回书桌</span>
            </button>
            <div>
              <div style={{ fontSize: '11.5px', color: 'var(--wood-brown)', fontWeight: 600, letterSpacing: '0.06em' }}>
                绘本窗景与站台收藏
              </div>
              <h1 className="font-storybook-serif" style={{ margin: '1px 0 0', fontSize: '22px' }}>
                站点与皮肤市场
              </h1>
            </div>
          </div>

          {/* Fish Coin Balance & Zero-Paywall Free Preview Switch */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div
              className="paper-whisper-chip tabular-nums"
              style={{
                cursor: 'default',
                padding: '6px 13px',
                background: 'var(--amber-soft)',
                borderColor: 'rgba(212, 138, 69, 0.4)',
                color: 'var(--ink-primary)',
              }}
              title="专注每累计 5 分钟赚 1 条小鱼干，新乘客自带 30 条启程礼"
            >
              <Fish size={14} style={{ color: 'var(--wax-red)' }} />
              <span>
                <strong>{fishCoins}</strong> 条小鱼干
              </span>
              <span style={{ fontSize: '11px', color: 'var(--ink-secondary)' }}>· 专注每5分钟得1条</span>
            </div>

            <div
              className="paper-sheet-card"
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                borderColor: settings.unlockAllSkinsPreview ? 'var(--sage-deep)' : 'var(--paper-border)',
                background: settings.unlockAllSkinsPreview ? 'var(--sage-soft)' : 'var(--paper-card)',
              }}
            >
              <Sparkles size={13} style={{ color: 'var(--sage-deep)' }} />
              <span style={{ fontSize: '12.5px', fontWeight: 600 }}>全部皮肤免费体验</span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.unlockAllSkinsPreview}
                aria-label="切换全部皮肤免费体验"
                className={`paper-switch ${settings.unlockAllSkinsPreview ? 'on' : ''}`}
                style={{ width: '40px', height: '22px' }}
                onClick={() =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    unlockAllSkinsPreview: !prev.unlockAllSkinsPreview,
                  }))
                }
              >
                <span
                  className="paper-switch-knob"
                  style={{
                    width: '16px',
                    height: '16px',
                    transform: settings.unlockAllSkinsPreview ? 'translateX(18px)' : 'translateX(0)',
                  }}
                />
              </button>
            </div>
            <button
              type="button"
              className="paper-whisper-chip"
              style={{
                padding: '6px 13px',
                borderColor: 'rgba(142, 95, 61, 0.36)',
                background: 'rgba(252, 248, 238, 0.92)',
                color: 'var(--wood-brown)',
                fontWeight: 600,
              }}
              onClick={() => setShowSupportModal(true)}
            >
              <Coffee size={13.5} style={{ color: 'var(--wax-red)' }} />
              <span>请作者喝茶</span>
            </button>
          </div>
        </header>

        {/* Subtle toast banner */}
        {notice && (
          <div
            className="paper-sheet-card anim-sheet-up"
            style={{
              padding: '10px 15px',
              borderColor: 'var(--sage-deep)',
              background: 'var(--sage-soft)',
              color: 'var(--ink-primary)',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            {notice}
          </div>
        )}

        {/* ================= CATEGORY FILTER PILLS ================= */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`paper-whisper-chip ${filter === tab.id ? 'active' : ''}`}
                style={{ padding: '6px 13px', fontSize: '12.5px' }}
                onClick={() => setFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
            换皮肤不打乱声音：挑选新窗景时，保留你调好的白噪音
          </span>
        </div>

        {/* ================= BUILT-IN & CUSTOM SKIN CARDS GRID ================= */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '16px',
          }}
        >
          {filteredBuiltIn.map((skin) => {
            const isActive = settings.activeSkinId === skin.id;
            const available = isSkinAvailable(skin);
            const isOwned = skin.cost === 0 || settings.unlockedSkinIds.includes(skin.id);
            const missingCoins = Math.max(0, skin.cost - fishCoins);

            return (
              <article
                key={skin.id}
                className="paper-sheet-card"
                style={{
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  borderColor: isActive ? 'var(--wax-red)' : 'var(--paper-border)',
                  boxShadow: isActive ? '0 10px 28px rgba(200, 90, 66, 0.16)' : 'var(--shadow-soft)',
                }}
              >
                {/* 16:9 Art Preview */}
                <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', overflow: 'hidden', background: '#EDE4D3' }}>
                  <img
                    src={skin.imageUrl}
                    alt={skin.name}
                    loading="lazy"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                      filter: 'var(--stage-filter)',
                    }}
                  />

                  {/* Station pill top-left */}
                  <span
                    style={{
                      position: 'absolute',
                      top: '10px',
                      left: '10px',
                      padding: '3px 10px',
                      borderRadius: '999px',
                      background: 'rgba(252, 248, 238, 0.92)',
                      border: '1px solid rgba(142, 95, 61, 0.3)',
                      color: 'var(--ink-primary)',
                      fontSize: '11px',
                      fontWeight: 600,
                    }}
                  >
                    停靠 · {skin.stationName}
                  </span>

                  {/* Red wax seal badge when active */}
                  {isActive && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '10px',
                        right: '10px',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        background: 'var(--wax-red)',
                        color: '#FAF4E8',
                        fontSize: '11px',
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        boxShadow: '0 3px 10px rgba(200, 90, 66, 0.35)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Check size={12} />
                      <span>使用中</span>
                    </span>
                  )}

                  {/* Price / Owned pill bottom-right */}
                  {!isActive && (
                    <span
                      className="tabular-nums"
                      style={{
                        position: 'absolute',
                        bottom: '9px',
                        right: '10px',
                        padding: '3px 9px',
                        borderRadius: '999px',
                        background:
                          skin.cost === 0
                            ? 'rgba(120, 153, 113, 0.94)'
                            : isOwned
                              ? 'rgba(142, 95, 61, 0.9)'
                              : settings.unlockAllSkinsPreview
                                ? 'rgba(212, 138, 69, 0.92)'
                                : 'rgba(44, 48, 61, 0.82)',
                        color: '#FAF4E8',
                        fontSize: '11px',
                        fontWeight: 600,
                      }}
                    >
                      {skin.cost === 0
                        ? '免费可用'
                        : isOwned
                          ? '已拥有'
                          : settings.unlockAllSkinsPreview
                            ? '限免体验中'
                            : `${skin.cost} 小鱼干`}
                    </span>
                  )}
                </div>

                {/* Card Body */}
                <div style={{ padding: '14px 15px 15px', display: 'flex', flexDirection: 'column', gap: '9px', flex: 1 }}>
                  <div>
                    <div className="font-storybook-serif" style={{ fontSize: '16.5px', fontWeight: 700, color: 'var(--ink-primary)' }}>
                      {skin.name}
                    </div>
                    <p style={{ margin: '4px 0 0', fontSize: '12.5px', color: 'var(--ink-secondary)', lineHeight: 1.48 }}>
                      {skin.subtitle}
                    </p>
                  </div>

                  {/* Tags & Recommended Soundscape */}
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {skin.cost === 0 && (
                      <span
                        style={{
                          fontSize: '11px',
                          padding: '2px 8px',
                          borderRadius: '999px',
                          background: 'var(--sage-soft)',
                          color: 'var(--sage-clock)',
                          border: '1px solid var(--sage-deep)',
                          fontWeight: 600,
                        }}
                      >
                        免费可用
                      </span>
                    )}
                    {skin.tags.map((tg) => (
                      <span
                        key={tg}
                        style={{
                          fontSize: '11px',
                          padding: '2px 8px',
                          borderRadius: '999px',
                          background: tg === '静谧风物' ? 'rgba(142, 95, 61, 0.13)' : 'var(--paper-subtle)',
                          color: 'var(--wood-brown)',
                          border: '1px solid var(--paper-border)',
                          fontWeight: tg === '静谧风物' ? 600 : 500,
                        }}
                      >
                        {tg}
                      </span>
                    ))}
                  </div>

                  <div style={{ fontSize: '11.5px', color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <Volume2 size={12} style={{ flexShrink: 0 }} />
                    <span>推荐声景：{formatRecommendedMixLabel(skin.recommendedMix)}</span>
                  </div>

                  {/* Action Buttons (Decoupled Skin vs Skin + Sound) */}
                  <div style={{ marginTop: 'auto', paddingTop: '6px', display: 'flex', flexDirection: 'column', gap: '7px' }}>
                    {!available ? (
                      <>
                        <button
                          type="button"
                          className="storybook-pill-primary"
                          style={{
                            width: '100%',
                            padding: '8px 14px',
                            fontSize: '13px',
                            opacity: missingCoins > 0 ? 0.85 : 1,
                          }}
                          onClick={() => handleUnlockSkin(skin)}
                        >
                          <Lock size={13} />
                          <span>用 {skin.cost} 条小鱼干兑换</span>
                        </button>
                        {missingCoins > 0 && (
                          <div style={{ fontSize: '11.5px', color: 'var(--ink-muted)', textAlign: 'center' }}>
                            还差 {missingCoins * 5} 分钟专注 · 或开启上方「免费体验」立即试用
                          </div>
                        )}
                      </>
                    ) : (
                      <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className={isActive ? 'storybook-pill-secondary' : 'storybook-pill-primary'}
                          style={{ flex: '1 1 110px', padding: '8px 12px', fontSize: '12.5px' }}
                          onClick={() => handleEquipVisualOnly(skin.id, skin.name)}
                        >
                          {isActive ? <Check size={14} /> : null}
                          <span>{isActive ? '当前使用中' : '换上此皮肤'}</span>
                        </button>
                        <button
                          type="button"
                          className="storybook-pill-secondary"
                          style={{ flex: '1 1 120px', padding: '8px 11px', fontSize: '12px' }}
                          onClick={() => handleEquipWithSound(skin)}
                          title="换上皮肤并搭配推荐声景"
                        >
                          <Volume2 size={13} />
                          <span>搭配推荐声景</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}

          {/* Custom Imported Skins */}
          {showCustomList &&
            settings.customSkins.map((cSkin) => {
              const isActive = settings.activeSkinId === cSkin.id;
              return (
                <article
                  key={cSkin.id}
                  className="paper-sheet-card"
                  style={{
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    borderColor: isActive ? 'var(--wax-red)' : 'var(--paper-border)',
                  }}
                >
                  <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', overflow: 'hidden', background: '#EDE4D3' }}>
                    <img
                      src={cSkin.imageDataUrl}
                      alt={cSkin.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', filter: 'var(--stage-filter)' }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        top: '10px',
                        left: '10px',
                        padding: '3px 10px',
                        borderRadius: '999px',
                        background: 'rgba(252, 248, 238, 0.92)',
                        border: '1px solid rgba(142, 95, 61, 0.3)',
                        fontSize: '11px',
                        fontWeight: 600,
                      }}
                    >
                      我的导入 · {cSkin.stationName}
                    </span>
                    {isActive && (
                      <span
                        style={{
                          position: 'absolute',
                          top: '10px',
                          right: '10px',
                          padding: '4px 10px',
                          borderRadius: '999px',
                          background: 'var(--wax-red)',
                          color: '#FAF4E8',
                          fontSize: '11px',
                          fontWeight: 700,
                        }}
                      >
                        使用中
                      </span>
                    )}
                  </div>

                  <div style={{ padding: '14px 15px 15px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                    <div className="font-storybook-serif" style={{ fontSize: '16.5px', fontWeight: 700 }}>
                      {cSkin.name}
                    </div>
                    <div style={{ fontSize: '12.5px', color: 'var(--ink-secondary)' }}>{cSkin.subtitle}</div>
                    <div style={{ marginTop: 'auto', paddingTop: '6px', display: 'flex', gap: '7px' }}>
                      <button
                        type="button"
                        className={isActive ? 'storybook-pill-secondary' : 'storybook-pill-primary'}
                        style={{ flex: 1, padding: '8px 12px', fontSize: '12.5px' }}
                        onClick={() => handleEquipVisualOnly(cSkin.id, cSkin.name)}
                      >
                        {isActive ? '当前使用中' : '换上此皮肤'}
                      </button>
                      <button
                        type="button"
                        className="storybook-pill-secondary"
                        style={{ padding: '8px 11px', color: 'var(--wax-red)' }}
                        onClick={() => handleDeleteCustomSkin(cSkin)}
                        aria-label={`删除自定义皮肤 ${cSkin.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
        </div>

        {/* ================= LOCAL CUSTOM SKIN IMPORT WORKSHOP ================= */}
        <section className="paper-sheet-card" style={{ padding: '18px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <ImagePlus size={18} style={{ color: 'var(--wood-brown)' }} />
            <h2 className="font-storybook-serif" style={{ margin: 0, fontSize: '17.5px' }}>
              自定义本地皮肤导入工坊
            </h2>
          </div>
          <p style={{ margin: '0 0 14px', fontSize: '12.5px', color: 'var(--ink-secondary)' }}>
            上传你喜欢的画作或旅途照片，定制一方专属窗边书桌（仅保存在本机）
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleSelectImageFile}
            style={{ display: 'none' }}
          />

          <form
            onSubmit={handleSaveCustomSkin}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '16px',
              alignItems: 'center',
            }}
          >
            {/* Preview / Drop click zone */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={{
                width: '100%',
                aspectRatio: '16 / 9',
                borderRadius: '16px',
                border: '1.8px dashed var(--paper-border-strong)',
                background: 'var(--paper-subtle)',
                cursor: 'pointer',
                overflow: 'hidden',
                padding: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                color: 'var(--ink-secondary)',
              }}
            >
              {customPreviewUrl ? (
                <img
                  src={customPreviewUrl}
                  alt="自定义皮肤预览"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              ) : (
                <>
                  <Upload size={22} style={{ color: 'var(--wood-brown)' }} />
                  <span style={{ fontSize: '13px', fontWeight: 600 }}>
                    {uploading ? '正在装裱画片…' : '点击挑选本地图片'}
                  </span>
                  <span style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>
                    建议挑选上方留白较宽的图片，时钟会更清透
                  </span>
                </>
              )}
            </button>

            {/* Metadata Inputs */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: 'var(--ink-muted)', marginBottom: '4px' }}>
                  皮肤名称
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="例如：京都雨夜茶室"
                  maxLength={20}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '12px',
                    border: '1.2px solid var(--paper-border)',
                    background: 'var(--paper-cream)',
                    color: 'var(--ink-primary)',
                    fontSize: '13.5px',
                    outline: 'none',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', color: 'var(--ink-muted)', marginBottom: '4px' }}>
                  纪念车票停靠站台名
                </label>
                <input
                  type="text"
                  value={customStation}
                  onChange={(e) => setCustomStation(e.target.value)}
                  placeholder="例如：鸭川雨夜站"
                  maxLength={14}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '12px',
                    border: '1.2px solid var(--paper-border)',
                    background: 'var(--paper-cream)',
                    color: 'var(--ink-primary)',
                    fontSize: '13.5px',
                    outline: 'none',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', color: 'var(--ink-muted)', marginBottom: '4px' }}>
                  一句话氛围简介（可选）
                </label>
                <input
                  type="text"
                  value={customSubtitle}
                  onChange={(e) => setCustomSubtitle(e.target.value)}
                  placeholder="窗外细雨与一盏暖灯"
                  maxLength={36}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '12px',
                    border: '1.2px solid var(--paper-border)',
                    background: 'var(--paper-cream)',
                    color: 'var(--ink-primary)',
                    fontSize: '13.5px',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                <button
                  type="button"
                  className="storybook-pill-secondary"
                  style={{ padding: '8px 14px', fontSize: '13px' }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={14} />
                  <span>{customPreviewUrl ? '重新选图' : '选择图片'}</span>
                </button>
                <button
                  type="submit"
                  className="storybook-pill-primary"
                  style={{ padding: '8px 18px', fontSize: '13px' }}
                  disabled={uploading}
                >
                  <Check size={14} />
                  <span>保存并装备皮肤</span>
                </button>
              </div>
            </div>
          </form>
        </section>
      </div>
      {showSupportModal && <SupportTipModal onClose={() => setShowSupportModal(false)} />}
    </div>
  );
};
