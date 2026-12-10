import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Search, Download, Menu, X, ChevronDown, Heart, User } from 'lucide-react';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';
import { useAppInstallState } from '../../hooks/useAppInstallState';
import axiosClient from '../../api/axiosClient';

export default function Navbar() {
  const { items, storeSettings, setDrawerOpen } = useCart();
  const { wishlistCount } = useWishlist();
  const { customer, isSignedIn } = useCustomerAuth();
  const { isInstalled } = useAppInstallState();
  const [search, setSearch] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [expandedMobileCatId, setExpandedMobileCatId] = useState(null);
  const [openDropdownSlug, setOpenDropdownSlug] = useState(null);
  const [categories, setCategories] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    axiosClient.get('/categories').then((r) => setCategories(r.data || [])).catch(() => {});
  }, []);

  const mainCategories = categories.filter((c) => !c.parentCategoryId);
  const subCategoriesFor = (parentId) =>
    categories.filter((c) => String(c.parentCategoryId) === String(parentId));

  // Show up to 5 main categories directly in the dedicated category strip; group extras under "More ▾"
  const visibleMainCategories = mainCategories.slice(0, 5);
  const overflowMainCategories = mainCategories.slice(5);

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/shop?search=${encodeURIComponent(search)}`);
    setMobileMenu(false);
  };

  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 40,
      background: 'rgba(251, 248, 243, 0.96)',
      backdropFilter: 'blur(14px)',
      WebkitBackdropFilter: 'blur(14px)',
      borderBottom: '1px solid rgba(198, 161, 99, 0.35)',
      width: '100%'
    }}>
      {storeSettings?.announcementText && (
        <div style={{
          background: 'linear-gradient(90deg, #1E0C15 0%, #2F1422 50%, #1E0C15 100%)',
          color: '#F5ECDC',
          textAlign: 'center',
          fontSize: '0.72rem',
          fontWeight: 500,
          padding: '8px 12px',
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          borderBottom: '1px solid rgba(198,161,99,0.35)'
        }}>
          {storeSettings.announcementText}
        </div>
      )}

      {/* Tier 1: Brand Wordmark + Search Bar + Action Icons (never collides with nav links) */}
      <div className="nav-header-row" style={{
        maxWidth: 1280,
        margin: '0 auto',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        width: '100%'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <button className="nav-mobile-btn" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Toggle Menu">
            {mobileMenu ? <X size={24} /> : <Menu size={24} />}
          </button>

          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            <img
              className="nav-brand-logo"
              src="/nuvaya-logo.png?v=winter2"
              alt="NuVaya Winter Emblem"
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                border: '1.5px solid var(--brand-gold)',
                objectFit: 'cover',
                boxShadow: '0 4px 12px rgba(44, 20, 31, 0.18)',
                flexShrink: 0
              }}
            />
            <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start' }}>
              <span className="crest-font nav-brand-crest" style={{ fontSize: '1.5rem', fontWeight: 600, letterSpacing: '0.22em', color: 'var(--brand-plum)', lineHeight: 1 }}>
                NUVAYA
              </span>
              <span style={{ fontSize: '0.54rem', letterSpacing: '0.28em', color: 'var(--brand-gold-dark)', fontWeight: 700, textTransform: 'uppercase', marginTop: 4 }}>
                Winter Edition
              </span>
            </span>
          </Link>
        </div>

        <form
          onSubmit={handleSearch}
          className="nav-desktop-search"
          style={{ flex: '1 1 320px', maxWidth: 420, margin: '0 auto' }}
        >
          <Search size={15} color="var(--brand-gold-dark)" style={{ flexShrink: 0 }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search hijabs, abayas, fabrics..."
            style={{ border: 'none', background: 'transparent', outline: 'none', paddingLeft: 10, fontSize: '0.84rem', color: 'var(--brand-plum)', width: '100%' }}
          />
        </form>

        <div className="nav-action-group" style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <Link
            to="/account"
            title={isSignedIn ? `${customer?.fullName} — My Account` : 'Sign In / My Account'}
            aria-label="My Account"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 10px',
              borderRadius: 999,
              border: '1px solid rgba(198,161,99,0.5)',
              background: isSignedIn ? '#FAF5EC' : 'transparent',
              color: 'var(--brand-plum)',
              fontSize: '0.74rem',
              fontWeight: 700,
              whiteSpace: 'nowrap'
            }}
          >
            {isSignedIn && customer?.avatarUrl ? (
              <img src={customer.avatarUrl} alt={customer.fullName} referrerPolicy="no-referrer" style={{ width: 20, height: 20, borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              <User size={16} strokeWidth={1.9} />
            )}
            <span>{isSignedIn ? (customer?.fullName?.split(' ')[0] || 'Account') : 'Sign In'}</span>
          </Link>
          <Link to="/wishlist" title="My Wishlist" aria-label="My Wishlist" style={{ position: 'relative', color: 'var(--brand-plum)', display: 'inline-flex', padding: 6 }}>
            <Heart size={20} strokeWidth={1.8} fill={wishlistCount > 0 ? '#9E2A2B' : 'transparent'} color={wishlistCount > 0 ? '#9E2A2B' : 'var(--brand-plum)'} />
            {wishlistCount > 0 && (
              <span style={{
                position: 'absolute',
                top: 0,
                right: -2,
                background: '#9E2A2B',
                color: '#FBF8F3',
                border: '1px solid var(--brand-gold)',
                borderRadius: '50%',
                fontSize: '0.62rem',
                width: 17,
                height: 17,
                display: 'grid',
                placeItems: 'center',
                fontWeight: 700
              }}>
                {wishlistCount}
              </span>
            )}
          </Link>
          {!isInstalled && (<Link
            className="nav-app-pill"
            to="/download-app"
            title="Download NuVaya App"
            style={{
              background: 'var(--brand-plum)',
              color: '#F5D487',
              border: '1px solid var(--brand-gold)',
              borderRadius: 999,
              padding: '6px 12px',
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.06em',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              whiteSpace: 'nowrap'
            }}
          >
            <Download size={13} /> App
          </Link>)}
          <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Shopping Bag" style={{ position: 'relative', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--brand-plum)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: 6, flexShrink: 0 }}>
            <ShoppingBag size={21} strokeWidth={1.8} />
            {totalCount > 0 && (
              <span style={{
                position: 'absolute',
                top: 0,
                right: -2,
                background: 'var(--brand-plum)',
                color: '#FBF8F3',
                border: '1px solid var(--brand-gold)',
                borderRadius: '50%',
                fontSize: '0.65rem',
                width: 18,
                height: 18,
                display: 'grid',
                placeItems: 'center',
                fontWeight: 700
              }}>
                {totalCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Tier 2: Dedicated Full-Width Desktop Category Bar (generous spacing, zero overlap) */}
      <nav
        className="nav-desktop-links"
        style={{
          width: '100%',
          borderTop: '1px solid rgba(198, 161, 99, 0.25)',
          background: 'rgba(255, 253, 249, 0.85)',
          padding: '9px 24px',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 26,
          flexWrap: 'wrap',
          fontSize: '0.76rem',
          letterSpacing: '0.11em'
        }}
      >
        <Link to="/shop" style={{ whiteSpace: 'nowrap' }}>All Collections</Link>

        {visibleMainCategories.length > 0 ? (
          visibleMainCategories.map((mc) => {
            const kids = subCategoriesFor(mc.id);
            if (kids.length === 0) {
              return (
                <Link key={mc.id} to={`/shop?category=${encodeURIComponent(mc.slug)}`} style={{ whiteSpace: 'nowrap' }}>
                  {mc.name}
                </Link>
              );
            }
            return (
              <div
                key={mc.id}
                style={{ position: 'relative' }}
                onMouseEnter={() => setOpenDropdownSlug(mc.slug)}
                onMouseLeave={() => setOpenDropdownSlug(null)}
              >
                <Link
                  to={`/shop?category=${encodeURIComponent(mc.slug)}`}
                  onClick={() => setOpenDropdownSlug(null)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}
                >
                  {mc.name} <ChevronDown size={13} />
                </Link>

                {openDropdownSlug === mc.slug && (
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    paddingTop: 9,
                    minWidth: 225,
                    zIndex: 50
                  }}>
                    <div style={{
                      background: '#FFFFFF',
                      border: '1px solid rgba(198,161,99,0.55)',
                      borderRadius: 12,
                      padding: '8px 0',
                      boxShadow: '0 16px 36px rgba(39,16,27,0.14)',
                      display: 'grid',
                      maxHeight: '65vh',
                      overflowY: 'auto'
                    }}>
                      <Link
                        to={`/shop?category=${encodeURIComponent(mc.slug)}`}
                        onClick={() => setOpenDropdownSlug(null)}
                        style={{
                          padding: '9px 16px',
                          fontSize: '0.75rem',
                          letterSpacing: '0.1em',
                          fontWeight: 700,
                          color: 'var(--brand-plum)',
                          display: 'block',
                          borderBottom: '1px solid var(--border-sand)',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        All {mc.name}
                      </Link>
                      {kids.map((sc) => (
                        <Link
                          key={sc.id}
                          to={`/shop?category=${encodeURIComponent(mc.slug)}&subCategory=${encodeURIComponent(sc.slug)}`}
                          onClick={() => setOpenDropdownSlug(null)}
                          style={{
                            padding: '9px 16px',
                            fontSize: '0.75rem',
                            letterSpacing: '0.08em',
                            color: 'var(--brand-plum)',
                            display: 'block',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {sc.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <>
            <Link to="/shop?category=hijabs" style={{ whiteSpace: 'nowrap' }}>Hijabs</Link>
            <Link to="/shop?category=abayas" style={{ whiteSpace: 'nowrap' }}>Abayas</Link>
          </>
        )}

        {overflowMainCategories.length > 0 && (
          <div
            style={{ position: 'relative' }}
            onMouseEnter={() => setOpenDropdownSlug('__more__')}
            onMouseLeave={() => setOpenDropdownSlug(null)}
          >
            <button
              type="button"
              onClick={() => setOpenDropdownSlug(openDropdownSlug === '__more__' ? null : '__more__')}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                font: 'inherit',
                color: 'inherit',
                letterSpacing: 'inherit',
                textTransform: 'uppercase',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: 0,
                whiteSpace: 'nowrap'
              }}
            >
              More <ChevronDown size={13} />
            </button>

            {openDropdownSlug === '__more__' && (
              <div style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                paddingTop: 9,
                minWidth: 230,
                zIndex: 50
              }}>
                <div style={{
                  background: '#FFFFFF',
                  border: '1px solid rgba(198,161,99,0.55)',
                  borderRadius: 12,
                  padding: '8px 0',
                  boxShadow: '0 16px 36px rgba(39,16,27,0.14)',
                  display: 'grid',
                  maxHeight: '65vh',
                  overflowY: 'auto'
                }}>
                  {overflowMainCategories.map((mc) => {
                    const kids = subCategoriesFor(mc.id);
                    return (
                      <React.Fragment key={mc.id}>
                        <Link
                          to={`/shop?category=${encodeURIComponent(mc.slug)}`}
                          onClick={() => setOpenDropdownSlug(null)}
                          style={{
                            padding: '9px 16px',
                            fontSize: '0.75rem',
                            letterSpacing: '0.09em',
                            fontWeight: 700,
                            color: 'var(--brand-plum)',
                            display: 'block',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {mc.name}
                        </Link>
                        {kids.map((sc) => (
                          <Link
                            key={sc.id}
                            to={`/shop?category=${encodeURIComponent(mc.slug)}&subCategory=${encodeURIComponent(sc.slug)}`}
                            onClick={() => setOpenDropdownSlug(null)}
                            style={{
                              padding: '7px 16px 7px 26px',
                              fontSize: '0.72rem',
                              letterSpacing: '0.08em',
                              color: 'var(--brand-gold-dark)',
                              display: 'block',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            ↳ {sc.name}
                          </Link>
                        ))}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        <Link to="/shop?category=new-arrivals" style={{ whiteSpace: 'nowrap' }}>New Arrivals</Link>
        <Link to="/shop?category=best-sellers" style={{ whiteSpace: 'nowrap' }}>Bundles</Link>
        <Link to="/track-order" style={{ whiteSpace: 'nowrap' }}>Track Order</Link>
      </nav>

      {mobileMenu && (
        <div style={{ background: 'var(--bg-ivory)', padding: '18px 22px 26px', borderTop: '1px solid var(--border-sand)', display: 'grid', gap: 14, color: 'var(--brand-plum)', fontWeight: 600, fontSize: '0.86rem', letterSpacing: '0.08em', textTransform: 'uppercase', maxHeight: '78vh', overflowY: 'auto' }}>
          <form onSubmit={handleSearch} style={{ display: 'flex', alignItems: 'center', background: '#fff', padding: '10px 14px', borderRadius: 999, border: '1px solid var(--brand-gold)' }}>
            <Search size={16} color="var(--brand-gold-dark)" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search hijabs, abayas..."
              style={{ border: 'none', background: 'transparent', outline: 'none', paddingLeft: 8, fontSize: '0.9rem', width: '100%' }}
            />
          </form>
          <Link to="/shop" onClick={() => setMobileMenu(false)}>All Collections</Link>
          {mainCategories.map((mc) => {
            const kids = subCategoriesFor(mc.id);
            const isExpanded = String(expandedMobileCatId) === String(mc.id);
            return (
              <React.Fragment key={mc.id}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <Link
                    to={`/shop?category=${encodeURIComponent(mc.slug)}`}
                    onClick={() => { setMobileMenu(false); setExpandedMobileCatId(null); }}
                    style={{ flex: 1 }}
                  >
                    {mc.name}
                  </Link>
                  {kids.length > 0 && (
                    <button
                      type="button"
                      aria-label={`Toggle ${mc.name} subcategories`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setExpandedMobileCatId(isExpanded ? null : mc.id);
                      }}
                      style={{
                        background: 'rgba(198, 161, 99, 0.14)',
                        border: '1px solid rgba(198, 161, 99, 0.45)',
                        borderRadius: 8,
                        padding: '4px 9px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--brand-plum)',
                        cursor: 'pointer'
                      }}
                    >
                      <ChevronDown
                        size={15}
                        style={{
                          transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.2s ease'
                        }}
                      />
                    </button>
                  )}
                </div>
                {isExpanded && kids.map((sc) => (
                  <Link
                    key={sc.id}
                    to={`/shop?category=${encodeURIComponent(mc.slug)}&subCategory=${encodeURIComponent(sc.slug)}`}
                    onClick={() => { setMobileMenu(false); setExpandedMobileCatId(null); }}
                    style={{ paddingLeft: 14, fontSize: '0.8rem', color: 'var(--brand-gold-dark)' }}
                  >
                    ↳ {sc.name}
                  </Link>
                ))}
              </React.Fragment>
            );
          })}
          <Link to="/shop?category=new-arrivals" onClick={() => setMobileMenu(false)}>New Arrivals</Link>
          <Link to="/shop?category=best-sellers" onClick={() => setMobileMenu(false)}>Bundles (Pack of 3 & 5)</Link>
          <Link to="/track-order" onClick={() => setMobileMenu(false)}>Track Order</Link>
          <Link to="/account" onClick={() => setMobileMenu(false)}>{isSignedIn ? `My Account (${customer?.fullName?.split(" ")[0] || "Profile"})` : "Sign In with Google"}</Link>
          <Link to="/wishlist" onClick={() => setMobileMenu(false)}>My Wishlist ({wishlistCount})</Link>
          <Link to="/download-app" onClick={() => setMobileMenu(false)} style={{ color: 'var(--brand-gold-dark)' }}>Download Mobile App</Link>
        </div>
      )}
    </header>
  );
}
