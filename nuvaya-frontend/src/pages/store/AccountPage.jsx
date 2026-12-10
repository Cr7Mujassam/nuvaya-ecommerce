import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Package, MapPin, Heart, User, LogOut, Plus, Trash2, CheckCircle2, Truck } from 'lucide-react';
import axiosClient, { resolveAssetUrl, FALLBACK_IMAGE } from '../../api/axiosClient';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';
import GoogleSignInButton from '../../components/common/GoogleSignInButton';

const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam",
  "Bihar", "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh",
  "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha",
  "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
  "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"
];

export default function AccountPage() {
  const [params, setParams] = useSearchParams();
  const activeTab = params.get('tab') || 'orders';
  const { customer, isSignedIn, loginWithPassword, savePassword, resetPasswordWithGoogle, googleClientId, updateProfile, addAddress, updateAddress, deleteAddress, logout } = useCustomerAuth();
  const { wishlistIds, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [wishlistProducts, setWishlistProducts] = useState([]);

  const [profileForm, setProfileForm] = useState({ fullName: '', mobile: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetConfirmPass, setResetConfirmPass] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [setupNameInput, setSetupNameInput] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const resetGoogleBtnRef = React.useRef(null);

  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    recipientName: '',
    mobile: '',
    addressLine: '',
    city: '',
    state: 'Telangana',
    pinCode: '',
    defaultAddress: true,
  });
  const [savingAddr, setSavingAddr] = useState(false);

  useEffect(() => {
    if (customer) {
      setProfileForm({
        fullName: customer.fullName || '',
        mobile: customer.mobile || '',
      });
      setSetupNameInput((prev) => prev || customer.fullName || '');
      setAddrForm((prev) => ({
        ...prev,
        recipientName: prev.recipientName || customer.fullName || '',
        mobile: prev.mobile || customer.mobile || '',
      }));
    }
  }, [customer]);

  useEffect(() => {
    if (!isSignedIn) return;
    setLoadingOrders(true);
    axiosClient.get('/customer/orders')
      .then(({ data }) => setOrders(Array.isArray(data) ? data : []))
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
  }, [isSignedIn]);

  useEffect(() => {
    if (!wishlistIds.length) {
      setWishlistProducts([]);
      return;
    }
    axiosClient.get('/products?size=100')
      .then(({ data }) => {
        const all = data?.content || [];
        setWishlistProducts(all.filter((p) => wishlistIds.includes(Number(p.id))));
      })
      .catch(() => {});
  }, [wishlistIds]);


  useEffect(() => {
    if (!forgotMode || isSignedIn || !googleClientId || !resetGoogleBtnRef.current) return;
    let cancelled = false;
    const renderResetBtn = () => {
      if (cancelled || !window.google?.accounts?.id || !resetGoogleBtnRef.current) return false;
      resetGoogleBtnRef.current.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          setAuthError('');
          if (!resetNewPass || resetNewPass.length < 6) {
            setAuthError('Enter a new password of at least 6 characters first, then click Google verify.');
            return;
          }
          if (resetNewPass !== resetConfirmPass) {
            setAuthError('Passwords do not match.');
            return;
          }
          try {
            await resetPasswordWithGoogle(response.credential, resetNewPass);
            setForgotMode(false);
            setResetNewPass('');
            setResetConfirmPass('');
          } catch (err) {
            setAuthError(err?.response?.data?.message || 'Google password reset failed.');
          }
        },
      });
      window.google.accounts.id.renderButton(resetGoogleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: 280,
      });
      return true;
    };
    if (!renderResetBtn()) {
      const iv = setInterval(() => { if (renderResetBtn()) clearInterval(iv); }, 300);
      return () => { cancelled = true; clearInterval(iv); };
    }
    return () => { cancelled = true; };
  }, [forgotMode, isSignedIn, googleClientId, resetNewPass, resetConfirmPass]);

  const setTab = (t) => setParams({ tab: t });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg('');
    try {
      await updateProfile(profileForm);
      setProfileMsg('Profile updated successfully.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setSavingAddr(true);
    try {
      await addAddress(addrForm);
      setShowAddrForm(false);
      setAddrForm({
        label: 'Home',
        recipientName: customer?.fullName || '',
        mobile: customer?.mobile || '',
        addressLine: '',
        city: '',
        state: 'Telangana',
        pinCode: '',
        defaultAddress: false,
      });
    } finally {
      setSavingAddr(false);
    }
  };

  if (!isSignedIn) {
    const handleDirectLogin = async (e) => {
      e.preventDefault();
      setAuthError('');
      try {
        await loginWithPassword(loginEmail, loginPassword);
      } catch (err) {
        setAuthError(err?.response?.data?.message || 'Invalid email or password.');
      }
    };

    return (
      <div style={{ maxWidth: 480, margin: '56px auto', padding: '34px 26px', background: '#fff', borderRadius: 20, border: '1.5px solid var(--brand-gold)', boxShadow: '0 18px 42px rgba(44,20,31,0.08)' }}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <span style={{ fontSize: '0.72rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--brand-gold-dark)', fontWeight: 700 }}>
            NuVaya Member Lounge
          </span>
          <h1 style={{ fontSize: '2rem', color: 'var(--brand-plum)', margin: '6px 0 8px' }}>
            {forgotMode ? 'Reset Password via Google' : 'Sign In to Your Account'}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.55, margin: 0 }}>
            {forgotMode
              ? 'Enter your new password below, then verify your registered Google account to save it.'
              : 'New customer? Sign in once with Google to create your profile & password. Returning customers can sign in directly with Email & Password.'}
          </p>
        </div>

        {authError && (
          <div style={{ background: '#FDECEA', color: '#9E2A2B', padding: '10px 12px', borderRadius: 10, fontSize: '0.82rem', fontWeight: 600, marginBottom: 14 }}>
            {authError}
          </div>
        )}

        {!forgotMode ? (
          <>
            <form onSubmit={handleDirectLogin} style={{ display: 'grid', gap: 12, marginBottom: 18 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: 4 }}>Email Address *</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }}
                />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700 }}>Password *</label>
                  <button
                    type="button"
                    onClick={() => { setForgotMode(true); setAuthError(''); }}
                    style={{ background: 'none', border: 'none', padding: 0, color: 'var(--brand-gold-dark)', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    Forgot Password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your NuVaya password"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }}
                />
              </div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                Sign In with Password
              </button>
            </form>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '16px 0', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.12em' }}>
              <span style={{ flex: 1, height: 1, background: 'var(--border-sand)' }} />
              <span>First Time / One-Tap Google</span>
              <span style={{ flex: 1, height: 1, background: 'var(--border-sand)' }} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18 }}>
              <GoogleSignInButton width={280} />
            </div>
          </>
        ) : (
          <div style={{ display: 'grid', gap: 12, marginBottom: 18 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: 4 }}>New Password (min 6 characters) *</label>
              <input
                type="password"
                value={resetNewPass}
                onChange={(e) => setResetNewPass(e.target.value)}
                placeholder="Create new password"
                style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: 4 }}>Confirm New Password *</label>
              <input
                type="password"
                value={resetConfirmPass}
                onChange={(e) => setResetConfirmPass(e.target.value)}
                placeholder="Re-enter new password"
                style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }}
              />
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              Step 2: Click below to verify your Google account and save this password:
            </div>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div ref={resetGoogleBtnRef} />
            </div>
            <button
              type="button"
              onClick={() => { setForgotMode(false); setAuthError(''); }}
              style={{ background: 'none', border: 'none', color: 'var(--brand-plum)', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
            >
              ← Back to Password Sign In
            </button>
          </div>
        )}

        <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          Prefer guest tracking? <Link to="/track-order" style={{ color: 'var(--brand-plum)', fontWeight: 700, textDecoration: 'underline' }}>Track Order by ID</Link>
        </div>
      </div>
    );
  }

  const addresses = customer?.addresses || [];

  return (
    <div style={{ maxWidth: 1120, margin: '34px auto 72px', padding: '0 20px' }}>
      {/* Header Card */}
      <div style={{ background: 'linear-gradient(135deg, #240F19 0%, #3A1929 100%)', color: '#FBF8F3', borderRadius: 20, padding: '24px 26px', border: '1.5px solid var(--brand-gold)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {customer?.avatarUrl ? (
            <img src={customer.avatarUrl} alt={customer.fullName} referrerPolicy="no-referrer" style={{ width: 54, height: 54, borderRadius: '50%', border: '2px solid var(--brand-gold)', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: 54, height: 54, borderRadius: '50%', background: 'var(--brand-gold)', color: '#240F19', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: '1.3rem' }}>
              {(customer?.fullName || 'N')[0].toUpperCase()}
            </div>
          )}
          <div>
            <div style={{ fontSize: '0.68rem', letterSpacing: '0.18em', textTransform: 'uppercase', color: '#F5D487', fontWeight: 700 }}>
              Welcome Back
            </div>
            <h1 style={{ margin: '2px 0', fontSize: '1.65rem', color: '#FFFFFF' }}>{customer?.fullName}</h1>
            <div style={{ fontSize: '0.83rem', color: '#E8DCC8' }}>{customer?.email}{customer?.mobile ? ` • +91 ${customer.mobile}` : ''}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          style={{ background: 'rgba(255,255,255,0.1)', color: '#F5D487', border: '1px solid rgba(245,212,135,0.45)', borderRadius: 999, padding: '8px 16px', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <LogOut size={15} /> Sign Out
        </button>
      </div>

      {customer && !customer.hasPassword && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setPasswordMsg('');
            if (newPasswordInput.length < 6) {
              setPasswordMsg('Password must be at least 6 characters.');
              return;
            }
            if (newPasswordInput !== confirmPasswordInput) {
              setPasswordMsg('Passwords do not match.');
              return;
            }
            setSavingPassword(true);
            try {
              await savePassword(newPasswordInput, setupNameInput);
              setNewPasswordInput('');
              setConfirmPasswordInput('');
              setPasswordMsg('Password saved! Next time you can sign in directly with your email and password.');
            } catch (err) {
              setPasswordMsg(err?.response?.data?.message || 'Could not save password.');
            } finally {
              setSavingPassword(false);
            }
          }}
          style={{ background: '#FFFDF8', border: '1.5px solid var(--brand-gold)', borderRadius: 16, padding: 20, marginBottom: 22, display: 'grid', gap: 12 }}
        >
          <div>
            <div style={{ fontSize: '0.72rem', letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--brand-gold-dark)', fontWeight: 800 }}>
              Complete Your Account Setup
            </div>
            <h3 style={{ margin: '3px 0 4px', color: 'var(--brand-plum)', fontSize: '1.15rem' }}>
              Confirm Your Name & Set a Password for Direct Login
            </h3>
            <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--text-muted)' }}>
              Google verified <strong>{customer.email}</strong>. Customize your display name and set a password so you can log in directly next time without Google.
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
            <input
              required
              value={setupNameInput}
              onChange={(e) => setSetupNameInput(e.target.value)}
              placeholder="Your Display Name"
              style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }}
            />
            <input
              type="password"
              required
              value={newPasswordInput}
              onChange={(e) => setNewPasswordInput(e.target.value)}
              placeholder="Create Password (min 6 chars)"
              style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }}
            />
            <input
              type="password"
              required
              value={confirmPasswordInput}
              onChange={(e) => setConfirmPasswordInput(e.target.value)}
              placeholder="Confirm Password"
              style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }}
            />
            <button type="submit" disabled={savingPassword} className="btn-primary">
              {savingPassword ? 'Saving...' : 'Save Name & Password'}
            </button>
          </div>
          {passwordMsg && <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--brand-plum)' }}>{passwordMsg}</div>}
        </form>
      )}

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 24 }}>
        {[
          { id: 'orders', label: `My Orders (${orders.length})`, icon: Package },
          { id: 'addresses', label: `Saved Addresses (${addresses.length})`, icon: MapPin },
          { id: 'wishlist', label: `Wishlist (${wishlistIds.length})`, icon: Heart },
          { id: 'profile', label: 'Profile Details', icon: User },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                padding: '10px 18px',
                borderRadius: 999,
                border: active ? '1.5px solid var(--brand-plum)' : '1px solid var(--border-sand)',
                background: active ? 'var(--brand-plum)' : '#fff',
                color: active ? '#F5D487' : 'var(--brand-plum)',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7
              }}
            >
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* ORDERS TAB */}
      {activeTab === 'orders' && (
        <div style={{ display: 'grid', gap: 16 }}>
          {loadingOrders ? (
            <div style={{ background: '#fff', padding: 32, borderRadius: 16, textAlign: 'center', color: 'var(--text-muted)' }}>Loading your orders...</div>
          ) : orders.length === 0 ? (
            <div style={{ background: '#fff', padding: 38, borderRadius: 16, border: '1px solid var(--border-sand)', textAlign: 'center' }}>
              <h3 style={{ color: 'var(--brand-plum)', marginBottom: 8 }}>No orders linked yet</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 18 }}>
                Orders placed while signed in—or using your email ({customer?.email})—will appear automatically here.
              </p>
              <Link to="/shop" className="btn-primary">Explore Collection</Link>
            </div>
          ) : (
            orders.map((ord) => (
              <div key={ord.id} style={{ background: '#fff', padding: 22, borderRadius: 16, border: '1px solid var(--border-sand)', boxShadow: '0 6px 20px rgba(44,20,31,0.04)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingBottom: 12, borderBottom: '1px solid var(--border-sand)' }}>
                  <div>
                    <span style={{ fontWeight: 800, color: 'var(--brand-plum)', fontSize: '1rem' }}>{ord.orderReference}</span>
                    <span style={{ marginLeft: 10, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {ord.createdAt ? new Date(ord.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ padding: '4px 11px', borderRadius: 999, fontSize: '0.73rem', fontWeight: 800, background: '#FAF5EC', color: 'var(--brand-gold-dark)', border: '1px solid rgba(198,161,99,0.45)' }}>
                      {ord.status}
                    </span>
                    <span style={{ fontWeight: 800, color: 'var(--brand-plum)', fontSize: '0.98rem' }}>
                      ₹{Number(ord.finalAmount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
                  {(ord.items || []).map((it, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', color: 'var(--text-dark)' }}>
                      <span>
                        <strong>{it.productName}</strong>
                        {it.selectedColor ? ` • ${it.selectedColor}` : ''}
                        {it.packName && it.packName !== 'Single Piece' ? ` (${it.packName})` : ''}
                        {` × ${it.quantity}`}
                      </span>
                      <span style={{ fontWeight: 600 }}>₹{Number(it.lineTotal || 0).toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 14, paddingTop: 12, borderTop: '1px dashed var(--border-sand)', fontSize: '0.82rem' }}>
                  <div style={{ color: 'var(--text-muted)' }}>
                    Deliver to: <strong style={{ color: 'var(--text-dark)' }}>{ord.city}, {ord.state} - {ord.pinCode}</strong>
                    {ord.trackingId ? ` • AWB: ${ord.trackingId}` : ''}
                  </div>
                  <Link
                    to={`/track-order?ref=${encodeURIComponent(ord.orderReference)}`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--brand-plum)', fontWeight: 700, textDecoration: 'underline' }}
                  >
                    <Truck size={14} /> Track Shipment
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ADDRESSES TAB */}
      {activeTab === 'addresses' && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: '1.35rem', color: 'var(--brand-plum)' }}>Saved Delivery Addresses</h2>
            <button type="button" onClick={() => setShowAddrForm(!showAddrForm)} className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Plus size={16} /> {showAddrForm ? 'Cancel' : 'Add New Address'}
            </button>
          </div>

          {showAddrForm && (
            <form onSubmit={handleSaveAddress} style={{ background: '#fff', padding: 22, borderRadius: 16, border: '1.5px solid var(--brand-gold)', display: 'grid', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: 4 }}>Address Label</label>
                  <select value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }}>
                    <option value="Home">Home</option>
                    <option value="Work">Work</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: 4 }}>Recipient Full Name *</label>
                  <input required value={addrForm.recipientName} onChange={(e) => setAddrForm({ ...addrForm, recipientName: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: 4 }}>Mobile Number *</label>
                  <input required value={addrForm.mobile} onChange={(e) => setAddrForm({ ...addrForm, mobile: e.target.value })} placeholder="10-digit mobile" style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }} />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: 4 }}>House / Flat / Street / Landmark *</label>
                <input required value={addrForm.addressLine} onChange={(e) => setAddrForm({ ...addrForm, addressLine: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: 4 }}>City *</label>
                  <input required value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: 4 }}>State *</label>
                  <select required value={addrForm.state} onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }}>
                    {INDIAN_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: 4 }}>PIN Code *</label>
                  <input required value={addrForm.pinCode} onChange={(e) => setAddrForm({ ...addrForm, pinCode: e.target.value })} maxLength={6} style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }} />
                </div>
              </div>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', fontWeight: 600 }}>
                <input type="checkbox" checked={addrForm.defaultAddress} onChange={(e) => setAddrForm({ ...addrForm, defaultAddress: e.target.checked })} />
                Set as default checkout address
              </label>
              <div>
                <button type="submit" disabled={savingAddr} className="btn-primary">
                  {savingAddr ? 'Saving...' : 'Save Delivery Address'}
                </button>
              </div>
            </form>
          )}

          {addresses.length === 0 ? (
            <div style={{ background: '#fff', padding: 32, borderRadius: 16, border: '1px solid var(--border-sand)', textAlign: 'center', color: 'var(--text-muted)' }}>
              No saved addresses yet. Add your home or office address for one-tap checkout.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
              {addresses.map((addr) => (
                <div key={addr.id} style={{ background: '#fff', padding: 20, borderRadius: 16, border: addr.defaultAddress ? '1.5px solid var(--brand-gold)' : '1px solid var(--border-sand)', display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--brand-gold-dark)' }}>
                      {addr.label} {addr.defaultAddress ? '• Default' : ''}
                    </span>
                    <button type="button" onClick={() => deleteAddress(addr.id)} style={{ background: '#FDECEA', color: '#9E2A2B', border: 'none', borderRadius: 8, padding: '5px 8px', cursor: 'pointer' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div style={{ fontWeight: 700, color: 'var(--brand-plum)' }}>{addr.recipientName}</div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-dark)', lineHeight: 1.5 }}>
                    {addr.addressLine}, {addr.city}, {addr.state} - {addr.pinCode}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Mobile: {addr.mobile}</div>
                  {!addr.defaultAddress && (
                    <button
                      type="button"
                      onClick={() => updateAddress(addr.id, { defaultAddress: true })}
                      style={{ justifySelf: 'start', marginTop: 4, background: 'var(--bg-cream)', color: 'var(--brand-plum)', border: '1px solid var(--border-sand)', borderRadius: 8, padding: '5px 11px', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Set as Default
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* WISHLIST TAB */}
      {activeTab === 'wishlist' && (
        <div>
          {wishlistProducts.length === 0 ? (
            <div style={{ background: '#fff', padding: 36, borderRadius: 16, border: '1px solid var(--border-sand)', textAlign: 'center' }}>
              <h3 style={{ color: 'var(--brand-plum)', marginBottom: 8 }}>Your wishlist is empty</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 18 }}>Tap the heart icon on any hijab or abaya to save it to your account.</p>
              <Link to="/shop" className="btn-primary">Browse Store</Link>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 18 }}>
              {wishlistProducts.map((p) => {
                const img = resolveAssetUrl(p.images?.[0]?.imageUrl);
                const price = p.discountPrice && p.discountPrice > 0 ? p.discountPrice : p.basePrice;
                return (
                  <div key={p.id} style={{ background: '#fff', borderRadius: 16, overflow: 'hidden', border: '1px solid var(--border-sand)', display: 'flex', flexDirection: 'column' }}>
                    <Link to={`/product/${p.id}`}>
                      <img src={img} onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }} alt={p.name} style={{ width: '100%', height: 240, objectFit: 'cover' }} />
                    </Link>
                    <div style={{ padding: 14, display: 'grid', gap: 8, flex: 1 }}>
                      <Link to={`/product/${p.id}`} style={{ fontWeight: 700, color: 'var(--brand-plum)', fontSize: '0.95rem' }}>{p.name}</Link>
                      <div style={{ fontWeight: 800, color: 'var(--brand-gold-dark)' }}>₹{Number(price || 0).toLocaleString('en-IN')}</div>
                      <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                        <button
                          type="button"
                          onClick={() => addToCart(p, p.colors?.[0]?.name || 'Standard', p.availableSizes?.[0] || 'Standard', 1, null)}
                          className="btn-primary"
                          style={{ flex: 1, padding: '8px 10px', fontSize: '0.78rem' }}
                        >
                          Add to Bag
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromWishlist(p.id)}
                          style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-sand)', background: '#FDECEA', color: '#9E2A2B', cursor: 'pointer' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PROFILE TAB */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile} style={{ maxWidth: 540, background: '#fff', padding: 26, borderRadius: 16, border: '1px solid var(--border-sand)', display: 'grid', gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: '1.35rem', color: 'var(--brand-plum)' }}>Personal Details</h2>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>Google Email (Verified)</label>
            <input disabled value={customer?.email || ''} style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)', background: 'var(--bg-cream)', color: 'var(--text-muted)' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>Full Name *</label>
            <input required value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>Mobile Number (Links WhatsApp / COD Orders)</label>
            <input value={profileForm.mobile} onChange={(e) => setProfileForm({ ...profileForm, mobile: e.target.value })} placeholder="e.g. 9876543210" style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }} />
          </div>
          {profileMsg && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#1E6B43', fontSize: '0.84rem', fontWeight: 700 }}>
              <CheckCircle2 size={16} /> {profileMsg}
            </div>
          )}
          <div>
            <button type="submit" disabled={savingProfile} className="btn-primary">
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border-sand)', margin: '8px 0' }} />
          <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--brand-plum)' }}>
            {customer?.hasPassword ? 'Change Login Password' : 'Create Login Password'}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
            <input
              type="password"
              value={newPasswordInput}
              onChange={(e) => setNewPasswordInput(e.target.value)}
              placeholder="New Password (min 6 chars)"
              style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }}
            />
            <input
              type="password"
              value={confirmPasswordInput}
              onChange={(e) => setConfirmPasswordInput(e.target.value)}
              placeholder="Confirm Password"
              style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)' }}
            />
          </div>
          {passwordMsg && <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1E6B43' }}>{passwordMsg}</div>}
          <div>
            <button
              type="button"
              disabled={savingPassword}
              onClick={async () => {
                setPasswordMsg('');
                if (newPasswordInput.length < 6) {
                  setPasswordMsg('Password must be at least 6 characters.');
                  return;
                }
                if (newPasswordInput !== confirmPasswordInput) {
                  setPasswordMsg('Passwords do not match.');
                  return;
                }
                setSavingPassword(true);
                try {
                  await savePassword(newPasswordInput, profileForm.fullName);
                  setNewPasswordInput('');
                  setConfirmPasswordInput('');
                  setPasswordMsg('Login password updated successfully.');
                } catch (err) {
                  setPasswordMsg(err?.response?.data?.message || 'Failed to update password.');
                } finally {
                  setSavingPassword(false);
                }
              }}
              className="btn-outline"
            >
              {savingPassword ? 'Updating...' : 'Save Password'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
