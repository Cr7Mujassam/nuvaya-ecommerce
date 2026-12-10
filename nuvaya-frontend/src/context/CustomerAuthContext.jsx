import React, { createContext, useContext, useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';

const CustomerAuthContext = createContext(null);
const TOKEN_KEY = 'nuvaya_customer_token';
const USER_KEY = 'nuvaya_customer_profile';

export function CustomerAuthProvider({ children }) {
  const [customer, setCustomer] = useState(() => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [googleClientId, setGoogleClientId] = useState(import.meta.env.VITE_GOOGLE_CLIENT_ID || '');
  const [authLoading, setAuthLoading] = useState(false);

  const persistCustomer = (profile, token) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (profile) {
      localStorage.setItem(USER_KEY, JSON.stringify(profile));
      setCustomer(profile);
    }
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setCustomer(null);
  };

  const refreshProfile = async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    try {
      const { data } = await axiosClient.get('/customer/me');
      persistCustomer(data, null);
      return data;
    } catch (err) {
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        logout();
      }
      return null;
    }
  };

  useEffect(() => {
    if (!googleClientId) {
      axiosClient.get('/customer/auth/config').then(({ data }) => {
        if (data?.googleClientId) setGoogleClientId(data.googleClientId);
      }).catch(() => {});
    }
    refreshProfile();
  }, []);

  const authenticateWithGoogleCredential = async (credential) => {
    setAuthLoading(true);
    try {
      let localWishlist = [];
      try {
        const raw = localStorage.getItem('nuvaya_wishlist_ids');
        localWishlist = raw ? JSON.parse(raw) : [];
      } catch {}
      const { data } = await axiosClient.post('/customer/auth/google', {
        credential,
        wishlistIds: localWishlist,
      });
      persistCustomer(data.customer, data.token);
      if (Array.isArray(data.customer?.wishlistProductIds)) {
        localStorage.setItem('nuvaya_wishlist_ids', JSON.stringify(data.customer.wishlistProductIds));
        window.dispatchEvent(new CustomEvent('nuvaya:wishlist-updated', { detail: data.customer.wishlistProductIds }));
      }
      return data.customer;
    } finally {
      setAuthLoading(false);
    }
  };


  const loginWithPassword = async (email, password) => {
    setAuthLoading(true);
    try {
      let localWishlist = [];
      try {
        const raw = localStorage.getItem('nuvaya_wishlist_ids');
        localWishlist = raw ? JSON.parse(raw) : [];
      } catch {}
      const { data } = await axiosClient.post('/customer/auth/login', {
        email,
        password,
        wishlistIds: localWishlist,
      });
      persistCustomer(data.customer, data.token);
      if (Array.isArray(data.customer?.wishlistProductIds)) {
        localStorage.setItem('nuvaya_wishlist_ids', JSON.stringify(data.customer.wishlistProductIds));
        window.dispatchEvent(new CustomEvent('nuvaya:wishlist-updated', { detail: data.customer.wishlistProductIds }));
      }
      return data.customer;
    } finally {
      setAuthLoading(false);
    }
  };

  const savePassword = async (newPassword, fullName) => {
    const { data } = await axiosClient.post('/customer/auth/set-password', {
      newPassword,
      fullName,
    });
    persistCustomer(data, null);
    return data;
  };

  const resetPasswordWithGoogle = async (credential, newPassword) => {
    setAuthLoading(true);
    try {
      const { data } = await axiosClient.post('/customer/auth/reset-password-google', {
        credential,
        newPassword,
      });
      persistCustomer(data.customer, data.token);
      return data.customer;
    } finally {
      setAuthLoading(false);
    }
  };

  const updateProfile = async (payload) => {
    const { data } = await axiosClient.put('/customer/me', payload);
    persistCustomer(data, null);
    return data;
  };

  const addAddress = async (payload) => {
    const { data } = await axiosClient.post('/customer/addresses', payload);
    persistCustomer(data, null);
    return data;
  };

  const updateAddress = async (addressId, payload) => {
    const { data } = await axiosClient.put(`/customer/addresses/${addressId}`, payload);
    persistCustomer(data, null);
    return data;
  };

  const deleteAddress = async (addressId) => {
    const { data } = await axiosClient.delete(`/customer/addresses/${addressId}`);
    persistCustomer(data, null);
    return data;
  };

  const defaultAddress = customer?.addresses?.find((a) => a.defaultAddress) || customer?.addresses?.[0] || null;

  return (
    <CustomerAuthContext.Provider
      value={{
        customer,
        isSignedIn: Boolean(customer && localStorage.getItem(TOKEN_KEY)),
        googleClientId,
        authLoading,
        authenticateWithGoogleCredential,
        loginWithPassword,
        savePassword,
        resetPasswordWithGoogle,
        refreshProfile,
        updateProfile,
        addAddress,
        updateAddress,
        deleteAddress,
        defaultAddress,
        logout,
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) {
    return {
      customer: null,
      isSignedIn: false,
      googleClientId: '',
      authLoading: false,
      authenticateWithGoogleCredential: async () => null,
      refreshProfile: async () => null,
      updateProfile: async () => null,
      addAddress: async () => null,
      updateAddress: async () => null,
      deleteAddress: async () => null,
      defaultAddress: null,
      logout: () => {},
    };
  }
  return ctx;
}
