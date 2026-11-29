import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Coffee, Heart, X, Sparkles } from 'lucide-react';

interface SupportTipModalProps {
  onClose: () => void;
}

export const SupportTipModal: React.FC<SupportTipModalProps> = ({ onClose }) => {
  const [thanked, setThanked] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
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
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="paper-sheet-card anim-sheet-up"
        role="dialog"
        aria-modal="true"
        aria-label="支持创作与赞赏"
        style={{
          width: '100%',
          maxWidth: '420px',
          margin: 'auto',
          padding: '20px 22px 22px',
          background: 'var(--paper-card)',
          boxShadow: '0 22px 54px rgba(54, 38, 22, 0.3)',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        {/* Top Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '10px',
            paddingBottom: '12px',
            borderBottom: '1.5px dashed var(--paper-border)',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11.5px',
                color: 'var(--wood-brown)',
                fontWeight: 700,
                letterSpacing: '0.04em',
              }}
            >
              <Coffee size={13} style={{ color: 'var(--wax-red)' }} />
              <span>支持创作 · 请喝一杯热茶</span>
            </div>
            <h2
              className="font-storybook-serif"
              style={{ margin: '4px 0 0', fontSize: '19px', color: 'var(--ink-primary)', lineHeight: 1.35 }}
            >
              如果夜行慢车陪你走过不错的一程
            </h2>
          </div>

          <button
            type="button"
            className="paper-whisper-chip"
            style={{ padding: '4px 9px', flexShrink: 0 }}
            onClick={onClose}
            aria-label="关闭窗口"
          >
            <X size={14} />
            <span>关闭</span>
          </button>
        </div>

        {/* Gentle Note */}
        <p
          style={{
            margin: 0,
            fontSize: '13px',
            color: 'var(--ink-secondary)',
            lineHeight: 1.65,
          }}
        >
          本软件所有核心功能与画风皮肤均无广告弹窗、可永久免费攒小鱼干使用。若你喜欢这份陪伴，欢迎微信扫码请作者喝杯热茶、给猫长加条小鱼干。
        </p>

        {/* Uncropped WeChat QR Code on Crisp White Paper Mount */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
            padding: '14px 12px',
            borderRadius: '16px',
            background: 'var(--paper-subtle)',
            border: '1.2px dashed var(--paper-border)',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '240px',
              padding: '8px',
              borderRadius: '14px',
              border: '1.5px solid var(--paper-border)',
              background: '#fff',
              boxShadow: '0 6px 18px rgba(72, 52, 34, 0.08)',
            }}
          >
            <img
              src="/art/support_qr.jpg"
              alt="微信赞赏收款码"
              draggable={false}
              style={{
                width: '100%',
                height: 'auto',
                objectFit: 'contain',
                borderRadius: '8px',
                display: 'block',
                background: '#fff',
              }}
            />
          </div>
          <span style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>
            打开微信扫一扫 · 心意随喜，感谢每一份温暖陪伴
          </span>
        </div>

        {/* Thank-You Message */}
        {thanked && (
          <div
            className="anim-sheet-up"
            style={{
              padding: '10px 13px',
              borderRadius: '13px',
              background: 'var(--sage-soft)',
              border: '1.2px solid var(--sage-deep)',
              color: 'var(--sage-clock)',
              fontSize: '12.5px',
              fontWeight: 600,
              lineHeight: 1.5,
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
            }}
          >
            <Sparkles size={15} style={{ color: 'var(--sage-deep)', flexShrink: 0 }} />
            <span>谢谢你的暖心投喂！愿你的每次专注都平稳抵达。</span>
          </div>
        )}

        {/* Footer Actions */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="storybook-pill-primary"
            style={{ flex: '1 1 180px', padding: '10px 14px', fontSize: '13.5px' }}
            onClick={() => setThanked(true)}
          >
            <Heart size={14} />
            <span>{thanked ? '已收到这份心意 · 谢谢款待' : '已扫码支持 · 谢谢款待'}</span>
          </button>

          <button
            type="button"
            className="storybook-pill-secondary"
            style={{ padding: '10px 16px', fontSize: '13px' }}
            onClick={onClose}
          >
            <span>先逛逛</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
