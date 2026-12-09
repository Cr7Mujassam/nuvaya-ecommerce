const sanitizePdfText = (val) =>
  String(val ?? "")
    .replace(/\u20B9/g, "Rs. ")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");

const wrapLine = (text, maxChars = 88) => {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return [""];
  const words = clean.split(" ");
  const lines = [];
  let current = "";
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (next.length <= maxChars) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = w.length > maxChars ? w.slice(0, maxChars) : w;
    }
  }
  if (current) lines.push(current);
  return lines;
};

const formatAmount = (num) => {
  const n = Number(num || 0);
  return `Rs. ${Number.isInteger(n) ? n : n.toFixed(2)}`;
};

export function downloadOrderBillPdf(order) {
  if (!order) return;

  const ops = [];
  let y = 795;

  const addText = (text, x, yPos, size = 10, bold = false) => {
    const font = bold ? "/F2" : "/F1";
    ops.push(`BT ${font} ${size} Tf 1 0 0 1 ${x} ${yPos} Tm (${sanitizePdfText(text)}) Tj ET`);
  };

  const addLine = (x1, y1, x2, y2, width = 0.8) => {
    ops.push(`${width} w ${x1} ${y1} m ${x2} ${y2} l S`);
  };

  const addRect = (x, yBottom, w, h, gray = 0.96) => {
    ops.push(`q ${gray} g ${x} ${yBottom} ${w} ${h} re f Q`);
  };

  // Header
  addText("NUVAYA", 40, y, 18, true);
  addText("TAX / ORDER BILL & PACKING SLIP", 320, y, 11, true);
  y -= 15;
  addText("nuvaya.co.in  |  Narsingi, Hyderabad, Telangana", 40, y, 9, false);
  addText(`Order ID: ${order.orderReference || ""}`, 320, y, 9.5, true);
  y -= 13;
  const createdStr = order.createdAt ? new Date(order.createdAt).toLocaleString("en-IN") : new Date().toLocaleString("en-IN");
  addText(`Date: ${createdStr}`, 320, y, 9, false);
  y -= 10;
  addLine(40, y, 555, y, 1.2);
  y -= 18;

  // Customer & Order Summary
  addRect(40, y - 54, 515, 62, 0.96);
  addText("Billed / Shipped To:", 50, y - 10, 9.5, true);
  addText(`${order.customerName || ""}  |  ${order.customerMobile || ""}`, 50, y - 23, 9.5, false);
  const addrLines = wrapLine(`${order.deliveryAddress || ""}, ${order.city || ""}, ${order.state || ""} - ${order.pinCode || ""}`, 64);
  addText(addrLines[0] || "", 50, y - 36, 8.8, false);
  if (addrLines[1]) addText(addrLines[1], 50, y - 47, 8.8, false);

  addText(`Status: ${order.status || "PENDING"}`, 375, y - 10, 9.5, true);
  addText(`Payment: ${order.paymentMethod || "WHATSAPP"} (${order.paymentStatus || "PENDING"})`, 375, y - 23, 9, false);
  if (order.trackingId) {
    addText(`AWB: ${order.trackingId} (${order.courierPartner || "Courier"})`, 375, y - 36, 8.8, false);
  }
  y -= 74;

  // Table Header
  addRect(40, y - 14, 515, 18, 0.9);
  addText("#", 46, y - 9, 8.8, true);
  addText("SKU", 66, y - 9, 8.8, true);
  addText("Item / Pack / Color", 162, y - 9, 8.8, true);
  addText("Qty", 418, y - 9, 8.8, true);
  addText("Total", 495, y - 9, 8.8, true);
  y -= 24;

  const items = Array.isArray(order.items) ? order.items : [];
  items.forEach((it, idx) => {
    if (y < 140) return;
    const sku = it.sku || `PRD-${it.productId || idx + 1}`;
    const desc = `${it.productName || ""} [${it.packName || "Single Piece"}]${it.selectedColor ? ` (${it.selectedColor})` : ""}`;
    const descLines = wrapLine(desc, 42);
    addText(String(idx + 1), 46, y, 8.8, false);
    addText(sku, 66, y, 8.5, true);
    addText(descLines[0] || "", 162, y, 8.8, false);
    addText(String(it.quantity ?? 1), 422, y, 8.8, true);
    addText(formatAmount(it.lineTotal), 495, y, 8.8, false);
    if (descLines[1]) {
      y -= 12;
      addText(descLines[1], 162, y, 8.5, false);
    }
    y -= 14;
    addLine(40, y + 6, 555, y + 6, 0.4);
    y -= 4;
  });

  y -= 8;
  addText(`Subtotal: ${formatAmount(order.subtotal ?? order.finalAmount)}`, 390, y, 9.5, false);
  y -= 14;
  addText(`Delivery: ${formatAmount(order.deliveryCharges ?? 0)}`, 390, y, 9.5, false);
  if (Number(order.discountAmount || 0) > 0) {
    y -= 14;
    addText(`Discount: -${formatAmount(order.discountAmount)}`, 390, y, 9.5, false);
  }
  y -= 16;
  addLine(385, y + 10, 555, y + 10, 0.9);
  addText(`Grand Total: ${formatAmount(order.finalAmount)}`, 390, y - 4, 11, true);

  y -= 36;
  addText("Thank you for shopping with NUVAYA.", 40, y, 9.5, true);

  const streamContent = ops.join("\n");
  const streamBytes = new TextEncoder().encode(streamContent);

  const objs = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 4 0 R /F2 6 0 R >> >> /Contents 5 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    `5 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
  ];

  const header = "%PDF-1.4\n";
  let offset = new TextEncoder().encode(header).length;
  const offsets = [0];
  for (const objStr of objs) {
    offsets.push(offset);
    offset += new TextEncoder().encode(objStr).length;
  }

  const xrefStart = offset;
  let xref = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i++) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  const fullPdfStr = header + objs.join("") + xref + trailer;
  const blob = new Blob([fullPdfStr], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `NUVAYA-Bill-${order.orderReference || order.id || "order"}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
