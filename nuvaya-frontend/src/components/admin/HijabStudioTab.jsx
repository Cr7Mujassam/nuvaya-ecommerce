import React, { useState, useRef, useEffect } from 'react';
import { Upload, Download, KeyRound, Sparkles, SplitSquareHorizontal, Image as ImageIcon, Share2, X, Check } from 'lucide-react';
import { resolveAssetUrl } from '../../api/axiosClient';

const HIJAB_COLORS = [
  { name: 'Kajli Green', hex: '#233D38' },
  { name: 'Sage Green', hex: '#8FA395' },
  { name: 'Emerald Green', hex: '#0F5C44' },
  { name: 'Olive Moss', hex: '#556141' },
  { name: 'Mint Pistachio', hex: '#B7C9B8' },
  { name: 'Mauve Taupe', hex: '#A88C86' },
  { name: 'Dusty Rose', hex: '#C88A8E' },
  { name: 'Blush Pink', hex: '#E5B8BC' },
  { name: 'Royal Maroon', hex: '#5E1924' },
  { name: 'Rust Terracotta', hex: '#9E4732' },
  { name: 'Midnight Navy', hex: '#1B2845' },
  { name: 'Steel Blue', hex: '#5C768D' },
  { name: 'Powder Blue', hex: '#A9C1D6' },
  { name: 'Teal Peacock', hex: '#165B68' },
  { name: 'Plum Aubergine', hex: '#4A2545' },
  { name: 'Champagne Gold', hex: '#D6C19C' },
  { name: 'Warm Mocha', hex: '#6B4E3D' },
  { name: 'Pearl Ivory', hex: '#EFECE4' },
  { name: 'Charcoal Grey', hex: '#3D4249' },
  { name: 'Jet Black', hex: '#17181A' },
];

