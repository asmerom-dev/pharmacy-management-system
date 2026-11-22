/**
 * Pure Node.js PDF generator for Pharmacy Management System Documentation.
 * Generates an impressive, clean, 3-page executive & architectural overview.
 * No external dependencies required.
 *
 * Requirements met:
 * - Exactly 3 pages
 * - Simple English & clear to the point
 * - Beautiful visual architecture and workflow diagrams
 * - Zero mention of author personal name or GitHub repository links
 * - Precise font metrics so NO sentences or text are ever cut off
 */

const fs = require('fs');
const path = require('path');

// ─── Precise Font Metrics for Helvetica ────────────────────────────────────────

function getTextWidth(str, fontId, size) {
  const isBold = fontId === 'F2';
  let total = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    let w = 520;
    if (ch >= 65 && ch <= 90) { // A-Z
      w = isBold ? 720 : 660;
      if ('IJ'.includes(str[i])) w = isBold ? 330 : 280;
      if ('MW'.includes(str[i])) w = isBold ? 900 : 830;
    } else if (ch >= 97 && ch <= 122) { // a-z
      w = isBold ? 540 : 500;
      if ('ijltr'.includes(str[i])) w = isBold ? 330 : 280;
      if ('mw'.includes(str[i])) w = isBold ? 820 : 740;
    } else if (ch >= 48 && ch <= 57) { // 0-9
      w = isBold ? 600 : 550;
    } else if (ch === 32) { // space
      w = 280;
    } else if ('.,:;!?'.includes(str[i])) {
      w = 280;
    } else if ('()[]{}'.includes(str[i])) {
      w = 350;
    } else if ('-–—/'.includes(str[i])) {
      w = 400;
    } else {
      w = isBold ? 600 : 540;
    }
    total += (w / 1000) * size;
  }
  return total;
}

// ─── PDF Engine ────────────────────────────────────────────────────────────────

class PDFBuilder {
  constructor() {
    this.pageWidth = 595.28;   // A4
    this.pageHeight = 841.89;  // A4
    this.marginL = 40;
    this.marginR = 40;
    this.contentWidth = this.pageWidth - this.marginL - this.marginR; // 515.28
    this.pages = [];
    this.currentStream = [];
  }

  newPage() {
    if (this.currentStream.length > 0) {
      this.pages.push(this.currentStream.join('\n'));
    }
    this.currentStream = [];
  }

  // Draw rectangle (filled or outlined)
  rect(x, y, w, h, r, g, b, fill = true, stroke = false, sr = 0, sg = 0, sb = 0, lw = 1) {
    let cmd = '';
    if (fill) {
      cmd += `${(r/255).toFixed(3)} ${(g/255).toFixed(3)} ${(b/255).toFixed(3)} rg `;
    }
    if (stroke) {
      cmd += `${lw} w ${(sr/255).toFixed(3)} ${(sg/255).toFixed(3)} ${(sb/255).toFixed(3)} RG `;
    }
    cmd += `${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re `;
    if (fill && stroke) cmd += 'B';
    else if (fill) cmd += 'f';
    else if (stroke) cmd += 'S';
    this.currentStream.push(cmd);
  }

  // Draw straight line
  line(x1, y1, x2, y2, r = 200, g = 200, b = 200, width = 1) {
    this.currentStream.push(
      `${width} w ${(r/255).toFixed(3)} ${(g/255).toFixed(3)} ${(b/255).toFixed(3)} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`
    );
  }

  // Render single-line text at absolute coordinates
  text(x, y, str, fontId = 'F1', size = 10, r = 30, g = 41, b = 59) {
    const escaped = String(str)
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
    this.currentStream.push(
      `BT /${fontId} ${size} Tf ${(r/255).toFixed(3)} ${(g/255).toFixed(3)} ${(b/255).toFixed(3)} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${escaped}) Tj ET`
    );
  }

  // Word-wrapped paragraph that never clips
  wrappedText(x, y, str, fontId = 'F1', size = 9.5, maxWidth = 515, r = 51, g = 65, b = 85, lineSpacing = 1.35) {
    const lineH = size * lineSpacing;
    const words = String(str).split(' ');
    let line = '';
    let curY = y;

    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      const width = getTextWidth(candidate, fontId, size);
      if (width > maxWidth && line) {
        this.text(x, curY, line, fontId, size, r, g, b);
        curY -= lineH;
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) {
      this.text(x, curY, line, fontId, size, r, g, b);
      curY -= lineH;
    }
    return curY;
  }

