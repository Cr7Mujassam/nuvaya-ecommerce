import React, { createContext, useContext, useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';

const WishlistContext = createContext(null);
const STORAGE_KEY = 'nuvaya_wishlist_ids';

export function WishlistProvider({ children }) {
  const [wishlistIds, setWishlistIds] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.map(Number) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds]);

  useEffect(() => {
    const handler = (e) => {
      if (Array.isArray(e.detail)) {
        setWishlistIds(e.detail.map(Number));
      }
    };
    window.addEventListener('nuvaya:wishlist-updated', handler);
    return () => window.removeEventListener('nuvaya:wishlist-updated', handler);
  }, []);

  const isWishlisted = (productId) => wishlistIds.includes(Number(productId));

  const toggleWishlist = (productId) => {
    const id = Number(productId);
    setWishlistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
    if (localStorage.getItem('nuvaya_customer_token')) {
      axiosClient.post(`/customer/wishlist/toggle/${id}`).then(({ data }) => {
        if (Array.isArray(data?.wishlistIds)) {
          setWishlistIds(data.wishlistIds.map(Number));
        }
      }).catch(() => {});
    }
  };

  const removeFromWishlist = (productId) => {
    const id = Number(productId);
    if (isWishlisted(id)) {
      toggleWishlist(id);
    } else {
      setWishlistIds((prev) => prev.filter((item) => item !== id));
    }
  };

  const clearWishlist = () => setWishlistIds([]);

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        wishlistCount: wishlistIds.length,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
        clearWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    return {
      wishlistIds: [],
      wishlistCount: 0,
      isWishlisted: () => false,
      toggleWishlist: () => {},
      removeFromWishlist: () => {},
      clearWishlist: () => {},
    };
  }
  return ctx;
}
