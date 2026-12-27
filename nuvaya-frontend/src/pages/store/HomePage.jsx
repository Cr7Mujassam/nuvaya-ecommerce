import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ShieldCheck, ArrowRight, ChevronLeft, ChevronRight, Star, BadgeCheck, Quote } from 'lucide-react';
import axiosClient, { FALLBACK_IMAGE, resolveAssetUrl } from '../../api/axiosClient';
import ProductCard from '../../components/common/ProductCard';
import { useCart } from '../../context/CartContext';
import { useComboBox } from '../../context/ComboBoxContext';

// Round-robin pick across categories so the homepage always displays rich variety
function pickDiverseProducts(products, limit = 12) {
  if (!Array.isArray(products) || products.length === 0) return [];
  const buckets = new Map();
  for (const p of products) {
    const key = p.categoryName || p.categorySlug || 'Other';
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(p);
  }
  const queues = Array.from(buckets.values());
  const result = [];
  const seen = new Set();
  let round = 0;
  while (result.length < limit) {
    let addedInRound = false;
    for (const q of queues) {
      if (round < q.length) {
        const item = q[round];
        if (!seen.has(item.id)) {
          seen.add(item.id);
          result.push(item);
          addedInRound = true;
          if (result.length >= limit) break;
        }
      }
    }
    if (!addedInRound) break;
    round++;
  }
  return result;
}