const TOP_30_FABRICS = [
  { id: 'original', name: 'Original Fabric', category: 'All', desc: 'Keep original weave & texture', prompt: 'keep the exact original fabric weave and texture' },
  { id: 'shimmer-jersey', name: 'Shimmer Jersey', category: 'Jersey', desc: 'Soft stretch with luminous metallic sheen', prompt: 'luminous shimmer jersey fabric with a soft knit stretch, fine metallic micro-shimmer highlights along the folds, and fluid drape' },
  { id: 'premium-modal-jersey', name: 'Modal Jersey', category: 'Jersey', desc: 'Ultra-soft matte breathable knit', prompt: 'ultra-soft breathable modal jersey knit fabric with a smooth matte finish and heavy fluid drape' },
  { id: 'ribbed-jersey', name: 'Ribbed Jersey', category: 'Jersey', desc: 'Fine vertical ribbed stretch knit', prompt: 'fine vertical ribbed jersey knit fabric with subtle tactile rib lines and soft cozy drape' },
  { id: 'bamboo-jersey', name: 'Bamboo Jersey', category: 'Jersey', desc: 'Silky-soft eco knit with gentle luster', prompt: 'silky-soft bamboo jersey fabric with a subtle natural sheen and buttery smooth folds' },
  { id: 'medina-silk', name: 'Medina Silk', category: 'Silk & Satin', desc: 'Opaque matte-satin luxury crepe', prompt: 'authentic Medina silk fabric with a rich opaque matte-satin finish, buttery drape, and soft diffused sheen' },
  { id: 'mulberry-silk', name: 'Pure Mulberry Silk', category: 'Silk & Satin', desc: 'Lustrous smooth natural silk', prompt: 'pure Mulberry silk fabric with natural liquid-silk sheen, crisp light reflections on folds, and smooth weave' },
  { id: 'charmeuse-satin', name: 'Charmeuse Satin', category: 'Silk & Satin', desc: 'Glossy liquid-drape satin weave', prompt: 'luxurious charmeuse satin silk fabric with glossy liquid-like highlights and soft matte underside' },
  { id: 'habotai-silk', name: 'Habotai Silk', category: 'Silk & Satin', desc: 'Lightweight crisp plain-weave silk', prompt: 'lightweight Habotai silk fabric with a gentle luminous glow and airy, refined folds' },
  { id: 'raw-dupioni-silk', name: 'Dupioni Raw Silk', category: 'Silk & Satin', desc: 'Textured slubbed silk with subtle sheen', prompt: 'textured Dupioni raw silk fabric featuring fine organic slub threads and a rich architectural sheen' },
  { id: 'chiffon-classic', name: 'Premium Chiffon', category: 'Chiffon & Georgette', desc: 'Airy lightweight crepe chiffon', prompt: 'fine lightweight premium chiffon fabric with a delicate matte crepe grain and airy layered drape' },
  { id: 'bubble-chiffon', name: 'Bubble Chiffon', category: 'Chiffon & Georgette', desc: 'Pebbled textured non-slip chiffon', prompt: 'textured bubble chiffon fabric with a distinctive fine pebbled surface and soft matte finish' },
  { id: 'silk-chiffon', name: 'Silk Chiffon', category: 'Chiffon & Georgette', desc: 'Sheer-edged soft lustrous chiffon', prompt: 'delicate silk chiffon fabric with a whisper-soft sheen and graceful flowing layers' },
  { id: 'pearl-chiffon', name: 'Pearl Chiffon', category: 'Chiffon & Georgette', desc: 'Subtle pearlescent shimmer chiffon', prompt: 'pearl chiffon fabric with an elegant pearlescent micro-luster and smooth crepe texture' },
  { id: 'georgette-crepe', name: 'Crepe Georgette', category: 'Chiffon & Georgette', desc: 'Springy grainy-matte georgette', prompt: 'classic crepe georgette fabric with a springy twisted-yarn matte texture and structured fluid folds' },
  { id: 'heavy-georgette', name: 'Heavy Georgette', category: 'Chiffon & Georgette', desc: 'Opaque rich-drape georgette', prompt: 'opaque heavy georgette fabric with deep velvety shadow folds and fine matte crepe grain' },
  { id: 'crinkle-cotton', name: 'Crinkle Cotton', category: 'Cotton & Linen', desc: 'Breezy crinkled natural cotton', prompt: 'breathable crinkle cotton fabric with natural organic crinkle pleats and soft matte cotton fibers' },
  { id: 'turkish-cotton', name: 'Turkish Cotton', category: 'Cotton & Linen', desc: 'Crisp structured breathable cotton', prompt: 'premium Turkish cotton hijab fabric with a neat fine-spun matte weave and clean structured folds' },
  { id: 'voile-cotton', name: 'Swiss Cotton Voile', category: 'Cotton & Linen', desc: 'Featherlight soft combed cotton', prompt: 'featherlight combed cotton voile fabric with a soft airy matte finish and delicate weave' },
  { id: 'pure-linen', name: 'Belgian Linen', category: 'Cotton & Linen', desc: 'Organic slubbed flax linen weave', prompt: 'natural Belgian linen fabric with authentic visible flax slub weave and earthy matte texture' },
  { id: 'cotton-viscose', name: 'Cotton Viscose', category: 'Cotton & Linen', desc: 'Soft breathable everyday drape', prompt: 'soft cotton-viscose blend fabric with a smooth breathable matte texture and relaxed drape' },
  { id: 'plisse-pleated', name: 'Plissé Pleated', category: 'Textured & Festive', desc: 'Accordion micro-pleated satin-crepe', prompt: 'plissé accordion micro-pleated hijab fabric with crisp parallel vertical pleats and soft satin sheen' },
  { id: 'crush-shimmer', name: 'Crush Shimmer', category: 'Textured & Festive', desc: 'Crushed metallic-thread festive weave', prompt: 'festive crush shimmer fabric with textured crinkled folds and subtle woven metallic thread sparkle' },
  { id: 'organza-silk', name: 'Silk Organza', category: 'Textured & Festive', desc: 'Crisp structured translucent-sheen organza', prompt: 'crisp silk organza fabric with sculptural volume, luminous sheen, and fine sheer-edge structure' },
  { id: 'tissue-silk', name: 'Tissue Silk', category: 'Textured & Festive', desc: 'Gossamer metallic-luster festive silk', prompt: 'gossamer tissue silk fabric woven with fine metallic luster and crisp festive folds' },
  { id: 'jacquard-brocade', name: 'Self-Jacquard', category: 'Textured & Festive', desc: 'Tonal woven floral/geometric pattern', prompt: 'tonal self-jacquard woven hijab fabric featuring subtle raised same-color botanical jacquard patterns' },
  { id: 'chanderi-silk', name: 'Chanderi Silk-Cotton', category: 'Textured & Festive', desc: 'Traditional fine glossy silk-cotton', prompt: 'handloom Chanderi silk-cotton fabric with a delicate translucent luster and refined crisp drape' },
  { id: 'pashmina-cashmere', name: 'Fine Pashmina', category: 'Winter & Luxe', desc: 'Brushed cashmere-soft warm weave', prompt: 'luxurious fine Pashmina cashmere-wool blend fabric with a soft brushed matte nap and cozy drape' },
  { id: 'modal-pashmina', name: 'Modal Pashmina', category: 'Winter & Luxe', desc: 'Lightweight silky-warm twill weave', prompt: 'smooth twill-weave modal pashmina fabric with a gentle satin-matte sheen and supple warmth' },
  { id: 'silk-velvet', name: 'Micro Silk Velvet', category: 'Winter & Luxe', desc: 'Plush light-absorbing luxury velvet', prompt: 'plush micro silk velvet fabric with rich light-catching pile highlights and deep sumptuous shadows' },
];

