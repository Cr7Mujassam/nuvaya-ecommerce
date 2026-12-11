import React, { createContext, useContext, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from './CartContext';

const ComboBoxContext = createContext(null);

export function ComboBoxProvider({ children }) {
  const { addItem, setDrawerOpen } = useCart();
  const navigate = useNavigate();

  const [targetSize, setTargetSize] = useState(3); // 3 or 5
  const [slots, setSlots] = useState([]); // [{ slotId, product, colorName, hexCode, imageUrl, unitPrice }]
  const [trayExpanded, setTrayExpanded] = useState(false);
  const [celebrationBox, setCelebrationBox] = useState(null);
  // celebrationBox: { title, packSize, swatches: [{ name, hex, imageUrl, productName }], finalPrice, originalPrice, savings, giftNote, onCommit }

  const discountRate = targetSize === 5 ? 0.15 : 0.10;

  const addPieceToBox = (product, colorName) => {
    const chosenColor = colorName || product.colors?.[0]?.name || 'Signature Shade';
    const colorObj = product.colors?.find((c) => c.name?.toLowerCase() === chosenColor.toLowerCase());
    const imgObj =
      product.images?.find((im) => im.colorName?.toLowerCase() === chosenColor.toLowerCase()) ||
      product.images?.find((im) => im.primaryImage) ||
      product.images?.[0];
    const unitPrice = Number(product.discountPrice || product.basePrice || 0);

    const newSlot = {
      slotId: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      product,
      colorName: chosenColor,
      hexCode: colorObj?.hexCode || '#7A4958',
      imageUrl: imgObj?.imageUrl || '',
      unitPrice,
    };

    setSlots((prev) => {
      const base = prev.length >= targetSize ? [] : prev;
      const next = [...base, newSlot];
      setTrayExpanded(true);

      if (next.length === targetSize) {
        const rawSum = next.reduce((s, x) => s + x.unitPrice, 0);
        const discounted = Math.round(rawSum * (1 - discountRate));
        const saved = Math.max(0, rawSum - discounted);

        setCelebrationBox({
          title: `Custom Pack of ${targetSize} NuVaya Box`,
          packSize: targetSize,
          swatches: next.map((x) => ({
            name: x.colorName,
            hex: x.hexCode,
            imageUrl: x.imageUrl,
            productName: x.product.name,
          })),
          originalPrice: rawSum,
          finalPrice: discounted,
          savings: saved,
          giftNote: '',
          commitItems: next,
          discountRate,
        });
      }
      return next;
    });
  };

  const removeSlot = (slotId) => {
    setSlots((prev) => prev.filter((s) => s.slotId !== slotId));
  };

  const clearBox = () => {
    setSlots([]);
    setTrayExpanded(false);
  };

  const openCustomCelebration = (payload) => {
    setCelebrationBox({
      giftNote: '',
      ...payload,
    });
  };

  const commitBoxToCartAndCheckout = async (goCheckout = true) => {
    if (!celebrationBox) return;
    if (celebrationBox.giftNote?.trim()) {
      localStorage.setItem('nuvaya_pending_gift_note', celebrationBox.giftNote.trim());
    }

    if (typeof celebrationBox.onDirectCommit === 'function') {
      await celebrationBox.onDirectCommit();
    } else if (Array.isArray(celebrationBox.commitItems)) {
      // Group identical product + color into clean cart lines
      const grouped = new Map();
      for (const item of celebrationBox.commitItems) {
        const key = `${item.product.id}__${item.colorName}`;
        if (!grouped.has(key)) {
          grouped.set(key, { product: item.product, colorName: item.colorName, count: 0 });
        }
        grouped.get(key).count += 1;
      }
      for (const entry of grouped.values()) {
        await addItem({
          productId: entry.product.id,
          packId: null,
          selectedColor: `${entry.colorName} (Custom Box of ${celebrationBox.packSize})`,
          mixedColors: [],
          selectedSize: entry.product.availableSizes?.[0] || null,
          quantity: entry.count,
        });
      }
      setSlots([]);
      setTrayExpanded(false);
    }

    setCelebrationBox(null);
    if (goCheckout) {
      setDrawerOpen(false);
      navigate('/checkout');
    } else {
      setDrawerOpen(true);
    }
  };

  const stats = useMemo(() => {
    const rawSum = slots.reduce((s, x) => s + x.unitPrice, 0);
    const discounted = Math.round(rawSum * (1 - discountRate));
    return {
      rawSum,
      discounted,
      savings: Math.max(0, rawSum - discounted),
      remaining: Math.max(0, targetSize - slots.length),
    };
  }, [slots, targetSize, discountRate]);

  return (
    <ComboBoxContext.Provider
      value={{
        targetSize,
        setTargetSize,
        slots,
        addPieceToBox,
        removeSlot,
        clearBox,
        trayExpanded,
        setTrayExpanded,
        celebrationBox,
        setCelebrationBox,
        openCustomCelebration,
        commitBoxToCartAndCheckout,
        stats,
      }}
    >
      {children}
    </ComboBoxContext.Provider>
  );
}

export const useComboBox = () => useContext(ComboBoxContext);