export default function HomePage() {
  const { storeSettings } = useCart();
  const { setTrayExpanded } = useComboBox();
  const [saleSlideIdx, setSaleSlideIdx] = useState(0);
  const [salePaused, setSalePaused] = useState(false);

  const saleSlides = React.useMemo(() => {
    return (storeSettings?.saleBannerImageUrl || '')
      .split(/[,\n]+/)
      .map((u) => u.trim())
      .filter(Boolean);
  }, [storeSettings?.saleBannerImageUrl]);

  useEffect(() => {
    setSaleSlideIdx(0);
  }, [saleSlides.length]);

  useEffect(() => {
    if (!storeSettings?.saleActive || saleSlides.length <= 1 || salePaused) return;
    const timer = setInterval(() => {
      setSaleSlideIdx((prev) => (prev + 1) % saleSlides.length);
    }, 3800);
    return () => clearInterval(timer);
  }, [storeSettings?.saleActive, saleSlides.length, salePaused]);

  const [featured, setFeatured] = useState([]);
  const [bestsellers, setBestsellers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [approvedReviews, setApprovedReviews] = useState([]);
  const [reviewSlideIdx, setReviewSlideIdx] = useState(0);
  const [reviewPaused, setReviewPaused] = useState(false);

  useEffect(() => {
    Promise.all([
      axiosClient.get('/products?sortBy=newest&size=60').catch(() => ({ data: { content: [] } })),
      axiosClient.get('/products/featured').catch(() => ({ data: [] })),
    ]).then(([allRes, featRes]) => {
      const allNewest = allRes.data?.content || [];
      const feat = featRes.data || [];
      const seen = new Set();
      const pool = [];
      for (const item of [...feat, ...allNewest]) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          pool.push(item);
        }
      }
      setFeatured(pickDiverseProducts(pool, 12));
    });
    axiosClient.get('/products/bestsellers').then((r) => setBestsellers(pickDiverseProducts(r.data || [], 8))).catch(() => {});
    axiosClient.get('/categories').then((r) => setCategories(r.data)).catch(() => {});
    axiosClient.get('/reviews/featured?limit=10').then((r) => setApprovedReviews(Array.isArray(r.data) ? r.data : [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (approvedReviews.length <= 1 || reviewPaused) return;
    const timer = setInterval(() => {
      setReviewSlideIdx((prev) => (prev + 1) % approvedReviews.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [approvedReviews.length, reviewPaused]);

  const heroProductImg =
    featured.find((p) => p.images?.length > 0)?.images?.[0]?.imageUrl || FALLBACK_IMAGE;

  return (
    <div>
      {/* Top Priority Live Sale & Sliding Showcase Banner */}
      {storeSettings?.saleActive && (
        <section
          onMouseEnter={() => setSalePaused(true)}
          onMouseLeave={() => setSalePaused(false)}
          style={{
            background: 'linear-gradient(135deg, #1E0B14 0%, #381526 52%, #231019 100%)',
            borderBottom: '1.5px solid var(--brand-gold)',
            padding: '26px 20px 30px'
          }}
        >
          <div style={{
            maxWidth: 1240,
            margin: '0 auto',
            borderRadius: 22,
            overflow: 'hidden',
            background: 'rgba(255,255,255,0.03)',
            border: '1.5px solid rgba(198,161,99,0.75)',
            boxShadow: '0 26px 56px -14px rgba(0,0,0,0.45)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            alignItems: 'stretch'
          }}>
            <div style={{ padding: '32px 30px', display: 'flex', flexDirection: 'column', justifyContent: 'center', color: '#FBF8F3' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '5px 13px',
                  borderRadius: 999,
                  background: 'rgba(198,161,99,0.22)',
                  border: '1px solid var(--brand-gold)',
                  color: 'var(--brand-gold)',
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  letterSpacing: '0.18em',
                  textTransform: 'uppercase'
                }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#4ADE80', boxShadow: '0 0 8px #4ADE80' }} />
                  {storeSettings.saleType || 'FLASH OFFER LIVE'}
                </span>

                {storeSettings.saleBadgeText && (
                  <span style={{
                    padding: '5px 12px',
                    borderRadius: 999,
                    background: 'var(--brand-gold)',
                    color: '#231019',
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase'
                  }}>
                    {storeSettings.saleBadgeText}
                  </span>
                )}
              </div>

              <h2 style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)', lineHeight: 1.1, fontWeight: 600, marginBottom: 10, color: '#FAF6EE' }}>
                {storeSettings.saleTitle || 'Everyday Hijabs & Combos — Live Offer'}
              </h2>

              {storeSettings.saleSubtitle && (
                <p style={{ color: '#DFD1BE', fontSize: '0.94rem', lineHeight: 1.6, maxWidth: 490, marginBottom: 20 }}>
                  {storeSettings.saleSubtitle}
                </p>
              )}

              <div>
                <Link
                  to={storeSettings.saleCtaLink || '/shop'}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '12px 26px',
                    borderRadius: 999,
                    background: 'var(--brand-gold)',
                    color: '#231019',
                    fontWeight: 800,
                    fontSize: '0.8rem',
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase'
                  }}
                >
                  {storeSettings.saleCtaText || 'Grab Offer Now'} <ArrowRight size={15} />
                </Link>
              </div>
            </div>

            {saleSlides.length > 0 && (
              <div style={{ position: 'relative', minHeight: 280, maxHeight: 390, overflow: 'hidden', background: '#16070E' }}>
                <div
                  style={{
                    display: 'flex',
                    height: '100%',
                    width: `${saleSlides.length * 100}%`,
                    transform: `translateX(-${(saleSlideIdx * 100) / saleSlides.length}%)`,
                    transition: 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)'
                  }}
                >
                  {saleSlides.map((slideUrl, i) => (
                    <div key={i} style={{ width: `${100 / saleSlides.length}%`, height: '100%', flexShrink: 0 }}>
                      <img
                        src={resolveAssetUrl(slideUrl)}
                        onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                        alt={`${storeSettings.saleTitle || 'NuVaya Sale'} Slide ${i + 1}`}
                        style={{ width: '100%', height: '100%', maxHeight: 390, objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                  ))}
                </div>

                {saleSlides.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous Sale Slide"
                      onClick={() => setSaleSlideIdx((prev) => (prev - 1 + saleSlides.length) % saleSlides.length)}
                      style={{
                        position: 'absolute',
                        left: 12,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: 34,
                        height: 34,
                        borderRadius: '50%',
                        background: 'rgba(30,11,20,0.72)',
                        border: '1px solid var(--brand-gold)',
                        color: '#FAF6EE',
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer'
                      }}
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      type="button"
                      aria-label="Next Sale Slide"
                      onClick={() => setSaleSlideIdx((prev) => (prev + 1) % saleSlides.length)}
                      style={{
                        position: 'absolute',
                        right: 12,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: 34,
                        height: 34,
                        borderRadius: '50%',
                        background: 'rgba(30,11,20,0.72)',
                        border: '1px solid var(--brand-gold)',
                        color: '#FAF6EE',
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer'
                      }}
                    >
                      <ChevronRight size={18} />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Punchy, Catchy Hero Banner */}
      <section style={{
        background: 'radial-gradient(circle at 85% 20%, rgba(198,161,99,0.18) 0%, transparent 45%), linear-gradient(135deg, #FAF5EC 0%, #EFE4D2 100%)',
        padding: '54px 20px 60px',
        borderBottom: '1px solid var(--border-sand)'
      }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 42, alignItems: 'center' }}>
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 14px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.82)',
              border: '1px solid rgba(198,161,99,0.55)',
              fontSize: '0.7rem',
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: 'var(--brand-gold-dark)',
              fontWeight: 700
            }}>
              <Sparkles size={13} /> Hijabs From ₹169 • Free Delivery ₹499+
            </div>

            <h1 style={{ fontSize: 'clamp(2.6rem, 5vw, 4.2rem)', lineHeight: 1.06, margin: '16px 0 16px', color: 'var(--brand-plum)', fontWeight: 600 }}>
              Pin-Free Drape.{' '}
              <span style={{ fontStyle: 'italic', fontWeight: 500, color: 'var(--brand-gold-dark)' }}>
                All-Day Comfort.
              </span>
            </h1>

            <p style={{ color: 'var(--text-muted)', fontSize: '1.02rem', lineHeight: 1.65, maxWidth: 490, marginBottom: 24 }}>
              Breathable Cotton, No-Slip Stamble, Featherlight Chiffon &amp; Party Prints — handpicked in Hyderabad for effortless everyday styling.
            </p>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 28 }}>
              <a href="#featured-catalog" className="btn-primary">
                Explore All Styles <ArrowRight size={15} />
              </a>
              <Link to="/shop?combo=true" className="btn-outline">
                Pack of 3 &amp; 5 Combos
              </Link>
            </div>

            <div style={{ display: 'flex', gap: 22, flexWrap: 'wrap', paddingTop: 18, borderTop: '1px solid rgba(198,161,99,0.35)' }}>
              {[
                { label: 'COD & Instant UPI', sub: 'COD under ₹300 • Safe Razorpay' },
                { label: 'Combo Savings', sub: 'Save extra on Pack of 3 & 5' },
                { label: 'Fast Dispatch', sub: 'Live courier tracking link' },
              ].map((stat) => (
                <div key={stat.label}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--brand-plum)' }}>{stat.label}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{stat.sub}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ position: 'relative' }}>
            <div style={{
              borderRadius: '180px 180px 24px 24px',
              overflow: 'hidden',
              border: '1.5px solid var(--brand-gold)',
              padding: 10,
              background: 'rgba(255,255,255,0.55)',
              boxShadow: '0 28px 60px -15px rgba(39,16,27,0.22)'
            }}>
              <div style={{ borderRadius: '170px 170px 16px 16px', overflow: 'hidden', background: 'var(--bg-cream)' }}>
                <img
                  src={resolveAssetUrl(heroProductImg)}
                  onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                  alt="NUVAYA Hijab & Modest Wear Collection"
                  style={{ width: '100%', height: 440, objectFit: 'cover', display: 'block' }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Category Switcher */}
      <section style={{ maxWidth: 1240, margin: '42px auto 24px', padding: '0 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div style={{ fontSize: '0.7rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--brand-gold-dark)', fontWeight: 700 }}>
            PICK YOUR FABRIC &amp; VIBE
          </div>
          <h2 style={{ fontSize: '2.15rem', color: 'var(--brand-plum)', marginTop: 4 }}>Shop by Category</h2>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/shop" className="nv-cat-pill">All Styles</Link>
          {categories.map((cat) => (
            <Link key={cat.id} to={`/shop?category=${cat.slug}`} className="nv-cat-pill">
              {cat.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Promotional Ad Video & Special Discount Spotlight */}
      {storeSettings?.promoVideoEnabled && storeSettings?.promoVideoUrl && (
      <section style={{ maxWidth: 1240, margin: '0 auto 56px', padding: '0 20px' }}>
        <div style={{ background: 'linear-gradient(135deg, #1E0B14 0%, #3A1728 55%, #231019 100%)', border: '1.5px solid var(--brand-gold)', borderRadius: 22, overflow: 'hidden', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', alignItems: 'center', boxShadow: '0 24px 52px -16px rgba(30,11,20,0.45)' }}>
          <div style={{ position: 'relative', background: '#14060D', minHeight: 320, maxHeight: 440, display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
            <video src={resolveAssetUrl(storeSettings.promoVideoUrl)} poster={resolveAssetUrl(heroProductImg)} autoPlay muted loop playsInline controls style={{ width: '100%', height: '100%', maxHeight: 440, objectFit: 'cover', display: 'block' }} />
          </div>
          <div style={{ padding: '32px 30px', color: '#FAF6EE' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 13px', borderRadius: 999, background: 'rgba(198,161,99,0.2)', border: '1px solid var(--brand-gold)', color: 'var(--brand-gold)', fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.16em', textTransform: 'uppercase', marginBottom: 14 }}>
              <Sparkles size={13} /> Special Website Offer
            </div>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.4rem)', lineHeight: 1.12, fontWeight: 600, color: '#FAF6EE', margin: '0 0 12px' }}>Watch the Drape. Grab Extra 10%-15% Off Combos!</h2>
            <p style={{ color: '#DFD1BE', fontSize: '0.94rem', lineHeight: 1.65, margin: '0 0 22px', maxWidth: 460 }}>From Classic Cotton (₹189) to Stamble (₹249) and Leopard Prints (₹299) — build your custom Pack of 3 or 5 Box and unlock instant bundle discounts plus Free Delivery on ₹499+.</p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <Link to='/shop?combo=true' style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '13px 26px', borderRadius: 999, background: 'var(--brand-gold)', color: '#231019', fontWeight: 800, fontSize: '0.8rem', letterSpacing: '0.12em', textTransform: 'uppercase' }}>Claim Discount &amp; Build Box <ArrowRight size={15} /></Link>
              <Link to='/shop' style={{ color: '#FAF6EE', fontSize: '0.82rem', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 4 }}>Shop All Styles</Link>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* How to Order in 3 Easy Steps */}
      <section style={{ maxWidth: 1240, margin: '0 auto 38px', padding: '0 20px' }}>
        <div style={{
          background: '#FAF5EC',
          border: '1px solid var(--border-sand)',
          borderRadius: 18,
          padding: '22px 24px',
        }}>
          <div style={{ textAlign: 'center', marginBottom: 16 }}>
            <span style={{ fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.18em', color: 'var(--brand-gold-dark)', textTransform: 'uppercase' }}>
              Simple &amp; Fast Checkout
            </span>
            <h3 style={{ fontSize: '1.25rem', color: 'var(--brand-plum)', margin: '4px 0 0' }}>
              How to Order in 3 Easy Steps
            </h3>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            {[
              { n: '1', t: 'Pick Your Shade', d: 'Tap any hijab & choose your favorite color.' },
              { n: '2', t: 'Tap "Buy Now"', d: 'Skip the clutter and go straight to checkout.' },
              { n: '3', t: 'Address & Pay', d: 'Enter address and pay via UPI, Card, or COD.' },
            ].map((s) => (
              <div key={s.n} style={{ background: '#fff', borderRadius: 14, padding: '14px 16px', border: '1px solid var(--border-sand)', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <span style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--brand-plum)', color: 'var(--brand-gold)', fontWeight: 800, fontSize: '0.84rem', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  {s.n}
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--brand-plum)' }}>{s.t}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>{s.d}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Diverse Style Mix Showcase */}
      <section id="featured-catalog" style={{ maxWidth: 1240, margin: '28px auto 60px', padding: '0 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: '0.7rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--brand-gold-dark)', fontWeight: 700 }}>
              MIX OF EVERY FABRIC
            </div>
            <h2 style={{ fontSize: '2.3rem', color: 'var(--brand-plum)', lineHeight: 1.1 }}>Trending Across All Styles</h2>
          </div>
          <Link to="/shop" style={{ color: 'var(--brand-plum)', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.14em', textTransform: 'uppercase', borderBottom: '1.5px solid var(--brand-gold)', paddingBottom: 3 }}>
            See All Products →
          </Link>
        </div>
        <div className="product-grid">
          {featured.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* High-Converting Combo Strip */}
      <section style={{ maxWidth: 1240, margin: '0 auto 52px', padding: '0 20px' }}>
        <div style={{
          background: 'linear-gradient(135deg, #27101B 0%, #3E192B 100%)',
          border: '1.5px solid var(--brand-gold)',
          borderRadius: 18,
          padding: '22px 26px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
          color: '#FAF6EE'
        }}>
          <div>
            <div style={{ fontSize: '0.7rem', letterSpacing: '0.18em', color: 'var(--brand-gold)', fontWeight: 800, textTransform: 'uppercase' }}>
              SAVE MORE ON BUNDLES
            </div>
            <div style={{ fontSize: '1.2rem', fontWeight: 700, marginTop: 3 }}>
              Free Delivery on ₹499+ &amp; Instant Discounts on Pack of 3 / Pack of 5 Combos
            </div>
          </div>
          <Link
            to="/shop?combo=true"
            style={{
              padding: '11px 22px',
              borderRadius: 999,
              background: 'var(--brand-gold)',
              color: '#231019',
              fontWeight: 800,
              fontSize: '0.76rem',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap'
            }}
          >
            Build Your Combo →
          </Link>
        </div>
      </section>

      {/* Best Sellers */}
      {bestsellers.length > 0 && (
        <section style={{ maxWidth: 1240, margin: '0 auto 64px', padding: '0 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ fontSize: '0.7rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--brand-gold-dark)', fontWeight: 700 }}>
                MOST LOVED
              </div>
              <h2 style={{ fontSize: '2.25rem', color: 'var(--brand-plum)', lineHeight: 1.1 }}>Customer Favorites</h2>
            </div>
            <Link to="/shop?bestSeller=true" style={{ color: 'var(--brand-plum)', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.14em', textTransform: 'uppercase', borderBottom: '1.5px solid var(--brand-gold)', paddingBottom: 3 }}>
              View Best Sellers →
            </Link>
          </div>
          <div className="product-grid">
            {bestsellers.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* Compact Founder Trust Strip (Zero Wall-of-Text) */}
      <section style={{ maxWidth: 1240, margin: '0 auto 52px', padding: '0 20px' }}>
        <div style={{
          background: 'linear-gradient(135deg, #FFFDF9 0%, #F7EFE2 100%)',
          border: '1.5px solid var(--brand-gold)',
          borderRadius: 20,
          padding: '24px 26px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 16,
          alignItems: 'center'
        }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--brand-gold-dark)', fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 6 }}>
              <ShieldCheck size={14} /> Why Shop NuVaya
            </div>
            <h3 style={{ fontSize: '1.45rem', color: 'var(--brand-plum)', margin: '0 0 6px' }}>
              Handcrafted Quality, Direct From Hyderabad
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', lineHeight: 1.55, margin: 0 }}>
              Every piece is checked for fabric softness &amp; neat stitching before dispatch — message us on WhatsApp anytime for live fabric videos.
            </p>
          </div>

          <div style={{ display: 'grid', gap: 8 }}>
            {[
              '✓ Hand-checked softness & shade accuracy before packing',
              '✓ Real WhatsApp fabric videos on request — no bots',
              '✓ COD under ₹300, instant UPI & live courier tracking',
            ].map((point) => (
              <div key={point} style={{ background: '#fff', padding: '10px 14px', borderRadius: 10, border: '1px solid rgba(198,161,99,0.45)', fontSize: '0.82rem', fontWeight: 600, color: 'var(--brand-plum)' }}>
                {point}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Rotating Customer Reviews */}
      {approvedReviews.length > 0 && (() => {
        const activeRev = approvedReviews[reviewSlideIdx % approvedReviews.length];
        const stars = Math.max(1, Math.min(5, Number(activeRev.rating || 5)));
        return (
          <section
            onMouseEnter={() => setReviewPaused(true)}
            onMouseLeave={() => setReviewPaused(false)}
            style={{ maxWidth: 1240, margin: '0 auto 64px', padding: '0 20px' }}
          >
            <div style={{
              background: 'linear-gradient(135deg, #27101B 0%, #3B1829 55%, #231019 100%)',
              border: '1.5px solid var(--brand-gold)',
              borderRadius: 22,
              padding: '28px 26px',
              color: '#FAF6EE',
              boxShadow: '0 20px 44px -16px rgba(39,16,27,0.35)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: '0.68rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--brand-gold)', fontWeight: 800 }}>
                    REAL BUYER LOVE
                  </div>
                  <h2 style={{ fontSize: 'clamp(1.45rem, 2.6vw, 2rem)', margin: '4px 0 0', color: '#FAF6EE' }}>
                    What Our Customers Say
                  </h2>
                </div>

                {approvedReviews.length > 1 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      aria-label="Previous Review"
                      onClick={() => setReviewSlideIdx((prev) => (prev - 1 + approvedReviews.length) % approvedReviews.length)}
                      style={{ width: 34, height: 34, borderRadius: '50%', border: '1px solid var(--brand-gold)', background: 'rgba(255,255,255,0.08)', color: '#FAF6EE', display: 'grid', placeItems: 'center', cursor: 'pointer' }}
                    >
                      <ChevronLeft size={17} />
                    </button>
                    <button
                      type="button"
                      aria-label="Next Review"
                      onClick={() => setReviewSlideIdx((prev) => (prev + 1) % approvedReviews.length)}
                      style={{ width: 34, height: 34, borderRadius: '50%', border: '1px solid var(--brand-gold)', background: 'rgba(255,255,255,0.08)', color: '#FAF6EE', display: 'grid', placeItems: 'center', cursor: 'pointer' }}
                    >
                      <ChevronRight size={17} />
                    </button>
                  </div>
                )}
              </div>

              <div style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(198,161,99,0.4)',
                borderRadius: 16,
                padding: '20px 22px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 18
              }}>
                <div style={{ flex: '1 1 300px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
                    <div style={{ display: 'inline-flex', gap: 3 }}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} size={15} fill={n <= stars ? '#C6A163' : 'transparent'} color="#C6A163" />
                      ))}
                    </div>
                    {activeRev.verifiedPurchase && (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        background: 'rgba(74, 222, 128, 0.16)',
                        border: '1px solid rgba(74, 222, 128, 0.45)',
                        color: '#86EFAC',
                        padding: '2px 10px',
                        borderRadius: 999,
                        fontSize: '0.7rem',
                        fontWeight: 700
                      }}>
                        <BadgeCheck size={13} /> Verified Buyer
                      </span>
                    )}
                  </div>

                  <p style={{ fontSize: '1.05rem', lineHeight: 1.6, color: '#FAF6EE', fontStyle: 'italic', margin: '0 0 12px' }}>
                    <Quote size={15} style={{ color: 'var(--brand-gold)', marginRight: 6, verticalAlign: 'text-top' }} />
                    {activeRev.comment}
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <strong style={{ color: 'var(--brand-gold)', fontSize: '0.92rem' }}>{activeRev.customerName}</strong>
                      {activeRev.productName && (
                        <span style={{ color: '#DFD1BE', fontSize: '0.8rem', marginLeft: 8 }}>
                          • {activeRev.productName}
                        </span>
                      )}
                    </div>

                    {activeRev.productId && (
                      <Link
                        to={`/product/${activeRev.productId}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '7px 14px',
                          borderRadius: 999,
                          background: 'var(--brand-gold)',
                          color: '#231019',
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase'
                        }}
                      >
                        Shop This Piece <ArrowRight size={13} />
                      </Link>
                    )}
                  </div>
                </div>

                {activeRev.imageUrl && (
                  <img
                    src={resolveAssetUrl(activeRev.imageUrl)}
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    alt={activeRev.customerName}
                    style={{ width: 92, height: 112, objectFit: 'cover', borderRadius: 12, border: '1.5px solid var(--brand-gold)', flexShrink: 0 }}
                  />
                )}
              </div>
            </div>
          </section>
        );
      })()}
    </div>
  );
}