const FABRIC_CATEGORIES = ['All', 'Jersey', 'Silk & Satin', 'Chiffon & Georgette', 'Cotton & Linen', 'Textured & Festive', 'Winter & Luxe'];

function normalizeHex(val) {
  let clean = (val || '').trim();
  if (!clean.startsWith('#')) clean = '#' + clean;
  if (/^#[0-9A-Fa-f]{6}$/.test(clean)) return clean.toUpperCase();
  return null;
}

function normalizeImageToJpeg(imgElement, maxDim = 1280) {
  const w = imgElement.naturalWidth || imgElement.width;
  const h = imgElement.naturalHeight || imgElement.height;
  let targetW = w;
  let targetH = h;
  if (w > maxDim || h > maxDim) {
    if (w >= h) {
      targetW = maxDim;
      targetH = Math.round((h * maxDim) / w);
    } else {
      targetH = maxDim;
      targetW = Math.round((w * maxDim) / h);
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(imgElement, 0, 0, targetW, targetH);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const base64 = dataUrl.split(',')[1];
  return { dataUrl, base64, width: targetW, height: targetH };
}

function dataUrlToBlob(dataUrl) {
  const [header, b64] = dataUrl.split(',');
  const mimeMatch = header.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

function triggerCleanDownload(dataUrl, filename) {
  try {
    const blob = dataUrlToBlob(dataUrl);
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);
  } catch {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}

export default function HijabStudioTab({ products = [] }) {
  const [originalBase64, setOriginalBase64] = useState(null);
  const [originalDataUrl, setOriginalDataUrl] = useState(null);
  const [currentResultDataUrl, setCurrentResultDataUrl] = useState(null);
  const [photoStatus, setPhotoStatus] = useState('Ready · Upload any hijab photo or pick from catalog');
  const [activeComboBadge, setActiveComboBadge] = useState('Original Photo');

  const [selectedColor, setSelectedColor] = useState(HIJAB_COLORS[0]);
  const [customHex, setCustomHex] = useState('#233D38');
  const [selectedFabric, setSelectedFabric] = useState(TOP_30_FABRICS[0]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [viewMode, setViewMode] = useState('recolored'); // 'recolored' | 'split' | 'original'
  const [splitPercent, setSplitPercent] = useState(50);
  const [isProcessing, setIsProcessing] = useState(false);
  const [loadingTitle, setLoadingTitle] = useState('Applying Hijab Color & Fabric...');
  const [banner, setBanner] = useState(null); // { msg, type }

  const [history, setHistory] = useState([]);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(() => {
    try { return localStorage.getItem('GEMINI_API_KEY') || ''; } catch { return ''; }
  });

  const cacheRef = useRef(new Map());
  const fileInputRef = useRef(null);
  const stageRef = useRef(null);
  const draggingSplitRef = useRef(false);

  const getGeminiApiKey = () => {
    try {
      return (window.__GEMINI_API_KEY__ || localStorage.getItem('GEMINI_API_KEY') || '').trim();
    } catch {
      return '';
    }
  };

  const loadPhotoFromUrl = (rawUrl, labelName = 'Model Photo') => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const norm = normalizeImageToJpeg(img, 1280);
        setOriginalBase64(norm.base64);
        setOriginalDataUrl(norm.dataUrl);
        setCurrentResultDataUrl(norm.dataUrl);
        cacheRef.current.clear();
        setHistory([]);
        setPhotoStatus(`${labelName} (${norm.width}×${norm.height})`);
        setActiveComboBadge('Original Photo');
        setViewMode('recolored');
        setBanner(null);
      } catch {
        setBanner({ msg: 'Could not read image pixels (CORS). Please upload the photo from your device.', type: 'error' });
      }
    };
    img.onerror = () => {
      setBanner({ msg: 'Could not load that image. Please choose a valid JPG, PNG, or WEBP photo.', type: 'error' });
    };
    img.src = rawUrl;
  };

  const handleFileUpload = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/') && !/\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(file.name)) {
      setBanner({ msg: 'Please select a valid image file (JPG, PNG, or WEBP).', type: 'error' });
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => loadPhotoFromUrl(ev.target.result, file.name || 'Model Photo');
    reader.onerror = () => setBanner({ msg: 'Error reading photo from device.', type: 'error' });
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    const onPaste = (e) => {
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) handleFileUpload(file);
          break;
        }
      }
    };
    const onPointerMove = (e) => {
      if (!draggingSplitRef.current || !stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPercent(Math.max(5, Math.min(95, pct)));
    };
    const onPointerUp = () => { draggingSplitRef.current = false; };

    window.addEventListener('paste', onPaste);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const callGeminiImageEdit = async (base64Image, promptText) => {
    const apiKey = getGeminiApiKey();
    if (!apiKey) throw new Error('Missing Gemini API key');

    const models = [
      'gemini-2.5-flash-image',
      'gemini-3.1-flash-image-preview',
      'gemini-2.0-flash-exp',
    ];

    let lastErr = null;
    for (const modelName of models) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
                    { text: promptText },
                  ],
                },
              ],
              generationConfig: {
                responseModalities: ['IMAGE', 'TEXT'],
              },
            }),
          }
        );
        if (!res.ok) {
          lastErr = new Error(`Model ${modelName} returned HTTP ${res.status}`);
          continue;
        }
        const json = await res.json();
        const parts = json?.candidates?.[0]?.content?.parts || [];
        for (const part of parts) {
          if (part.inlineData && part.inlineData.data) {
            const mime = part.inlineData.mimeType || 'image/png';
            return `data:${mime};base64,${part.inlineData.data}`;
          }
        }
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error('No image generated.');
  };

  const generateHijabEdit = async (overrideColor = null, overrideFabric = null) => {
    const color = overrideColor || selectedColor;
    const fabric = overrideFabric || selectedFabric;

    if (!originalBase64) {
      setBanner({ msg: 'Please upload a photo first using "Upload / Change Photo" or pick a product image.', type: 'error' });
      return;
    }
    if (isProcessing) return;

    const cacheKey = `${color.hex.toUpperCase()}__${fabric.id}`;
    const comboLabel = fabric.id === 'original' ? color.name : `${color.name} · ${fabric.name}`;

    if (cacheRef.current.has(cacheKey)) {
      setCurrentResultDataUrl(cacheRef.current.get(cacheKey));
      setActiveComboBadge(comboLabel);
      if (viewMode === 'original') setViewMode('recolored');
      setBanner(null);
      return;
    }

    if (!getGeminiApiKey()) {
      setApiKeyModalOpen(true);
      setBanner({ msg: 'Please enter your Gemini API key (🔑 API Key) to run AI Hijab editing.', type: 'info' });
      return;
    }

    setIsProcessing(true);
    setLoadingTitle(`Applying ${comboLabel}...`);
    setBanner(null);

    const prompt = [
      `Edit ONLY the hijab headscarf worn by the woman in this photo.`,
      `Change the hijab color strictly to ${color.name} (exact hex color ${color.hex}) and render the hijab cloth as ${fabric.prompt}.`,
      `CRITICAL PRESERVATION RULES:`,
      `1. Keep the woman's face, skin tone, eyes, eyebrows, nose, lips, expression, hands, fingers, and ring 100% identical and untouched—zero color tint or bleed on skin or lips.`,
      `2. Keep her dress/outfit, sleeves, cuffs, background wall, plants, lighting, shadows, and exact hijab folds and drape geometry 100% unchanged.`,
      `3. Only recolor and re-texture the hijab fabric itself with realistic natural shadows, highlights, and folds.`,
    ].join(' ');

    try {
      const outputDataUrl = await callGeminiImageEdit(originalBase64, prompt);
      cacheRef.current.set(cacheKey, outputDataUrl);
      setCurrentResultDataUrl(outputDataUrl);
      setActiveComboBadge(comboLabel);
      setHistory((prev) => [{ key: cacheKey, label: comboLabel, dataUrl: outputDataUrl, color, fabric }, ...prev]);
      if (viewMode === 'original') setViewMode('recolored');
    } catch (err) {
      console.error(err);
      setBanner({ msg: 'Could not process image. Please verify your Gemini API key and internet connection, then try again.', type: 'error' });
    } finally {
      setIsProcessing(false);
    }
  };

  const getExportFilename = () => {
    const cSlug = selectedColor.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return `nuvaya-hijab-${cSlug}-${selectedFabric.id}.png`;
  };

  const handleOpenDownload = () => {
    const activeUrl = currentResultDataUrl || originalDataUrl;
    if (!activeUrl) {
      setBanner({ msg: 'Please upload a photo first before downloading.', type: 'error' });
      return;
    }
    triggerCleanDownload(activeUrl, getExportFilename());
    setSaveModalOpen(true);
  };

  const handleMobileShare = async () => {
    const activeUrl = currentResultDataUrl || originalDataUrl;
    if (!activeUrl) return;
    const filename = getExportFilename();
    try {
      const blob = dataUrlToBlob(activeUrl);
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'NuVaya Hijab Color & Fabric Studio' });
        return;
      }
    } catch {}
    triggerCleanDownload(activeUrl, filename);
  };

  const filteredFabrics = TOP_30_FABRICS.filter((f) => {
    const catMatch = activeCategory === 'All' || f.category === activeCategory;
    const q = searchQuery.toLowerCase().trim();
    const textMatch = !q || f.name.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q);
    return catMatch && textMatch;
  });

  const catalogImages = (products || []).flatMap((p) =>
    (p.images || []).slice(0, 2).map((im) => ({
      id: `${p.id}-${im.id || im.imageUrl}`,
      label: `${p.name}${im.colorName ? ` (${im.colorName})` : ''}`,
      url: resolveAssetUrl(im.imageUrl),
    }))
  );

  const displayedImgSrc = viewMode === 'original' ? originalDataUrl : (currentResultDataUrl || originalDataUrl);

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFileUpload(f);
          e.target.value = '';
        }}
      />

      {/* Studio Header Card */}
      <div className="card" style={{ padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--brand-plum)', color: 'var(--brand-gold)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
            <Sparkles size={20} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.25rem', margin: 0, color: 'var(--brand-plum)' }}>Hijab Color &amp; Fabric Studio</h2>
            <p style={{ fontSize: '0.8rem', color: '#1E6F50', fontWeight: 600, margin: '2px 0 0' }}>
              AI Hijab-Only Recolor · Face, Skin &amp; Dress 100% Locked
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => { setApiKeyInput(getGeminiApiKey()); setApiKeyModalOpen(true); }}
            className="btn-outline"
            style={{ padding: '8px 12px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <KeyRound size={14} /> {getGeminiApiKey() ? 'API Key Set' : 'Set API Key'}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-outline"
            style={{ padding: '8px 14px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Upload size={14} /> {originalDataUrl ? 'Change Photo' : 'Upload Photo'}
          </button>

          <button
            type="button"
            onClick={handleOpenDownload}
            className="btn-primary"
            style={{ padding: '8px 16px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Download size={14} /> Download PNG
          </button>
        </div>
      </div>

      {banner && (
        <div style={{
          padding: '10px 14px',
          borderRadius: 10,
          fontSize: '0.82rem',
          fontWeight: 600,
          background: banner.type === 'error' ? '#FDECEA' : banner.type === 'success' ? '#E6F4EA' : '#FDF3E1',
          color: banner.type === 'error' ? '#9E2A2B' : banner.type === 'success' ? '#1E6F50' : '#7A561E',
          border: `1px solid ${banner.type === 'error' ? '#F5C2C7' : banner.type === 'success' ? '#BADBCC' : '#F0D9A8'}`,
        }}>
          {banner.msg}
        </div>
      )}

      {/* Main Two-Column Studio Workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: 18, alignItems: 'start' }}>
        {/* Left: Preview Stage & View Mode Switcher */}
        <div
          className="card"
          style={{ padding: 14 }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer?.files?.[0];
            if (f) handleFileUpload(f);
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1E6F50', background: '#E6F4EA', padding: '4px 10px', borderRadius: 20 }}>
              ● Face, Skin &amp; Outfit Protected
            </span>
            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--brand-plum)' }}>{activeComboBadge}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, background: 'var(--bg-cream)', padding: 4, borderRadius: 10, marginBottom: 10 }}>
            {[
              { id: 'recolored', label: 'Recolored' },
              { id: 'split', label: 'Split Compare' },
              { id: 'original', label: 'Original' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                style={{
                  padding: '7px 8px',
                  borderRadius: 8,
                  border: 'none',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: viewMode === m.id ? '#fff' : 'transparent',
                  color: viewMode === m.id ? 'var(--brand-plum)' : 'var(--text-muted)',
                  boxShadow: viewMode === m.id ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div
            ref={stageRef}
            onPointerDown={(e) => {
              if (viewMode !== 'split' || !stageRef.current) return;
              draggingSplitRef.current = true;
              const rect = stageRef.current.getBoundingClientRect();
              setSplitPercent(Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100)));
            }}
            style={{
              position: 'relative',
              width: '100%',
              aspectRatio: '4 / 5',
              maxHeight: 520,
              background: 'var(--bg-cream)',
              borderRadius: 12,
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              userSelect: 'none',
              cursor: viewMode === 'split' ? 'ew-resize' : 'default',
            }}
          >
            {!originalDataUrl ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                style={{
                  cursor: 'pointer',
                  textAlign: 'center',
                  padding: 24,
                  width: '100%',
                  height: '100%',
                  border: '2px dashed var(--border-sand)',
                  borderRadius: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div style={{ width: 52, height: 52, borderRadius: 14, background: 'var(--brand-plum)', color: 'var(--brand-gold)', display: 'grid', placeItems: 'center', marginBottom: 12 }}>
                  <ImageIcon size={24} />
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--brand-plum)' }}>Click to Upload Model Photo</div>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4, maxWidth: 260 }}>
                  Select a hijab photo from your device, drag &amp; drop, or paste (⌘V)
                </p>
              </div>
            ) : (
              <>
                <img src={displayedImgSrc} alt="Hijab Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />

                {viewMode === 'split' && originalDataUrl && (
                  <>
                    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}>
                      <img src={originalDataUrl} alt="Original" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                    <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${splitPercent}%`, width: 2, background: '#fff', boxShadow: '0 0 8px rgba(0,0,0,0.6)', pointerEvents: 'none' }}>
                      <div style={{ position: 'absolute', top: '50%', transform: 'translate(-50%, -50%)', width: 32, height: 32, borderRadius: '50%', background: '#fff', color: 'var(--brand-plum)', display: 'grid', placeItems: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.25)' }}>
                        <SplitSquareHorizontal size={15} />
                      </div>
                    </div>
                    <span style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(35,16,25,0.75)', color: '#fff', fontSize: '0.68rem', fontWeight: 700, padding: '3px 9px', borderRadius: 20 }}>Original</span>
                    <span style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(35,16,25,0.75)', color: '#fff', fontSize: '0.68rem', fontWeight: 700, padding: '3px 9px', borderRadius: 20 }}>New Hijab</span>
                  </>
                )}
              </>
            )}

            {isProcessing && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(35, 16, 25, 0.72)', backdropFilter: 'blur(3px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#FAF6EE', padding: 20, textAlign: 'center', zIndex: 10 }}>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--brand-gold)' }}>{loadingTitle}</div>
                <div style={{ fontSize: '0.78rem', marginTop: 6, opacity: 0.9 }}>Keeping face, skin, dress &amp; background untouched...</div>
              </div>
            )}
          </div>

          <div style={{ marginTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: 'var(--bg-cream)', padding: '8px 12px', borderRadius: 10 }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--brand-plum)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{photoStatus}</span>
            <button type="button" onClick={() => fileInputRef.current?.click()} className="btn-outline" style={{ padding: '5px 10px', fontSize: '0.74rem', whiteSpace: 'nowrap' }}>
              Browse Photo
            </button>
          </div>

          {catalogImages.length > 0 && (
            <div style={{ marginTop: 10 }}>
              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                Or Quick-Load from NuVaya Catalog:
              </label>
              <select
                defaultValue=""
                onChange={(e) => {
                  const chosen = catalogImages.find((c) => c.id === e.target.value);
                  if (chosen) loadPhotoFromUrl(chosen.url, chosen.label);
                }}
                style={{ width: '100%', padding: '7px 10px', borderRadius: 8, border: '1px solid var(--border-sand)', fontSize: '0.8rem', background: '#fff' }}
              >
                <option value="">-- Select a product photo from catalog --</option>
                {catalogImages.map((ci) => (
                  <option key={ci.id} value={ci.id}>{ci.label}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Right: Color Swatches + Top 30 Fabrics */}
        <div style={{ display: 'grid', gap: 16 }}>
          {/* Step 1: Color Selection */}
          <div className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8 }}>
              <div>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>1. Choose Hijab Color</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--brand-plum)', marginTop: 2 }}>
                  {selectedColor.name} ({selectedColor.hex})
                </div>
              </div>
              <button
                type="button"
                onClick={() => generateHijabEdit()}
                disabled={isProcessing}
                style={{ background: '#1E6F50', color: '#fff', border: 'none', borderRadius: 10, padding: '8px 14px', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
              >
                {isProcessing ? 'Applying...' : 'Apply to Hijab'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, minmax(0, 1fr))', gap: 8, marginBottom: 14 }}>
              {HIJAB_COLORS.map((c) => {
                const isSelected = selectedColor.hex.toUpperCase() === c.hex.toUpperCase();
                return (
                  <button
                    key={c.hex}
                    type="button"
                    title={`${c.name} (${c.hex})`}
                    onClick={() => {
                      setSelectedColor(c);
                      setCustomHex(c.hex.toUpperCase());
                      if (originalBase64) generateHijabEdit(c, selectedFabric);
                    }}
                    style={{
                      width: '100%',
                      aspectRatio: '1 / 1',
                      borderRadius: '50%',
                      backgroundColor: c.hex,
                      border: '1px solid rgba(0,0,0,0.18)',
                      cursor: 'pointer',
                      boxShadow: isSelected ? '0 0 0 2px #fff, 0 0 0 4px var(--brand-plum)' : 'none',
                      transform: isSelected ? 'scale(1.08)' : 'scale(1)',
                      transition: 'transform 0.15s ease',
                    }}
                  />
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 10, borderTop: '1px solid var(--border-sand)' }}>
              <input
                type="color"
                value={normalizeHex(customHex) || '#233D38'}
                onChange={(e) => {
                  const hex = e.target.value.toUpperCase();
                  setCustomHex(hex);
                  setSelectedColor({ name: 'Custom Shade', hex });
                }}
                style={{ width: 38, height: 38, borderRadius: 8, border: '1px solid var(--border-sand)', padding: 0, cursor: 'pointer', background: 'none' }}
              />
              <input
                type="text"
                value={customHex}
                maxLength={7}
                onChange={(e) => setCustomHex(e.target.value)}
                placeholder="#233D38"
                style={{ flex: 1, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-sand)', fontFamily: 'monospace', fontWeight: 700, fontSize: '0.84rem' }}
              />
              <button
                type="button"
                onClick={() => {
                  const valid = normalizeHex(customHex);
                  if (!valid) {
                    setBanner({ msg: 'Please enter a valid 6-digit hex color (e.g. #233D38).', type: 'error' });
                    return;
                  }
                  const customObj = { name: 'Custom Shade', hex: valid };
                  setCustomHex(valid);
                  setSelectedColor(customObj);
                  generateHijabEdit(customObj, selectedFabric);
                }}
                className="btn-primary"
                style={{ padding: '8px 14px', fontSize: '0.8rem' }}
              >
                Apply Custom
              </button>
            </div>
          </div>

          {/* Step 2: Top 30 Fabrics */}
          <div className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>2. Choose Hijab Fabric (Top 30)</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--brand-plum)', marginTop: 2 }}>{selectedFabric.name}</div>
              </div>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, background: 'var(--bg-cream)', padding: '4px 10px', borderRadius: 20, color: 'var(--brand-plum)' }}>30 Fabrics</span>
            </div>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search fabric (e.g., Shimmer Jersey, Medina Silk, Chiffon)..."
              style={{ width: '100%', padding: '8px 12px', borderRadius: 10, border: '1px solid var(--border-sand)', fontSize: '0.82rem', marginBottom: 8 }}
            />

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
              {FABRIC_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 20,
                    border: 'none',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: activeCategory === cat ? 'var(--brand-plum)' : 'var(--bg-cream)',
                    color: activeCategory === cat ? '#FAF6EE' : 'var(--text-muted)',
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8, maxHeight: 270, overflowY: 'auto', paddingRight: 2 }}>
              {filteredFabrics.map((fab) => {
                const selected = selectedFabric.id === fab.id;
                return (
                  <button
                    key={fab.id}
                    type="button"
                    onClick={() => {
                      setSelectedFabric(fab);
                      if (originalBase64) generateHijabEdit(selectedColor, fab);
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '9px 10px',
                      borderRadius: 10,
                      border: selected ? '1.5px solid var(--brand-gold)' : '1px solid var(--border-sand)',
                      background: selected ? 'var(--brand-plum)' : 'var(--bg-cream)',
                      color: selected ? '#FAF6EE' : 'var(--brand-plum)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4, fontWeight: 700, fontSize: '0.78rem' }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fab.name}</span>
                      {selected && <Check size={13} color="var(--brand-gold)" />}
                    </div>
                    <div style={{ fontSize: '0.69rem', marginTop: 3, opacity: 0.82, lineHeight: 1.3 }}>{fab.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Session History Strip */}
      {history.length > 0 && (
        <div className="card" style={{ padding: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>Generated Variations</span>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--brand-plum)' }}>{history.length} saved</span>
          </div>
          <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}>
            {history.map((item, idx) => (
              <button
                key={`${item.key}-${idx}`}
                type="button"
                onClick={() => {
                  setCurrentResultDataUrl(item.dataUrl);
                  setSelectedColor(item.color);
                  setSelectedFabric(item.fabric);
                  setActiveComboBadge(item.label);
                  setViewMode('recolored');
                }}
                style={{ flexShrink: 0, width: 84, background: 'none', border: 'none', padding: 0, textAlign: 'left', cursor: 'pointer' }}
              >
                <img src={item.dataUrl} alt={item.label} style={{ width: 84, height: 104, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border-sand)' }} />
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--brand-plum)', marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.label}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Save / Share Modal */}
      {saveModalOpen && (
        <div onClick={() => setSaveModalOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 70, background: 'rgba(20,10,15,0.68)', display: 'grid', placeItems: 'center', padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', width: '100%', maxWidth: 420, borderRadius: 16, overflow: 'hidden', border: '1px solid var(--border-sand)' }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-sand)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--brand-plum)' }}>Save Hijab Image</div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Share to phone gallery or download PNG</div>
              </div>
              <button type="button" onClick={() => setSaveModalOpen(false)} style={{ background: 'var(--bg-cream)', border: 'none', borderRadius: '50%', width: 30, height: 30, cursor: 'pointer', display: 'grid', placeItems: 'center' }}>
                <X size={15} />
              </button>
            </div>
            <div style={{ padding: 16 }}>
              <div style={{ background: 'var(--bg-cream)', borderRadius: 12, padding: 8, marginBottom: 12, textAlign: 'center' }}>
                <img src={currentResultDataUrl || originalDataUrl} alt="Export Preview" style={{ maxHeight: 270, maxWidth: '100%', borderRadius: 8 }} />
              </div>
              <div style={{ display: 'grid', gap: 8 }}>
                <button type="button" onClick={handleMobileShare} style={{ background: '#1E6F50', color: '#fff', border: 'none', borderRadius: 10, padding: '11px 14px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <Share2 size={15} /> Share / Save to Phone Gallery
                </button>
                <button type="button" onClick={() => triggerCleanDownload(currentResultDataUrl || originalDataUrl, getExportFilename())} className="btn-primary" style={{ padding: '11px 14px', fontSize: '0.82rem' }}>
                  Download PNG File
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Gemini API Key Modal */}
      {apiKeyModalOpen && (
        <div onClick={() => setApiKeyModalOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 70, background: 'rgba(20,10,15,0.68)', display: 'grid', placeItems: 'center', padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', width: '100%', maxWidth: 420, borderRadius: 16, padding: 18, border: '1px solid var(--border-sand)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--brand-plum)' }}>Gemini API Key Setup</div>
              <button type="button" onClick={() => setApiKeyModalOpen(false)} style={{ background: 'var(--bg-cream)', border: 'none', borderRadius: '50%', width: 28, height: 28, cursor: 'pointer', display: 'grid', placeItems: 'center' }}>
                <X size={14} />
              </button>
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 12, lineHeight: 1.45 }}>
              Enter your Google Gemini API key to enable AI hijab color &amp; fabric editing inside the Admin Portal (stored locally in your browser).
            </p>
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="AIzaSy..."
              style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-sand)', fontFamily: 'monospace', fontSize: '0.82rem', marginBottom: 12 }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  const key = apiKeyInput.trim();
                  if (key) {
                    try { localStorage.setItem('GEMINI_API_KEY', key); } catch {}
                    window.__GEMINI_API_KEY__ = key;
                    setApiKeyModalOpen(false);
                    setBanner({ msg: 'Gemini API key saved! Select any color or fabric to apply.', type: 'success' });
                  }
                }}
              >
                Save Key
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