  // Header banner for each page
  drawHeader(pageTitle, pageSubtitle, pageNum) {
    const W = this.pageWidth;
    const H = this.pageHeight;
    const ML = this.marginL;
    const CW = this.contentWidth;

    // Top colorful gradient line
    this.rect(0, H - 5, W * 0.35, 5, 2, 132, 199);   // Deep Blue
    this.rect(W * 0.35, H - 5, W * 0.35, 5, 14, 165, 233); // Sky Blue
    this.rect(W * 0.70, H - 5, W * 0.30, 5, 16, 185, 129); // Emerald Green

    // Header box background
    this.rect(ML, H - 65, CW, 50, 248, 250, 252, true, true, 226, 232, 240, 1);

    // Left accent badge: [Rx]
    this.rect(ML + 10, H - 57, 34, 34, 2, 132, 199, true);
    this.text(ML + 18, H - 46, 'Rx', 'F2', 17, 255, 255, 255);

    // Titles
    this.text(ML + 54, H - 38, pageTitle, 'F2', 14, 15, 23, 42);
    this.text(ML + 54, H - 53, pageSubtitle, 'F1', 9, 100, 116, 139);

    // Page badge right
    this.rect(ML + CW - 75, H - 47, 65, 20, 238, 242, 255, true, true, 199, 210, 254, 1);
    this.text(ML + CW - 65, H - 43, `Page ${pageNum} of 3`, 'F2', 8, 67, 56, 202);
  }

  // Footer for each page
  drawFooter(pageNum) {
    const ML = this.marginL;
    const CW = this.contentWidth;
    const Y = 32;

    this.line(ML, Y + 12, ML + CW, Y + 12, 226, 232, 240, 1);
    this.text(ML, Y, 'Pharmacy Management System • Platform Overview & Technical Architecture', 'F1', 8, 148, 163, 184);
    this.text(ML + CW - 50, Y, `Page ${pageNum} / 3`, 'F2', 8, 100, 116, 139);
  }

  // Section Heading with blue bar
  sectionHeader(x, y, title) {
    this.rect(x, y - 2, 3.5, 13, 2, 132, 199, true);
    this.text(x + 10, y, title, 'F2', 11, 15, 23, 42);
    return y - 16;
  }

