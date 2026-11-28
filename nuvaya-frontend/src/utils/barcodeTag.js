const CODE128_PATTERNS = [
  "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
  "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
  "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
  "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
  "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
  "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
  "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
  "112412","122114","122411","142112","142211","241211","221114","413111","241112","134111",
  "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
  "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
  "114131","311141","411131","211412","211214","211232","2331112"
];

export function buildCode128Svg(text) {
  const clean = String(text || "NUVAYA").replace(/[^\x20-\x7E]/g, "");
  const codes = [104]; // Start Code B
  for (let i = 0; i < clean.length; i++) {
    codes.push(clean.charCodeAt(i) - 32);
  }
  let checksum = codes[0];
  for (let i = 1; i < codes.length; i++) {
    checksum += codes[i] * i;
  }
  codes.push(checksum % 103);
  codes.push(106); // Stop

  const bars = codes.map((c) => CODE128_PATTERNS[c] || "212222").join("");
  let x = 10;
  const rects = [];
  for (let i = 0; i < bars.length; i++) {
    const w = Number(bars[i]) * 2;
    if (i % 2 === 0) {
      rects.push(`<rect x="${x}" y="6" width="${w}" height="52" fill="#111"/>`);
    }
    x += w;
  }
  const totalWidth = x + 10;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} 80" width="240" height="72">${rects.join("")}<text x="${totalWidth / 2}" y="74" font-family="monospace" font-size="12" font-weight="700" text-anchor="middle" fill="#111">${clean}</text></svg>`;
}

export function printFabricBarcodeTag({ barcode, sku, productName, fabric, colorName, price }) {
  const svg = buildCode128Svg(barcode);
  const win = window.open("", "_blank", "width=420,height=420");
  if (!win) return;
  win.document.write(`<!doctype html><html><head><title>Barcode ${barcode}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 95vh; margin: 0; background: #f8f5f0; }
    .tag { background: #fff; border: 1.5px dashed #3D1F2B; border-radius: 10px; padding: 14px 18px; width: 270px; text-align: center; }
    .brand { font-weight: 800; letter-spacing: 0.16em; font-size: 13px; color: #3D1F2B; }
    .title { font-size: 12px; font-weight: 700; margin: 6px 0 3px; color: #1a1a1a; }
    .meta { font-size: 11px; color: #444; margin-bottom: 6px; }
    .pill { display: inline-block; background: #F4EFEA; border: 1px solid #DFD3C3; border-radius: 4px; padding: 2px 7px; font-family: monospace; font-size: 11px; font-weight: 700; margin: 2px; }
    @media print { body { background: #fff; } .no-print { display: none; } }
  </style></head><body>
  <div class="tag">
    <div class="brand">NUVAYA</div>
    <div class="title">${productName || "Hijab"}</div>
    <div class="meta">Fabric: <strong>${fabric || "Standard"}</strong> • Color: <strong>${colorName || "Default"}</strong></div>
    <div><span class="pill">SKU: ${sku || ""}</span>${price ? `<span class="pill">MRP ₹${price}</span>` : ""}</div>
    <div style="margin-top:8px;">${svg}</div>
    <button class="no-print" onclick="window.print()" style="margin-top:10px;padding:6px 14px;background:#3D1F2B;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;">Print Tag</button>
  </div></body></html>`);
  win.document.close();
}

export function printBulkBarcodeTagSheet(items) {
  if (!Array.isArray(items) || items.length === 0) return;
  const win = window.open("", "_blank", "width=900,height=720");
  if (!win) return;
  const cards = items.map((it) => {
    const svg = buildCode128Svg(it.barcode);
    return `<div class="tag">
      <div class="brand">NUVAYA</div>
      <div class="title">${it.productName || "Hijab"}</div>
      <div class="meta">Fabric: <strong>${it.fabric || "Standard"}</strong> • Color: <strong>${it.colorName || "Default"}</strong></div>
      <div><span class="pill">SKU: ${it.sku || ""}</span>${it.price ? `<span class="pill">MRP ₹${it.price}</span>` : ""}</div>
      <div style="margin-top:6px;">${svg}</div>
    </div>`;
  }).join("");
  win.document.write(`<!doctype html><html><head><title>NUVAYA Barcode Labels (${items.length})</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; margin: 16px; background: #f8f5f0; }
    .toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; background: #fff; padding: 10px 16px; border-radius: 10px; border: 1px solid #DFD3C3; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .tag { background: #fff; border: 1.2px dashed #3D1F2B; border-radius: 8px; padding: 10px 12px; text-align: center; page-break-inside: avoid; }
    .brand { font-weight: 800; letter-spacing: 0.16em; font-size: 11px; color: #3D1F2B; }
    .title { font-size: 11px; font-weight: 700; margin: 4px 0 2px; color: #1a1a1a; }
    .meta { font-size: 10px; color: #444; margin-bottom: 4px; }
    .pill { display: inline-block; background: #F4EFEA; border: 1px solid #DFD3C3; border-radius: 4px; padding: 1px 6px; font-family: monospace; font-size: 10px; font-weight: 700; margin: 2px; }
    @media print { body { background: #fff; margin: 6mm; } .no-print { display: none; } }
  </style></head><body>
  <div class="toolbar no-print">
    <strong>NUVAYA Printable Barcode Sticker Sheet (${items.length} labels)</strong>
    <button onclick="window.print()" style="padding:8px 18px;background:#3D1F2B;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">Print All Labels</button>
  </div>
  <div class="grid">${cards}</div>
  </body></html>`);
  win.document.close();
}
