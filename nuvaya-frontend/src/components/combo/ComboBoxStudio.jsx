import React, { useEffect, useState } from 'react';
import { Gift, Sparkles, X, ArrowRight, CheckCircle2, ShoppingBag, Trash2 } from 'lucide-react';
import { useComboBox } from '../../context/ComboBoxContext';
import { resolveAssetUrl, FALLBACK_IMAGE } from '../../api/axiosClient';

export default function ComboBoxStudio() {
  const {
    targetSize,
    setTargetSize,
    slots,
    removeSlot,
    clearBox,
    trayExpanded,
    setTrayExpanded,
    celebrationBox,
    setCelebrationBox,
    commitBoxToCartAndCheckout,
    stats,
  } = useComboBox();

  const [boxStage, setBoxStage] = useState('open'); // 'open' -> 'folding' -> 'sealed'
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!celebrationBox) {
      setBoxStage('open');
      return;
    }
    setBoxStage('open');
    const t1 = setTimeout(() => setBoxStage('folding'), 450);
    const t2 = setTimeout(() => setBoxStage('sealed'), 1250);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [celebrationBox]);

  const handleCheckoutNow = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await commitBoxToCartAndCheckout(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddOnly = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await commitBoxToCartAndCheckout(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <style>{`
        @keyframes nvBoxFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        @keyframes nvSwatchDrop {
          0% { opacity: 0; transform: translateY(-28px) scale(0.75); }
          100% { opacity: 1; transform: translateY(0px) scale(1); }
        }
        @keyframes nvGoldShimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        .nv-box-float { animation: nvBoxFloat 2.8s ease-in-out infinite; }
        .nv-gold-ribbon {
          background: linear-gradient(90deg, #9E7B43 0%, #F6E2B3 50%, #9E7B43 100%);
          background-size: 200% auto;
          animation: nvGoldShimmer 2.6s linear infinite;
        }
      `}</style>

      {/* Sticky Bottom Custom Box Builder Tray */}
      {(slots.length > 0 || trayExpanded) && !celebrationBox && (
        <div
          style={{
            position: 'fixed',
            bottom: 14,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'calc(100% - 24px)',
            maxWidth: 860,
            zIndex: 960,
            background: 'linear-gradient(135deg, #231019 0%, #3A1728 100%)',
            border: '1.5px solid var(--brand-gold)',
            borderRadius: 20,
            padding: '14px 18px',
            color: '#FAF6EE',
            boxShadow: '0 22px 48px rgba(20, 6, 13, 0.45)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(198,161,99,0.2)', border: '1px solid var(--brand-gold)', color: 'var(--brand-gold)', padding: '3px 10px', borderRadius: 999, fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                <Gift size={13} /> Build Your NuVaya Box
              </span>
              <div style={{ display: 'inline-flex', background: 'rgba(255,255,255,0.08)', borderRadius: 999, padding: 2 }}>
                {[3, 5].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setTargetSize(sz)}
                    style={{
                      padding: '4px 11px',
                      borderRadius: 999,
                      border: 'none',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      background: targetSize === sz ? 'var(--brand-gold)' : 'transparent',
                      color: targetSize === sz ? '#231019' : '#FAF6EE',
                    }}
                  >
                    Pack of {sz} ({sz === 5 ? '15% Off' : '10% Off'})
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {slots.length > 0 && (
                <button
                  type="button"
                  onClick={clearBox}
                  style={{ background: 'none', border: 'none', color: '#DFD1BE', fontSize: '0.74rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <Trash2 size={13} /> Clear
                </button>
              )}
              <button
                type="button"
                aria-label="Close box builder"
                onClick={() => setTrayExpanded(false)}
                style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#FAF6EE', width: 26, height: 26, borderRadius: '50%', display: 'grid', placeItems: 'center', cursor: 'pointer' }}
              >
                <X size={14} />
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
            {/* Visual Slots */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              {Array.from({ length: targetSize }).map((_, idx) => {
                const filled = slots[idx];
                return filled ? (
                  <div
                    key={filled.slotId}
                    title={`${filled.product.name} (${filled.colorName}) — click × to remove`}
                    style={{
                      position: 'relative',
                      width: 52,
                      height: 58,
                      borderRadius: 12,
                      overflow: 'hidden',
                      border: '2px solid var(--brand-gold)',
                      background: '#16070E',
                      animation: 'nvSwatchDrop 0.35s ease',
                    }}
                  >
                    <img
                      src={resolveAssetUrl(filled.imageUrl)}
                      onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                      alt={filled.colorName}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        bottom: 3,
                        left: 3,
                        width: 11,
                        height: 11,
                        borderRadius: '50%',
                        background: filled.hexCode,
                        border: '1.5px solid #fff',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => removeSlot(filled.slotId)}
                      style={{
                        position: 'absolute',
                        top: 2,
                        right: 2,
                        width: 16,
                        height: 16,
                        borderRadius: '50%',
                        border: 'none',
                        background: 'rgba(20,6,13,0.85)',
                        color: '#fff',
                        fontSize: '0.65rem',
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <div
                    key={`empty-${idx}`}
                    style={{
                      width: 52,
                      height: 58,
                      borderRadius: 12,
                      border: '1.5px dashed rgba(198,161,99,0.55)',
                      background: 'rgba(255,255,255,0.04)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.66rem',
                      color: '#DFD1BE',
                    }}
                  >
                    <span style={{ fontWeight: 800, color: 'var(--brand-gold)' }}>#{idx + 1}</span>
                    <span>Pick</span>
                  </div>
                );
              })}
            </div>

            {/* Live Progress & Savings */}
            <div style={{ textAlign: 'right', flex: '1 1 200px' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#FAF6EE' }}>
                {stats.remaining > 0
                  ? `Tap "+ Box" on ${stats.remaining} more hijab${stats.remaining > 1 ? 's' : ''} to pack your box!`
                  : 'Your Custom NuVaya Box is Ready!'}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#86EFAC', marginTop: 2 }}>
                {slots.length > 0
                  ? `Box Total: ₹${stats.discounted.toLocaleString('en-IN')} (You save ₹${stats.savings.toLocaleString('en-IN')})`
                  : 'Mix & match any shades across Cotton, Stamble & Chiffon'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Gold-Foil Animated Gift Box Celebration Modal */}
      {celebrationBox && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1200,
            background: 'rgba(18, 6, 12, 0.78)',
            backdropFilter: 'blur(8px)',
            display: 'grid',
            placeItems: 'center',
            padding: 16,
            overflowY: 'auto',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 520,
              background: 'linear-gradient(160deg, #FFFDF9 0%, #F7EFE2 100%)',
              border: '2px solid var(--brand-gold)',
              borderRadius: 26,
              padding: '28px 24px 24px',
              boxShadow: '0 32px 70px rgba(0,0,0,0.45)',
              position: 'relative',
              textAlign: 'center',
            }}
          >
            <button
              type="button"
              aria-label="Close celebration"
              onClick={() => setCelebrationBox(null)}
              style={{
                position: 'absolute',
                top: 14,
                right: 14,
                width: 32,
                height: 32,
                borderRadius: '50%',
                border: '1px solid var(--border-sand)',
                background: '#fff',
                color: 'var(--brand-plum)',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={16} />
            </button>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 14px',
                borderRadius: 999,
                background: '#231019',
                color: 'var(--brand-gold)',
                fontSize: '0.7rem',
                fontWeight: 800,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                marginBottom: 10,
              }}
            >
              <Sparkles size={13} /> Mubarak! Custom Box Packed
            </div>

            <h2 style={{ fontSize: '1.75rem', color: 'var(--brand-plum)', margin: '0 0 6px', lineHeight: 1.15 }}>
              Your {celebrationBox.packSize}-Hijab NuVaya Box is Ready!
            </h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', margin: '0 0 18px' }}>
              Hand-folded in our signature plum &amp; gold keepsake box with all {celebrationBox.packSize} selected shades inside.
            </p>

            {/* Animated 3D-Style Keepsake Box Stage */}
            <div className="nv-box-float" style={{ maxWidth: 360, margin: '0 auto 18px', position: 'relative' }}>
              {/* Animated Gold-Trimmed Lid */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #27101B 0%, #431B2E 100%)',
                  border: '1.5px solid var(--brand-gold)',
                  borderRadius: '16px 16px 6px 6px',
                  padding: '10px 14px',
                  color: 'var(--brand-gold)',
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  letterSpacing: '0.24em',
                  textTransform: 'uppercase',
                  transform:
                    boxStage === 'open'
                      ? 'translateY(-14px) rotateX(18deg)'
                      : 'translateY(0px) rotateX(0deg)',
                  transition: 'transform 0.75s cubic-bezier(0.22, 1, 0.36, 1)',
                  boxShadow: '0 8px 20px rgba(39,16,27,0.22)',
                  position: 'relative',
                  zIndex: 3,
                }}
              >
                NUVAYA • CURATED FOR YOU
                <div className="nv-gold-ribbon" style={{ height: 3, borderRadius: 999, marginTop: 6 }} />
              </div>

              {/* Box Interior Showing All Selected Hijab Swatches */}
              <div
                style={{
                  background: 'linear-gradient(180deg, #321423 0%, #231019 100%)',
                  borderLeft: '1.5px solid var(--brand-gold)',
                  borderRight: '1.5px solid var(--brand-gold)',
                  borderBottom: '2px solid var(--brand-gold)',
                  borderRadius: '0 0 18px 18px',
                  padding: '16px 14px',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                  {celebrationBox.swatches.map((sw, idx) => (
                    <div
                      key={idx}
                      style={{
                        width: celebrationBox.packSize === 5 ? 54 : 74,
                        background: 'rgba(255,255,255,0.08)',
                        border: '1px solid rgba(198,161,99,0.65)',
                        borderRadius: 12,
                        padding: 5,
                        textAlign: 'center',
                        transform: boxStage === 'sealed' ? 'scale(0.96)' : 'scale(1)',
                        transition: `all 0.5s ease ${idx * 90}ms`,
                      }}
                    >
                      {sw.imageUrl ? (
                        <img
                          src={resolveAssetUrl(sw.imageUrl)}
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          alt={sw.name}
                          style={{ width: '100%', height: 52, objectFit: 'cover', borderRadius: 8, marginBottom: 4 }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            height: 52,
                            borderRadius: 8,
                            background: sw.hex || '#9E7B43',
                            marginBottom: 4,
                            border: '1px solid rgba(255,255,255,0.4)',
                          }}
                        />
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: sw.hex || '#C6A163', flexShrink: 0 }} />
                        <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#FAF6EE', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {sw.name}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {boxStage === 'sealed' && (
                  <div
                    style={{
                      marginTop: 12,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '4px 12px',
                      borderRadius: 999,
                      background: 'rgba(74, 222, 128, 0.16)',
                      border: '1px solid rgba(74, 222, 128, 0.5)',
                      color: '#86EFAC',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                    }}
                  >
                    <CheckCircle2 size={14} /> Sealed with Gold Ribbon • Ready to Ship
                  </div>
                )}
              </div>
            </div>

            {/* Savings & Free Delivery Summary Pill */}
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid rgba(198,161,99,0.55)',
                borderRadius: 14,
                padding: '12px 16px',
                marginBottom: 14,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Custom Box Total</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <strong style={{ fontSize: '1.35rem', color: 'var(--brand-plum)' }}>
                    ₹{Number(celebrationBox.finalPrice).toLocaleString('en-IN')}
                  </strong>
                  {celebrationBox.originalPrice > celebrationBox.finalPrice && (
                    <span style={{ textDecoration: 'line-through', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                      ₹{Number(celebrationBox.originalPrice).toLocaleString('en-IN')}
                    </span>
                  )}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                {celebrationBox.savings > 0 && (
                  <span style={{ display: 'inline-block', background: '#E8F5E9', color: '#1E6F50', fontSize: '0.74rem', fontWeight: 800, padding: '3px 10px', borderRadius: 999 }}>
                    Saved ₹{Number(celebrationBox.savings).toLocaleString('en-IN')}
                  </span>
                )}
                {Number(celebrationBox.finalPrice) >= 499 && (
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--brand-gold-dark)', marginTop: 3 }}>
                    ✓ Free Pan-India Delivery Unlocked
                  </div>
                )}
              </div>
            </div>

            {/* Optional Free Gift Note */}
            <input
              type="text"
              placeholder="Optional: Add a free handwritten gift note inside your box..."
              value={celebrationBox.giftNote || ''}
              onChange={(e) => setCelebrationBox((prev) => ({ ...prev, giftNote: e.target.value }))}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid var(--border-sand)',
                fontSize: '0.82rem',
                marginBottom: 16,
                background: '#fff',
              }}
            />

            {/* Primary Conversion CTAs */}
            <div style={{ display: 'grid', gap: 10 }}>
              <button
                type="button"
                className="btn-primary"
                disabled={submitting}
                onClick={handleCheckoutNow}
                style={{
                  width: '100%',
                  padding: '14px 20px',
                  fontSize: '0.86rem',
                  justifyContent: 'center',
                  boxShadow: '0 10px 24px rgba(39,16,27,0.22)',
                }}
              >
                {submitting
                  ? 'Preparing Checkout...'
                  : `Proceed to Checkout & Pay ₹${Number(celebrationBox.finalPrice).toLocaleString('en-IN')}`}
                <ArrowRight size={16} />
              </button>

              <button
                type="button"
                className="btn-outline"
                disabled={submitting}
                onClick={handleAddOnly}
                style={{ width: '100%', padding: '10px 16px', fontSize: '0.78rem', justifyContent: 'center', borderRadius: 999 }}
              >
                <ShoppingBag size={14} /> Add Box to Bag &amp; Continue Shopping
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