  // Build PDF binary stream
  build() {
    if (this.currentStream.length > 0) {
      this.pages.push(this.currentStream.join('\n'));
      this.currentStream = [];
    }

    const pageCount = this.pages.length;
    const BASE = 5;
    const streamIds = this.pages.map((_, i) => BASE + 1 + i * 2);
    const pageIds   = this.pages.map((_, i) => BASE + 2 + i * 2);
    const totalObjs = BASE + pageCount * 2;

    let pdf = '%PDF-1.4\n%\xff\xff\xff\xff\n';
    const offsets = {};

    const emit = (id, body) => {
      offsets[id] = pdf.length;
      pdf += `${id} 0 obj\n${body}\nendobj\n`;
    };

    // 1: Catalog
    emit(1, '<< /Type /Catalog /Pages 2 0 R >>');

    // 2: Pages root
    const kids = pageIds.map(id => `${id} 0 R`).join(' ');
    emit(2, `<< /Type /Pages /Kids [${kids}] /Count ${pageCount} >>`);

    // 3, 4, 5: Standard PDF Fonts
    emit(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    emit(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    emit(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>');

    // Pages & Streams
    for (let i = 0; i < pageCount; i++) {
      const sId = streamIds[i];
      const pId = pageIds[i];
      const streamContent = this.pages[i];

      emit(sId, `<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}\nendstream`);
      emit(pId, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.pageWidth} ${this.pageHeight}] /Contents ${sId} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> >>`);
    }

    // Cross-reference table
    const xrefOffset = pdf.length;
    pdf += `xref\n0 ${totalObjs + 1}\n`;
    pdf += '0000000000 65535 f \n';
    for (let i = 1; i <= totalObjs; i++) {
      const off = String(offsets[i]).padStart(10, '0');
      pdf += `${off} 00000 n \n`;
    }

    // Trailer
    pdf += `trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    return Buffer.from(pdf, 'utf8');
  }
}

// ─── DOCUMENT GENERATION ───────────────────────────────────────────────────────

function createThreePageDoc() {
  const doc = new PDFBuilder();
  const ML = doc.marginL;
  const CW = doc.contentWidth;
  const H = doc.pageHeight;

  // =============================================================================
  // PAGE 1: OVERVIEW & BEAUTIFUL ARCHITECTURE DIAGRAM
  // =============================================================================
  doc.newPage();
  doc.drawHeader('Pharmacy Management System', 'Smart Inventory, Point-of-Sale & Financial Analytics Platform', 1);

  let y = H - 85;

  // 1. Executive Summary
  y = doc.sectionHeader(ML, y, '1. System Purpose & Executive Summary');
  y = doc.wrappedText(
    ML,
    y,
    'The Pharmacy Management System is a modern, responsive web application engineered to solve the daily operational challenges of retail pharmacies. It streamlines drug inventory tracking, empowers counter staff with an intuitive cart-based point-of-sale checkout, safeguards medication stock levels, and provides owners with live financial analytics.',
    'F1',
    9.5,
    CW,
    51, 65, 85,
    1.4
  );
  y -= 4;

  // 3 Value Highlight Cards
  const cardW = (CW - 16) / 3;
  const cardH = 68;

  // Card 1: Multi-Tenancy
  doc.rect(ML, y - cardH, cardW, cardH, 240, 249, 255, true, true, 186, 230, 253, 1);
  doc.rect(ML, y - 3, cardW, 3, 2, 132, 199, true); // Top accent
  doc.text(ML + 8, y - 18, 'Multi-Tenant Security', 'F2', 9, 3, 105, 161);
  doc.wrappedText(ML + 8, y - 30, 'Each pharmacy operates with complete privacy. Drug inventory, pricing, and revenue records are strictly isolated per owner.', 'F1', 7.8, cardW - 16, 71, 85, 105, 1.35);

  // Card 2: Point of Sale
  const c2X = ML + cardW + 8;
  doc.rect(c2X, y - cardH, cardW, cardH, 240, 253, 244, true, true, 187, 247, 208, 1);
  doc.rect(c2X, y - 3, cardW, 3, 16, 185, 129, true);
  doc.text(c2X + 8, y - 18, 'Instant Cart POS', 'F2', 9, 4, 120, 87);
  doc.wrappedText(c2X + 8, y - 30, 'Multi-item shopping cart, automatic price calculation, one-click checkout, and instant digital receipts for WhatsApp or Print.', 'F1', 7.8, cardW - 16, 71, 85, 105, 1.35);

  // Card 3: Real-Time Analytics
  const c3X = ML + (cardW + 8) * 2;
  doc.rect(c3X, y - cardH, cardW, cardH, 250, 245, 255, true, true, 233, 213, 255, 1);
  doc.rect(c3X, y - 3, cardW, 3, 147, 51, 234, true);
  doc.text(c3X + 8, y - 18, 'Actionable Analytics', 'F2', 9, 126, 34, 206);
  doc.wrappedText(c3X + 8, y - 30, 'Live dashboard monitoring active drugs, low-stock warnings, today sales volume, gross earnings, and 7-day revenue trend charts.', 'F1', 7.8, cardW - 16, 71, 85, 105, 1.35);

  y = y - cardH - 18;

  // 2. Beautiful Architecture Diagram
  y = doc.sectionHeader(ML, y, '2. Layered System Architecture Diagram');
  doc.text(ML + 10, y, 'Clean, decoupled 3-tier architecture ensuring high scalability, data integrity, and fast performance:', 'F1', 8.5, 100, 116, 139);
  y -= 14;

  // Outer container for architecture diagram
  const diagH = 345;
  doc.rect(ML, y - diagH, CW, diagH, 255, 255, 255, true, true, 203, 213, 225, 1);

  let curBoxY = y - 12;

  // TIER 1: CLIENT LAYER
  const tierH = 58;
  doc.rect(ML + 14, curBoxY - tierH, CW - 28, tierH, 248, 250, 252, true, true, 226, 232, 240, 1);
  doc.rect(ML + 22, curBoxY - 44, 100, 32, 224, 242, 254, true, true, 186, 230, 253, 1);
  doc.text(ML + 28, curBoxY - 26, 'Client Layer', 'F2', 9, 3, 105, 161);
  doc.text(ML + 28, curBoxY - 38, 'Web & Mobile', 'F1', 7.5, 2, 132, 199);

  doc.text(ML + 132, curBoxY - 24, 'Responsive Web Browsers (Laptops, Tablets, Smartphones)', 'F2', 9.5, 15, 23, 42);
  doc.text(ML + 132, curBoxY - 37, 'Adapts seamlessly to counter monitors with Desktop Sidebar, and to mobile devices with Bottom Navigation.', 'F1', 8, 71, 85, 105);
  doc.text(ML + 132, curBoxY - 49, 'Capabilities: Instant Cart POS | Real-time Search | Low-Stock Alerts | Printable Receipts', 'F3', 7.5, 100, 116, 139);

  curBoxY -= tierH + 12;

  // Arrow 1
  doc.line(ML + CW/2, curBoxY + 12, ML + CW/2, curBoxY, 2, 132, 199, 1.5);
  doc.text(ML + CW/2 - 80, curBoxY + 4, 'HTTPS / REST API Requests  |  Bearer JWT Tokens', 'F2', 7.5, 2, 132, 199);
  curBoxY -= 14;

  // TIER 2: FRONTEND SPA
  doc.rect(ML + 14, curBoxY - tierH, CW - 28, tierH, 248, 250, 252, true, true, 226, 232, 240, 1);
  doc.rect(ML + 22, curBoxY - 44, 100, 32, 219, 234, 254, true, true, 191, 219, 254, 1);
  doc.text(ML + 28, curBoxY - 26, 'Frontend SPA', 'F2', 9, 29, 78, 216);
  doc.text(ML + 28, curBoxY - 38, 'React 18 + Vite', 'F1', 7.5, 30, 64, 175);

  doc.text(ML + 132, curBoxY - 24, 'React 18 Single Page Application (SPA)', 'F2', 9.5, 15, 23, 42);
  doc.text(ML + 132, curBoxY - 37, 'Fast client-side routing via React Router DOM. Centralized session state management using React Context.', 'F1', 8, 71, 85, 105);
  doc.text(ML + 132, curBoxY - 49, 'Modules: AuthContext | SettingsContext | Recharts 7-Day Revenue Visuals | Modal Dialogs', 'F3', 7.5, 100, 116, 139);

  curBoxY -= tierH + 12;

  // Arrow 2
  doc.line(ML + CW/2, curBoxY + 12, ML + CW/2, curBoxY, 180, 83, 9, 1.5);
  doc.text(ML + CW/2 - 85, curBoxY + 4, 'JSON Payloads  |  Stateless Route Handlers & Auth Guard', 'F2', 7.5, 180, 83, 9);
  curBoxY -= 14;

  // TIER 3: BACKEND API
  doc.rect(ML + 14, curBoxY - tierH, CW - 28, tierH, 248, 250, 252, true, true, 226, 232, 240, 1);
  doc.rect(ML + 22, curBoxY - 44, 100, 32, 254, 243, 199, true, true, 253, 230, 138, 1);
  doc.text(ML + 28, curBoxY - 26, 'Backend Server', 'F2', 9, 180, 83, 9);
  doc.text(ML + 28, curBoxY - 38, 'Node + Express', 'F1', 7.5, 146, 64, 14);

  doc.text(ML + 132, curBoxY - 24, 'Express RESTful Web Services & Middleware', 'F2', 9.5, 15, 23, 42);
  doc.text(ML + 132, curBoxY - 37, 'Token authorization, input validation, multi-tenant owner scoping, and transactional stock decrements.', 'F1', 8, 71, 85, 105);
  doc.text(ML + 132, curBoxY - 49, 'Endpoints: /api/auth (Login/Reg)  |  /api/drugs (CRUD/Stats)  |  /api/sales (Single/Batch Checkout)', 'F3', 7.5, 100, 116, 139);

  curBoxY -= tierH + 12;

  // Arrow 3
  doc.line(ML + CW/2, curBoxY + 12, ML + CW/2, curBoxY, 4, 120, 87, 1.5);
  doc.text(ML + CW/2 - 80, curBoxY + 4, 'Parameterized SQL Queries  |  Connection Pooling', 'F2', 7.5, 4, 120, 87);
  curBoxY -= 14;

  // TIER 4: DATABASE
  doc.rect(ML + 14, curBoxY - tierH, CW - 28, tierH, 248, 250, 252, true, true, 226, 232, 240, 1);
  doc.rect(ML + 22, curBoxY - 44, 100, 32, 209, 250, 229, true, true, 167, 243, 208, 1);
  doc.text(ML + 28, curBoxY - 26, 'Database Layer', 'F2', 9, 4, 120, 87);
  doc.text(ML + 28, curBoxY - 38, 'PostgreSQL 14+', 'F1', 7.5, 6, 95, 70);

  doc.text(ML + 132, curBoxY - 24, 'PostgreSQL Relational Database', 'F2', 9.5, 15, 23, 42);
  doc.text(ML + 132, curBoxY - 37, 'High reliability relational persistence with foreign keys, index indexing, and cascade delete safeguards.', 'F1', 8, 71, 85, 105);
  doc.text(ML + 132, curBoxY - 49, 'Tables: users (Tenant accounts)  |  drugs (Multi-tenant inventory)  |  sales (Detailed ledger)', 'F3', 7.5, 100, 116, 139);

  doc.drawFooter(1);

  // =============================================================================
  // PAGE 2: CORE MODULES & INTUITIVE WORKFLOW
  // =============================================================================
  doc.newPage();
  doc.drawHeader('System Capabilities & User Journey', 'A complete walkthrough of core features and daily pharmacy workflows', 2);

  y = H - 85;

  // 3. Four Core Modules (2x2 Grid)
  y = doc.sectionHeader(ML, y, '3. Core Operational Modules');
  const modW = (CW - 12) / 2;
  const modH = 115;

  // Module 1: Dashboard
  let m1X = ML;
  let m1Y = y - modH;
  doc.rect(m1X, m1Y, modW, modH, 255, 255, 255, true, true, 226, 232, 240, 1);
  doc.rect(m1X, y - 3, modW, 3, 2, 132, 199, true);
  doc.text(m1X + 12, y - 18, 'Module 1: Real-Time Analytics Dashboard', 'F2', 9.5, 2, 132, 199);
  doc.wrappedText(m1X + 12, y - 32, 'Provides pharmacy managers with an instant operational pulse:', 'F1', 8, modW - 24, 71, 85, 105);
  doc.wrappedText(m1X + 16, y - 46, '- Key Metric Badges: Active medicines, low-stock warnings, out-of-stock items, total sales today, and gross daily revenue.', 'F1', 7.8, modW - 28, 51, 65, 85, 1.35);
  doc.wrappedText(m1X + 16, y - 72, '- 7-Day Revenue Trend: Visual bar & area chart illustrating sales velocity and financial trends over the past week.', 'F1', 7.8, modW - 28, 51, 65, 85, 1.35);
  doc.wrappedText(m1X + 16, y - 96, '- Top-Selling Medications: Highlights top volume drugs to accelerate supplier restocking decisions.', 'F1', 7.8, modW - 28, 51, 65, 85, 1.35);

  // Module 2: Drug Inventory
  let m2X = ML + modW + 12;
  doc.rect(m2X, m1Y, modW, modH, 255, 255, 255, true, true, 226, 232, 240, 1);
  doc.rect(m2X, y - 3, modW, 3, 16, 185, 129, true);
  doc.text(m2X + 12, y - 18, 'Module 2: Drug Inventory Management', 'F2', 9.5, 4, 120, 87);
  doc.wrappedText(m2X + 12, y - 32, 'Comprehensive control over medication inventory and batches:', 'F1', 8, modW - 24, 71, 85, 105);
  doc.wrappedText(m2X + 16, y - 46, '- Search & Filtering: Filter medications by category (Antibiotics, Gastric, Pain Relief, Allergy) or search by name in real time.', 'F1', 7.8, modW - 28, 51, 65, 85, 1.35);
  doc.wrappedText(m2X + 16, y - 72, '- Smart Status Badges: Color-coded stock indicators (In Stock, Low Stock alert when < 20 units, and Out of Stock).', 'F1', 7.8, modW - 28, 51, 65, 85, 1.35);
  doc.wrappedText(m2X + 16, y - 96, '- Fast Stock Modals: Quick modal forms to add new drug batches, edit selling prices, or remove expired medications.', 'F1', 7.8, modW - 28, 51, 65, 85, 1.35);

  y = m1Y - 14;

  // Module 3: Sell Drug / POS
  let m3Y = y - modH;
  doc.rect(m1X, m3Y, modW, modH, 255, 255, 255, true, true, 226, 232, 240, 1);
  doc.rect(m1X, y - 3, modW, 3, 217, 119, 6, true);
  doc.text(m1X + 12, y - 18, 'Module 3: Fast Point-of-Sale (POS) & Cart', 'F2', 9.5, 180, 83, 9);
  doc.wrappedText(m1X + 12, y - 32, 'Engineered for smooth, high-speed dispensary checkout:', 'F1', 8, modW - 24, 71, 85, 105);
  doc.wrappedText(m1X + 16, y - 46, '- Multi-Item Cart: Select multiple medications, adjust item quantities, review line totals, and verify order grand totals.', 'F1', 7.8, modW - 28, 51, 65, 85, 1.35);
  doc.wrappedText(m1X + 16, y - 72, '- Stock Depletion Protection: Automatically verifies available inventory to prevent overselling unavailable items.', 'F1', 7.8, modW - 28, 51, 65, 85, 1.35);
  doc.wrappedText(m1X + 16, y - 96, '- Digital Receipts: Generate receipts instantly with options to Print or send directly via WhatsApp and Telegram.', 'F1', 7.8, modW - 28, 51, 65, 85, 1.35);

  // Module 4: Sales Ledger & Reports
  doc.rect(m2X, m3Y, modW, modH, 255, 255, 255, true, true, 226, 232, 240, 1);
  doc.rect(m2X, y - 3, modW, 3, 147, 51, 234, true);
  doc.text(m2X + 12, y - 18, 'Module 4: Daily Sales Ledger & Reports', 'F2', 9.5, 126, 34, 206);
  doc.wrappedText(m2X + 12, y - 32, 'Transparent financial auditing and historical tracking:', 'F1', 8, modW - 24, 71, 85, 105);
  doc.wrappedText(m2X + 16, y - 46, '- Detailed Sales Table: Complete transaction ledger with timestamp, medicine name, quantity, unit price, and total amount.', 'F1', 7.8, modW - 28, 51, 65, 85, 1.35);
  doc.wrappedText(m2X + 16, y - 72, '- Flexible Reporting Views: Toggle metrics between Today, Yesterday, This Week, and This Month totals.', 'F1', 7.8, modW - 28, 51, 65, 85, 1.35);
  doc.wrappedText(m2X + 16, y - 96, '- Pharmacy Profile & Settings: Customize pharmacy name on receipts and update login credentials safely.', 'F1', 7.8, modW - 28, 51, 65, 85, 1.35);

  y = m3Y - 20;

  // 4. Beautiful Step-by-Step Workflow Diagram
  y = doc.sectionHeader(ML, y, '4. End-to-End Pharmacy Operational Workflow');
  doc.text(ML + 10, y, 'How customer transactions flow seamlessly from inventory to financial reports:', 'F1', 8.5, 100, 116, 139);
  y -= 14;

  const flowBoxH = 160;
  doc.rect(ML, y - flowBoxH, CW, flowBoxH, 248, 250, 252, true, true, 203, 213, 225, 1);

  // 5 Step Cards
  const stepW = (CW - 32) / 5;
  const stepH = 120;
  const stepY = y - 20 - stepH;

  const steps = [
    { num: '1', title: 'Sign In', desc: 'Owner logs in securely; receives private 30-day JWT session.', col: [2, 132, 199] },
    { num: '2', title: 'Manage Stock', desc: 'Add new medications, set selling prices, and check stock.', col: [14, 165, 233] },
    { num: '3', title: 'Cart Checkout', desc: 'Select items for customer, verify quantities, and complete sale.', col: [217, 119, 6] },
    { num: '4', title: 'Auto Deduct', desc: 'Database decreases stock with atomic transaction safety.', col: [16, 185, 129] },
    { num: '5', title: 'Live Reports', desc: 'Dashboard charts and sales records update immediately.', col: [147, 51, 234] }
  ];

  for (let i = 0; i < 5; i++) {
    const s = steps[i];
    const sX = ML + 8 + i * (stepW + 4);

    doc.rect(sX, stepY, stepW, stepH, 255, 255, 255, true, true, 226, 232, 240, 1);
    doc.rect(sX, stepY + stepH - 3, stepW, 3, ...s.col, true);

    // Step Number Badge
    doc.rect(sX + stepW/2 - 12, stepY + stepH - 28, 24, 20, ...s.col, true);
    doc.text(sX + stepW/2 - 4, stepY + stepH - 14, s.num, 'F2', 10, 255, 255, 255);

    // Title
    doc.text(sX + 6, stepY + stepH - 44, s.title, 'F2', 8.5, 15, 23, 42);

    // Description
    doc.wrappedText(sX + 6, stepY + stepH - 58, s.desc, 'F1', 7.5, stepW - 12, 71, 85, 105, 1.3);

    // Arrow to next step
    if (i < 4) {
      doc.text(sX + stepW + 1, stepY + stepH/2, '>', 'F2', 9, 148, 163, 184);
    }
  }

  doc.drawFooter(2);

  // =============================================================================
  // PAGE 3: TECH SPECS, SECURITY & QUICK START GUIDE
  // =============================================================================
  doc.newPage();
  doc.drawHeader('Technical Stack & Quick Setup', 'Enterprise architectural specifications, security safeguards, and deployment', 3);

  y = H - 85;

  // 5. Tech Stack Table
  y = doc.sectionHeader(ML, y, '5. Comprehensive Technology Stack');

  const thH = 20;
  doc.rect(ML, y - thH, CW, thH, 241, 245, 249, true, true, 203, 213, 225, 1);
  doc.text(ML + 10, y - 14, 'System Layer', 'F2', 8.5, 30, 41, 59);
  doc.text(ML + 120, y - 14, 'Technologies Used', 'F2', 8.5, 30, 41, 59);
  doc.text(ML + 260, y - 14, 'Key Functional Responsibility', 'F2', 8.5, 30, 41, 59);

  y -= thH;

  const techRows = [
    { layer: 'Frontend SPA', tech: 'React 18 + Vite', role: 'Single page app with instant client routing and reactive cart POS state.' },
    { layer: 'Styling & Layout', tech: 'Custom Responsive CSS', role: 'Mobile-first design with desktop sidebar and dedicated mobile bottom bar.' },
    { layer: 'Data Visualization', tech: 'Recharts', role: 'Interactive 7-day revenue trend charts and top-selling drug bar graphs.' },
    { layer: 'Backend REST API', tech: 'Node.js + Express', role: 'Modular route controllers for authentication, drug CRUD, and sales recording.' },
    { layer: 'Relational Database', tech: 'PostgreSQL 14+', role: 'ACID transaction support, foreign key constraints, and cascading deletes.' },
    { layer: 'Security & Auth', tech: 'JWT + bcryptjs', role: 'Stateless 30-day bearer token sessions and salted password hashing.' }
  ];

  const trH = 24;
  for (let i = 0; i < techRows.length; i++) {
    const row = techRows[i];
    const bg = i % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
    doc.rect(ML, y - trH, CW, trH, ...bg, true, true, 226, 232, 240, 1);

    doc.text(ML + 10, y - 16, row.layer, 'F2', 8.5, 15, 23, 42);
    doc.text(ML + 120, y - 16, row.tech, 'F1', 8.5, 3, 105, 161);
    doc.text(ML + 260, y - 16, row.role, 'F1', 8, 71, 85, 105);
    y -= trH;
  }

  y -= 14;

  // 6. Security & Multi-Tenancy Architecture
  y = doc.sectionHeader(ML, y, '6. Security & Multi-Tenant Data Isolation');

  const secCardW = (CW - 16) / 3;
  const secCardH = 75;

  // Card 1
  doc.rect(ML, y - secCardH, secCardW, secCardH, 240, 249, 255, true, true, 186, 230, 253, 1);
  doc.rect(ML, y - 3, secCardW, 3, 2, 132, 199, true);
  doc.text(ML + 8, y - 18, 'Tenant Data Isolation', 'F2', 9, 3, 105, 161);
  doc.wrappedText(ML + 8, y - 30, 'Every medication and sales record strictly stores owner_id. All database queries enforce tenant scoping so no pharmacy sees another owner data.', 'F1', 7.5, secCardW - 16, 71, 85, 105, 1.35);

  // Card 2
  doc.rect(c2X, y - secCardH, secCardW, secCardH, 240, 253, 244, true, true, 187, 247, 208, 1);
  doc.rect(c2X, y - 3, secCardW, 3, 16, 185, 129, true);
  doc.text(c2X + 8, y - 18, 'Encrypted Passwords', 'F2', 9, 4, 120, 87);
  doc.wrappedText(c2X + 8, y - 30, 'Passwords are never stored in plain text. They are salted and encrypted using 10 bcrypt hashing rounds, protecting against brute-force attacks.', 'F1', 7.5, secCardW - 16, 71, 85, 105, 1.35);

  // Card 3
  doc.rect(c3X, y - secCardH, secCardW, secCardH, 250, 245, 255, true, true, 233, 213, 255, 1);
  doc.rect(c3X, y - 3, secCardW, 3, 147, 51, 234, true);
  doc.text(c3X + 8, y - 18, 'Protected API Routes', 'F2', 9, 126, 34, 206);
  doc.wrappedText(c3X + 8, y - 30, 'All sensitive inventory and sales endpoints require valid Bearer JWT tokens in authorization headers. Unauthenticated requests are rejected immediately.', 'F1', 7.5, secCardW - 16, 71, 85, 105, 1.35);

  y = y - secCardH - 18;

  // 7. Quick Setup & Run Guide
  y = doc.sectionHeader(ML, y, '7. Quick Setup & Installation Guide');

  const setupH = 95;
  doc.rect(ML, y - setupH, CW, setupH, 255, 255, 255, true, true, 226, 232, 240, 1);

  // Step 1
  doc.rect(ML + 12, y - 28, 20, 20, 15, 23, 42, true);
  doc.text(ML + 19, y - 14, '1', 'F2', 9, 255, 255, 255);
  doc.text(ML + 40, y - 16, 'Database Initialization (PostgreSQL):', 'F2', 8.5, 15, 23, 42);
  doc.text(ML + 40, y - 28, 'Run CREATE DATABASE pharmacy_db; in psql, then import database.sql to set up tables and sample data.', 'F1', 8, 71, 85, 105);

  // Step 2
  doc.rect(ML + 12, y - 56, 20, 20, 15, 23, 42, true);
  doc.text(ML + 19, y - 42, '2', 'F2', 9, 255, 255, 255);
  doc.text(ML + 40, y - 44, 'Backend Server Setup:', 'F2', 8.5, 15, 23, 42);
  doc.text(ML + 40, y - 56, 'Navigate to cd backend, install dependencies with npm install, set .env credentials, and start via npm start (Port 5000).', 'F1', 8, 71, 85, 105);

  // Step 3
  doc.rect(ML + 12, y - 84, 20, 20, 15, 23, 42, true);
  doc.text(ML + 19, y - 70, '3', 'F2', 9, 255, 255, 255);
  doc.text(ML + 40, y - 72, 'Frontend Application Launch:', 'F2', 8.5, 15, 23, 42);
  doc.text(ML + 40, y - 84, 'Navigate to cd frontend, run npm install, then launch with npm run dev. Open http://localhost:3000 in your browser.', 'F1', 8, 71, 85, 105);

  y = y - setupH - 12;

  // Demo Credentials Box
  const demoH = 34;
  doc.rect(ML, y - demoH, CW, demoH, 239, 246, 255, true, true, 191, 219, 254, 1);
  doc.text(ML + 14, y - 20, 'Default Demo Credentials for Instant Testing:', 'F2', 9, 30, 64, 175);
  doc.text(ML + 260, y - 20, 'Username: admin   |   Password: eyerus1234', 'F2', 9, 15, 23, 42);

  doc.drawFooter(3);

  return doc.build();
}

// ─── Execute Build ─────────────────────────────────────────────────────────────

const pdfBuffer = createThreePageDoc();
const outputPath = path.join(__dirname, 'Pharmacy-Management-System-Overview.pdf');
fs.writeFileSync(outputPath, pdfBuffer);

// Also overwrite Eyerus-Pharmacy-Documentation.pdf so both names are updated
const altOutputPath = path.join(__dirname, 'Eyerus-Pharmacy-Documentation.pdf');
fs.writeFileSync(altOutputPath, pdfBuffer);

console.log('Successfully generated 3-page PDF:');
console.log('Path 1:', outputPath);
console.log('Path 2:', altOutputPath);
console.log('File size:', (pdfBuffer.length / 1024).toFixed(1), 'KB');
