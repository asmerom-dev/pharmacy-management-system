/**
 * Pure Node.js PDF generator for Eyerus Pharmacy Management System Documentation
 * No external dependencies required — generates a valid PDF/1.4 file from scratch.
 */

const fs = require('fs');
const path = require('path');

// ─── PDF helpers ───────────────────────────────────────────────────────────────

function pdfString(s) {
  return '(' + s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/\r/g, '\\r').replace(/\n/g, '\\n') + ')';
}

function hexColor(r, g, b) {
  return `${(r/255).toFixed(3)} ${(g/255).toFixed(3)} ${(b/255).toFixed(3)}`;
}

class PDFDoc {
  constructor() {
    this.objects = [];
    this.pages = [];
    this.currentPage = null;
    this.xref = [];
    this.fonts = {};
    this.pageWidth = 595.28;   // A4
    this.pageHeight = 841.89;  // A4
    this.marginL = 56;
    this.marginR = 56;
    this.marginT = 60;
    this.marginB = 60;
    this.y = 0;
    this.contentWidth = this.pageWidth - this.marginL - this.marginR;
    this._buf = '';
    this._objOffset = [];
    this._objCount = 0;
    this._pageObjIds = [];
    this._streamObjs = [];
    this.currentStream = [];
  }

  _addObj(content) {
    this._objCount++;
    const id = this._objCount;
    this._objOffset.push({ id, content });
    return id;
  }

  newPage() {
    if (this.currentStream.length > 0) this.finishPage();
    this.currentPage = true;
    this.currentStream = [];
    this.y = this.pageHeight - this.marginT;
  }

  finishPage() {
    if (this.currentStream.length > 0) {
      const streamContent = this.currentStream.join('\n');
      const contentId = this._addObj(`<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream`);
      const pageId = this._addObj(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.pageWidth} ${this.pageHeight}] /Contents ${contentId} 0 R /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> >>`);
      this._pageObjIds.push(pageId);
      this.currentStream = [];
    }
  }

  // Draw text at absolute position
  text(x, y, str, fontId, size, r, g, b) {
    r = r !== undefined ? r : 0;
    g = g !== undefined ? g : 0;
    b = b !== undefined ? b : 0;
    const lines = str.split('\n');
    let dy = 0;
    for (const line of lines) {
      const escaped = line.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
      this.currentStream.push(
        `BT /${fontId} ${size} Tf ${(r/255).toFixed(3)} ${(g/255).toFixed(3)} ${(b/255).toFixed(3)} rg ${x} ${y - dy} Td (${escaped}) Tj ET`
      );
      dy += size * 1.4;
    }
  }

  // Word-wrap + render, returns new y
  wrappedText(x, y, str, fontId, size, maxWidth, r, g, b, lineSpacingMult) {
    r = r !== undefined ? r : 0;
    g = g !== undefined ? g : 0;
    b = b !== undefined ? b : 0;
    lineSpacingMult = lineSpacingMult || 1.4;
    const lineH = size * lineSpacingMult;
    const words = str.split(' ');
    let line = '';
    let curY = y;
    // rough char width estimate (Helvetica avg ~0.5 × size)
    const charW = size * 0.52;
    const charsPerLine = Math.floor(maxWidth / charW);

    const renderLine = (l) => {
      const escaped = l.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
      this.currentStream.push(
        `BT /${fontId} ${size} Tf ${(r/255).toFixed(3)} ${(g/255).toFixed(3)} ${(b/255).toFixed(3)} rg ${x} ${curY} Td (${escaped}) Tj ET`
      );
      curY -= lineH;
    };

    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (test.length > charsPerLine && line) {
        renderLine(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) renderLine(line);
    return curY;
  }

  rect(x, y, w, h, r, g, b, fill) {
    r = r !== undefined ? r : 0;
    g = g !== undefined ? g : 0;
    b = b !== undefined ? b : 0;
    const op = fill !== false ? 'f' : 'S';
    this.currentStream.push(
      `${(r/255).toFixed(3)} ${(g/255).toFixed(3)} ${(b/255).toFixed(3)} ${fill !== false ? 'rg' : 'RG'} ${x} ${y} ${w} ${h} re ${op}`
    );
  }

  line(x1, y1, x2, y2, r, g, b, width) {
    r = r !== undefined ? r : 180;
    g = g !== undefined ? g : 180;
    b = b !== undefined ? b : 180;
    width = width || 0.5;
    this.currentStream.push(
      `${width} w ${(r/255).toFixed(3)} ${(g/255).toFixed(3)} ${(b/255).toFixed(3)} RG ${x1} ${y1} m ${x2} ${y2} l S`
    );
  }

  build() {
    if (this.currentStream.length > 0) this.finishPage();

    // Object 1: Catalog
    // Object 2: Pages (placeholder, built after)
    // Object 3: (reserved)
    // Object 4: Font Helvetica
    // Object 5: Font Helvetica-Bold
    // Object 6: Font Helvetica-Oblique

    // We build content objects first, then prepend structural ones
    const contentObjs = this._objOffset; // already added during page building

    // Build the full PDF
    let pdf = '%PDF-1.4\n%\xff\xff\xff\xff\n';
    const offsets = {};

    const writeObj = (id, content) => {
      offsets[id] = pdf.length;
      pdf += `${id} 0 obj\n${content}\nendobj\n`;
    };

    const pageListStr = this._pageObjIds.map(id => `${id} 0 R`).join(' ');

    // We need to assign fixed IDs. Let's re-number:
    // 1=catalog, 2=pages, 3=unused, 4=F1 font, 5=F2 font, 6=F3 font
    // content streams start at 7
    // page objects follow content streams

    // Rebuild with correct IDs
    pdf = '%PDF-1.4\n%\xff\xff\xff\xff\n';
    const allOffsets = {};
    let objId = 0;

    const emit = (content) => {
      objId++;
      allOffsets[objId] = pdf.length;
      pdf += `${objId} 0 obj\n${content}\nendobj\n`;
      return objId;
    };

    // The _pageObjIds and stream IDs were assigned as 1,2,3,... but we now rebuild properly
    // Simple approach: collect all stream contents + page dicts in order

    // Collect pages data
    const pagesData = []; // {streamContent, ...}
    let tempStream = [];
    let tempPageIds = [];

    // Re-collect from _objOffset (which stored content in order: stream, page, stream, page, ...)
    // Format: even indices = stream objs, odd indices = page objs (pairs)
    for (let i = 0; i < this._objOffset.length; i += 2) {
      pagesData.push({
        streamContent: this._objOffset[i].content,
        pageContent: this._objOffset[i + 1] ? this._objOffset[i + 1].content : null
      });
    }

    // Catalog
    const catalogId = emit(`<< /Type /Catalog /Pages 2 0 R >>`);
    // Pages (placeholder)
    const pagesPlaceholderId = objId + 1; // will be 2
    // Reserve ID 2 by emitting a dummy then patching — instead collect all first

    // Better approach: two-pass
    // Pass 1: determine all object IDs
    // Fixed IDs: 1=catalog, 2=pages, 3=F1, 4=F2, 5=F3
    // Then for N pages: stream ids = 6,8,10,... page ids = 7,9,11,...
    const BASE = 5;
    const streamIds = pagesData.map((_, i) => BASE + 1 + i * 2);
    const pageIds  = pagesData.map((_, i) => BASE + 2 + i * 2);
    const totalObjs = BASE + pagesData.length * 2;

    // Build fresh
    pdf = '%PDF-1.4\n%\xff\xff\xff\xff\n';
    const off = {};
    let pos = pdf.length;

    const emitRaw = (id, raw) => {
      off[id] = pdf.length;
      pdf += `${id} 0 obj\n${raw}\nendobj\n`;
    };

    // 1 Catalog
    emitRaw(1, '<< /Type /Catalog /Pages 2 0 R >>');
    // 2 Pages
    const pageRefs = pageIds.map(id => `${id} 0 R`).join(' ');
    emitRaw(2, `<< /Type /Pages /Kids [${pageRefs}] /Count ${pageIds.length} >>`);
    // 3 Font Helvetica (regular)
    emitRaw(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    // 4 Font Helvetica-Bold
    emitRaw(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    // 5 Font Helvetica-Oblique
    emitRaw(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>');

    // Pages: stream + page object pairs
    for (let i = 0; i < pagesData.length; i++) {
      const sid = streamIds[i];
      const pid = pageIds[i];
      // Extract actual stream content from the stored object string
      const storedStream = this._objOffset[i * 2].content;
      // storedStream looks like: "<< /Length N >>\nstream\n...\nendstream"
      // Extract the stream body
      const streamMatch = storedStream.match(/stream\n([\s\S]*)\nendstream/);
      const streamBody = streamMatch ? streamMatch[1] : '';
      emitRaw(sid, `<< /Length ${streamBody.length} >>\nstream\n${streamBody}\nendstream`);
      emitRaw(pid, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.pageWidth} ${this.pageHeight}] /Contents ${sid} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> >>`);
    }

    // xref
    const xrefOffset = pdf.length;
    const totalObjCount = totalObjs + 1;
    pdf += `xref\n0 ${totalObjCount}\n`;
    pdf += '0000000000 65535 f \n';
    for (let id = 1; id < totalObjCount; id++) {
      const o = off[id] !== undefined ? off[id] : 0;
      pdf += String(o).padStart(10, '0') + ' 00000 n \n';
    }
    pdf += `trailer\n<< /Size ${totalObjCount} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

    return pdf;
  }
}

// ─── Document content ──────────────────────────────────────────────────────────

function buildDoc() {
  const doc = new PDFDoc();
  const W = doc.pageWidth;
  const H = doc.pageHeight;
  const ML = doc.marginL;
  const MR = doc.marginR;
  const MT = doc.marginT;
  const MB = doc.marginB;
  const CW = doc.contentWidth;

  // Colors
  const GOLD = [184, 142, 50];
  const DARK = [30, 30, 40];
  const MID  = [90, 90, 100];
  const LIGHT= [245, 245, 248];
  const WHITE= [255, 255, 255];
  const TEAL = [0, 120, 100];
  const RED  = [180, 40, 40];

  // Font IDs: F1=Helvetica, F2=Helvetica-Bold, F3=Helvetica-Oblique
  const F  = 'F1';
  const FB = 'F2';
  const FI = 'F3';

  let y;

  // ── COVER PAGE ──────────────────────────────────────────────────────────────
  doc.newPage();

  // Background gradient-like top band
  doc.rect(0, H - 200, W, 200, ...DARK, true);
  // Gold accent bar
  doc.rect(0, H - 205, W, 5, ...GOLD, true);

  // Title
  doc.text(ML, H - 90, 'Eyerus Pharmacy', FB, 28, ...WHITE);
  doc.text(ML, H - 125, 'Management System', FB, 28, ...WHITE);
  doc.text(ML, H - 155, 'Technical Documentation', F, 16, ...GOLD);

  // Gold line under title
  doc.line(ML, H - 215, W - MR, H - 215, ...GOLD, 1.5);

  // Info box
  const infoY = H - 260;
  doc.rect(ML, infoY - 60, CW, 65, 245, 245, 248, true);
  doc.text(ML + 10, infoY - 15, 'Version: 1.0.0', F, 10, ...MID);
  doc.text(ML + 10, infoY - 28, 'Last Updated: November 2026', F, 10, ...MID);
  doc.text(ML + 10, infoY - 41, 'Author: Asmerom (3rd Year Software Engineering Student)', F, 10, ...MID);
  doc.text(ML + 10, infoY - 54, 'Repository: github.com/asmerom-dev/pharmacy-management-system', F, 10, ...MID);

  // Description
  y = H - 350;
  doc.wrappedText(ML, y, 'A full-stack, multi-tenant web application designed for pharmacy owners to manage their drug inventory, record sales, and track daily business performance with a modern React frontend and secure Node.js/PostgreSQL backend.', F, 11, CW, ...DARK);

  // Tech badges row
  y -= 60;
  const techs = ['React + Vite', 'Node.js + Express', 'PostgreSQL', 'JWT Auth', 'Vercel'];
  let bx = ML;
  for (const t of techs) {
    const bw = t.length * 6.5 + 14;
    doc.rect(bx, y - 3, bw, 18, ...TEAL, true);
    doc.text(bx + 7, y + 10, t, FB, 8, ...WHITE);
    bx += bw + 8;
  }

  // Footer
  doc.line(ML, 60, W - MR, 60, ...GOLD, 0.8);
  doc.text(ML, 42, 'Eyerus Pharmacy Management System  |  Confidential Documentation', F, 8, ...MID);
  doc.text(W - MR - 10, 42, '1', F, 8, ...MID);

  // ── PAGE 2: TABLE OF CONTENTS ───────────────────────────────────────────────
  doc.newPage();
  y = H - MT;

  // Header bar
  doc.rect(0, H - MT - 10, W, MT + 10, ...DARK, true);
  doc.text(ML, H - 42, 'Table of Contents', FB, 18, ...WHITE);
  doc.line(ML, H - MT - 12, W - MR, H - MT - 12, ...GOLD, 1);

  y = H - MT - 40;

  const toc = [
    ['1.', 'Project Overview', '3'],
    ['2.', 'Tech Stack', '3'],
    ['3.', 'System Architecture', '4'],
    ['4.', 'Database Schema', '4'],
    ['5.', 'Backend API Reference', '5'],
    ['  5.1', 'Authentication Endpoints', '5'],
    ['  5.2', 'Drug Inventory Endpoints', '7'],
    ['  5.3', 'Sales Endpoints', '9'],
    ['6.', 'Frontend Components', '10'],
    ['7.', 'Authentication & Security', '11'],
    ['8.', 'Multi-Tenant System', '11'],
    ['9.', 'Setup & Installation', '12'],
    ['10.', 'Project File Structure', '13'],
  ];

  for (const [num, title, pg] of toc) {
    const isMain = !num.startsWith('  ');
    const font = isMain ? FB : F;
    const size = isMain ? 12 : 11;
    const color = isMain ? DARK : MID;
    doc.text(ML + 5, y, `${num}  ${title}`, font, size, ...color);
    doc.text(W - MR - 20, y, pg, F, size, ...MID);
    // Dot leader
    if (isMain) doc.line(ML + 5 + (num.length + title.length) * 7, y + 4, W - MR - 25, y + 4, 210, 210, 210, 0.3);
    y -= isMain ? 22 : 18;
  }

  doc.line(ML, 60, W - MR, 60, 200, 200, 200, 0.5);
  doc.text(ML, 42, 'Eyerus Pharmacy Management System  |  Documentation', F, 8, ...MID);
  doc.text(W - MR - 10, 42, '2', F, 8, ...MID);

  // ── HELPER FUNCTIONS ────────────────────────────────────────────────────────

  let pageNum = 3;

  function header(doc, title, y) {
    doc.rect(0, y - 8, W, 36, ...DARK, true);
    doc.text(ML, y + 18, title, FB, 15, ...WHITE);
    doc.line(ML, y - 10, W - MR, y - 10, ...GOLD, 1);
    return y - 50;
  }

  function sectionTitle(doc, text, y) {
    doc.rect(ML - 4, y - 4, CW + 8, 24, 240, 243, 255, true);
    doc.rect(ML - 4, y - 4, 3, 24, ...TEAL, true);
    doc.text(ML + 6, y + 12, text, FB, 13, ...DARK);
    return y - 36;
  }

  function subTitle(doc, text, y) {
    doc.text(ML, y, text, FB, 11, ...TEAL);
    doc.line(ML, y - 4, ML + text.length * 6.5, y - 4, ...TEAL, 0.6);
    return y - 18;
  }

  function para(doc, text, y) {
    return doc.wrappedText(ML, y, text, F, 10, CW, ...DARK, 1.5);
  }

  function bullet(doc, text, y) {
    doc.text(ML + 6, y, '\x95', FB, 10, ...TEAL);
    return doc.wrappedText(ML + 18, y, text, F, 10, CW - 18, ...DARK, 1.5);
  }

  function tableRow(doc, cols, widths, y, isBold, isHeader) {
    const rowH = 20;
    const bgR = isHeader ? DARK : (isBold ? LIGHT : WHITE);
    doc.rect(ML, y - rowH + 4, CW, rowH, ...bgR, true);
    if (isHeader) doc.rect(ML, y - rowH + 4, CW, rowH, ...DARK, true);
    let x = ML + 6;
    for (let i = 0; i < cols.length; i++) {
      const fnt = (isHeader || isBold) ? FB : F;
      const clr = isHeader ? WHITE : DARK;
      doc.text(x, y, cols[i], fnt, 9, ...clr);
      x += widths[i];
    }
    doc.line(ML, y - rowH + 4, ML + CW, y - rowH + 4, 200, 200, 200, 0.3);
    return y - rowH;
  }

  function codeLine(doc, code, y) {
    doc.rect(ML, y - 14, CW, 17, 240, 240, 248, true);
    doc.text(ML + 6, y, code, FI, 8.5, 60, 60, 120);
    return y - 17;
  }

  function pageFooter(doc, num) {
    doc.line(ML, 60, W - MR, 60, 200, 200, 200, 0.5);
    doc.text(ML, 42, 'Eyerus Pharmacy Management System  |  Documentation', F, 8, ...MID);
    doc.text(W - MR - 10, 42, String(num), F, 8, ...MID);
  }

  // ── PAGE 3: Overview + Tech Stack ──────────────────────────────────────────
  doc.newPage();
  y = H - MT;

  doc.rect(0, H - MT - 10, W, MT + 10, ...DARK, true);
  doc.text(ML, H - 42, '1. Project Overview', FB, 18, ...WHITE);
  doc.line(ML, H - MT - 12, W - MR, H - MT - 12, ...GOLD, 1);
  y = H - MT - 50;

  y = para(doc, 'The Eyerus Pharmacy Management System is a full-stack, multi-tenant web application designed for pharmacy owners. Each registered pharmacy gets a completely isolated data environment — no owner can view or modify another\'s inventory or sales. The application provides real-time inventory management, point-of-sale functionality, and business analytics.', y);
  y -= 10;

  y = sectionTitle(doc, 'Key Features', y);
  const features = [
    'Secure Login & Registration — JWT-based auth with bcrypt password hashing; each pharmacy gets its own account',
    'Drug Inventory Management — Add, edit, delete, and search medications with stock status indicators (In Stock / Low Stock / Out of Stock)',
    'Point-of-Sale (Sell Drug) — Record single or batch cart sales; stock is automatically decremented with database transaction safety',
    'Dashboard — Live stats: total drugs, low stock alerts, out-of-stock count, today\'s revenue & sales, 7-day trend chart, top-selling drugs',
    'Daily Sales Report — Full sales history with today / week / month revenue summaries',
    'Digital Receipts — Optional WhatsApp / Telegram / print receipt generation after each sale',
    'Settings — Change password from within the app',
    'Mobile Responsive — Dedicated mobile bottom navigation bar; fully responsive layout on all screen sizes',
  ];
  for (const f of features) {
    y = bullet(doc, f, y);
    y -= 2;
  }

  y -= 20;
  doc.rect(0, y - 10, W, 36, ...DARK, true);
  doc.text(ML, y + 18, '2. Tech Stack', FB, 18, ...WHITE);
  doc.line(ML, y - 12, W - MR, y - 12, ...GOLD, 1);
  y -= 50;

  const cols4 = [130, 180, 173];
  y = tableRow(doc, ['Layer', 'Technology', 'Details'], cols4, y, false, true);
  const techRows = [
    ['Frontend', 'React 18 + Vite', 'SPA with React Router v6'],
    ['Styling', 'Custom CSS', 'Mobile-responsive, luxury design'],
    ['Charts', 'Recharts', 'Sales trend & top-drugs bar charts'],
    ['Icons', 'Lucide React', 'Consistent icon set'],
    ['Backend', 'Node.js + Express', 'RESTful API, port 5000'],
    ['Auth', 'JSON Web Tokens (JWT)', '30-day expiry, Bearer token'],
    ['Hashing', 'bcryptjs', 'Salt rounds: 10'],
    ['Database', 'PostgreSQL 14+', 'Relational, multi-tenant'],
    ['ORM/Driver', 'node-postgres (pg)', 'Connection pooling'],
    ['Deployment', 'Vercel (frontend)', 'Automatic CI/CD'],
  ];
  for (const r of techRows) {
    y = tableRow(doc, r, cols4, y, false, false);
  }

  pageFooter(doc, pageNum++);

  // ── PAGE 4: Architecture + DB Schema ───────────────────────────────────────
  doc.newPage();
  y = H - MT;

  doc.rect(0, H - MT - 10, W, MT + 10, ...DARK, true);
  doc.text(ML, H - 42, '3. System Architecture', FB, 18, ...WHITE);
  doc.line(ML, H - MT - 12, W - MR, H - MT - 12, ...GOLD, 1);
  y = H - MT - 50;

  y = para(doc, 'The application follows a classic 3-tier architecture: a React SPA frontend, an Express REST API backend, and a PostgreSQL relational database. All communication between frontend and backend is over HTTPS using JSON. Every protected API request carries a JWT Bearer token for authentication and tenant isolation.', y);
  y -= 10;

  // Architecture diagram (text-based)
  const archLines = [
    '  ┌──────────────────────────────────────────────────┐',
    '  │              CLIENT BROWSER (React SPA)          │',
    '  │   Login / Dashboard / Drugs / Sales / Settings  │',
    '  └──────────────────┬───────────────────────────────┘',
    '                     │  HTTPS REST API + JWT Token',
    '  ┌──────────────────▼───────────────────────────────┐',
    '  │            EXPRESS.JS BACKEND  :5000             │',
    '  │  /api/auth  /api/drugs  /api/sales  /health      │',
    '  │        authMiddleware (JWT verify)               │',
    '  └──────────────────┬───────────────────────────────┘',
    '                     │  node-postgres (pg)',
    '  ┌──────────────────▼───────────────────────────────┐',
    '  │              POSTGRESQL DATABASE                  │',
    '  │  users ──< drugs (owner_id)                      │',
    '  │  users ──< sales (owner_id)                      │',
    '  │  drugs ──< sales (drug_id)                       │',
    '  └──────────────────────────────────────────────────┘',
  ];
  doc.rect(ML, y - archLines.length * 13 - 10, CW, archLines.length * 13 + 10, 245, 245, 250, true);
  for (const l of archLines) {
    doc.text(ML + 8, y, l, FI, 8.5, 40, 40, 100);
    y -= 13;
  }
  y -= 20;

  doc.rect(0, y - 10, W, 36, ...DARK, true);
  doc.text(ML, y + 18, '4. Database Schema', FB, 18, ...WHITE);
  doc.line(ML, y - 12, W - MR, y - 12, ...GOLD, 1);
  y -= 50;

  y = sectionTitle(doc, 'Table: users', y);
  const userCols = [60, 110, 130, 183];
  y = tableRow(doc, ['Column', 'Type', 'Constraints', 'Description'], userCols, y, false, true);
  const userRows = [
    ['id', 'SERIAL', 'PRIMARY KEY', 'Auto-incrementing user ID'],
    ['username', 'VARCHAR(100)', 'UNIQUE NOT NULL', 'Login username (lowercase)'],
    ['password_hash', 'VARCHAR(255)', 'NOT NULL', 'bcrypt-hashed password'],
    ['pharmacy_name', 'VARCHAR(200)', '—', 'The owner\'s pharmacy name'],
    ['pharmacist_name', 'VARCHAR(200)', '—', 'Chief pharmacist name'],
    ['role', 'VARCHAR(50)', 'DEFAULT \'owner\'', 'User role'],
    ['created_at', 'TIMESTAMP', 'DEFAULT NOW()', 'Registration timestamp'],
  ];
  for (const r of userRows) y = tableRow(doc, r, userCols, y, false, false);

  pageFooter(doc, pageNum++);

  // ── PAGE 5: DB Schema (drugs + sales) ──────────────────────────────────────
  doc.newPage();
  y = H - MT;

  doc.rect(0, H - MT - 10, W, MT + 10, ...DARK, true);
  doc.text(ML, H - 42, '4. Database Schema (continued)', FB, 18, ...WHITE);
  doc.line(ML, H - MT - 12, W - MR, H - MT - 12, ...GOLD, 1);
  y = H - MT - 50;

  y = sectionTitle(doc, 'Table: drugs', y);
  const drugCols = [80, 110, 130, 163];
  y = tableRow(doc, ['Column', 'Type', 'Constraints', 'Description'], drugCols, y, false, true);
  const drugRows = [
    ['id', 'SERIAL', 'PRIMARY KEY', 'Auto-incrementing drug ID'],
    ['name', 'VARCHAR(255)', 'NOT NULL', 'Drug / medication name'],
    ['category', 'VARCHAR(100)', 'NOT NULL', 'Drug category (Antibiotic, etc.)'],
    ['price', 'DECIMAL(10,2)', 'NOT NULL', 'Unit selling price'],
    ['stock', 'INTEGER', 'DEFAULT 0', 'Current stock quantity'],
    ['expiry_date', 'DATE', 'DEFAULT +1yr', 'Expiry date'],
    ['owner_id', 'INTEGER', 'FK → users.id', 'Tenant isolation key'],
    ['created_at', 'TIMESTAMP', 'DEFAULT NOW()', 'Record creation timestamp'],
  ];
  for (const r of drugRows) y = tableRow(doc, r, drugCols, y, false, false);

  y -= 10;
  y = subTitle(doc, 'Stock Status Rules', y);
  y = bullet(doc, 'stock = 0  →  Out of Stock (shown in red)', y);
  y = bullet(doc, '0 < stock ≤ 20  →  Low Stock (shown in amber)', y);
  y = bullet(doc, 'stock > 20  →  In Stock (shown in green)', y);

  y -= 20;
  y = sectionTitle(doc, 'Table: sales', y);
  const saleCols = [80, 110, 130, 163];
  y = tableRow(doc, ['Column', 'Type', 'Constraints', 'Description'], saleCols, y, false, true);
  const saleRows = [
    ['id', 'SERIAL', 'PRIMARY KEY', 'Auto-incrementing sale ID'],
    ['drug_id', 'INTEGER', 'FK → drugs.id CASCADE', 'The drug that was sold'],
    ['quantity', 'INTEGER', 'NOT NULL', 'Number of units sold'],
    ['unit_price', 'DECIMAL(10,2)', 'NOT NULL', 'Price per unit at time of sale'],
    ['total_price', 'DECIMAL(10,2)', 'NOT NULL', 'unit_price × quantity'],
    ['owner_id', 'INTEGER', 'FK → users.id', 'Tenant isolation key'],
    ['sale_date', 'TIMESTAMP', 'DEFAULT NOW()', 'Sale timestamp'],
  ];
  for (const r of saleRows) y = tableRow(doc, r, saleCols, y, false, false);

  pageFooter(doc, pageNum++);

  // ── PAGE 6: Auth API ────────────────────────────────────────────────────────
  doc.newPage();
  y = H - MT;

  doc.rect(0, H - MT - 10, W, MT + 10, ...DARK, true);
  doc.text(ML, H - 42, '5. Backend API Reference', FB, 18, ...WHITE);
  doc.line(ML, H - MT - 12, W - MR, H - MT - 12, ...GOLD, 1);
  y = H - MT - 50;

  y = para(doc, 'Base URL: http://localhost:5000  |  All /api/drugs and /api/sales routes require a valid JWT Bearer token in the Authorization header.', y);
  y -= 10;

  y = sectionTitle(doc, '5.1 Authentication Endpoints', y);

  // POST /api/auth/login
  y = subTitle(doc, 'POST /api/auth/login', y);
  y = para(doc, 'Authenticate a pharmacy owner and receive a 30-day JWT token.', y);
  y -= 4;
  y = codeLine(doc, 'Request: { "username": "admin", "password": "eyerus1234" }', y);
  y = codeLine(doc, 'Response 200: { "message": "Login successful", "token": "<jwt>", "user": { id, username, role, pharmacy_name, pharmacist_name } }', y);
  y = codeLine(doc, 'Error 400: Missing username or password  |  Error 401: Invalid credentials', y);
  y -= 10;

  // POST /api/auth/register
  y = subTitle(doc, 'POST /api/auth/register', y);
  y = para(doc, 'Create a new pharmacy owner account. Password must be at least 6 characters. Username must be unique.', y);
  y -= 4;
  y = codeLine(doc, 'Request: { "username": "mypharmacy", "password": "mypass", "pharmacyName": "My Pharmacy", "pharmacistName": "Dr. Jane" }', y);
  y = codeLine(doc, 'Response 201: { "message": "Pharmacy account created!", "token": "<jwt>", "user": { ... } }', y);
  y = codeLine(doc, 'Error 400: Validation failure  |  Error 409: Username already taken', y);
  y -= 10;

  // GET /api/auth/verify
  y = subTitle(doc, 'GET /api/auth/verify', y);
  y = para(doc, 'Verify the current session token is valid. Returns the authenticated user\'s full profile from the database.', y);
  y -= 4;
  y = codeLine(doc, 'Headers: Authorization: Bearer <token>', y);
  y = codeLine(doc, 'Response 200: { "user": { id, username, role, pharmacy_name, pharmacist_name, created_at } }', y);
  y = codeLine(doc, 'Error 401: No token / Invalid or expired session', y);
  y -= 10;

  // POST /api/auth/change-password
  y = subTitle(doc, 'POST /api/auth/change-password', y);
  y = para(doc, 'Change the authenticated user\'s password. Requires the current password for verification.', y);
  y -= 4;
  y = codeLine(doc, 'Headers: Authorization: Bearer <token>', y);
  y = codeLine(doc, 'Request: { "currentPassword": "oldpass", "newPassword": "newpass123" }', y);
  y = codeLine(doc, 'Response 200: { "message": "Password updated successfully!" }', y);
  y = codeLine(doc, 'Error 400: Wrong current password or new password too short  |  Error 401: Unauthenticated', y);

  pageFooter(doc, pageNum++);

  // ── PAGE 7: Drug API ────────────────────────────────────────────────────────
  doc.newPage();
  y = H - MT;

  doc.rect(0, H - MT - 10, W, MT + 10, ...DARK, true);
  doc.text(ML, H - 42, '5.2 Drug Inventory Endpoints', FB, 18, ...WHITE);
  doc.line(ML, H - MT - 12, W - MR, H - MT - 12, ...GOLD, 1);
  y = H - MT - 50;

  y = para(doc, 'All drug endpoints require Authorization: Bearer <token>. All queries are automatically scoped to the authenticated owner\'s data via owner_id.', y);
  y -= 10;

  y = subTitle(doc, 'GET /api/drugs', y);
  y = para(doc, 'Fetch all drugs belonging to the authenticated pharmacy owner, ordered alphabetically by name.', y);
  y -= 4;
  y = codeLine(doc, 'Response 200: [ { id, name, category, price, stock, expiry_date, created_at }, ... ]', y);
  y -= 10;

  y = subTitle(doc, 'POST /api/drugs  —  Add New Drug', y);
  y = para(doc, 'Add a new drug to the inventory. expiry_date is optional and defaults to one year from today.', y);
  y -= 4;
  y = codeLine(doc, 'Request: { "name": "Vitamin D", "category": "Vitamin", "price": 7.00, "stock": 100, "expiry_date": "2028-06-30" }', y);
  y = codeLine(doc, 'Response 201: { id, name, category, price, stock, expiry_date, created_at }', y);
  y = codeLine(doc, 'Error 400: Missing required fields (name, category, price, stock)', y);
  y -= 10;

  y = subTitle(doc, 'PUT /api/drugs/:id  —  Update Drug', y);
  y = para(doc, 'Update all fields of an existing drug. Only the drug\'s owner (matched by owner_id) can update it.', y);
  y -= 4;
  y = codeLine(doc, 'URL Param: id (drug ID)  |  Request: same shape as POST', y);
  y = codeLine(doc, 'Response 200: Updated drug object  |  Error 404: Drug not found or not owned by user', y);
  y -= 10;

  y = subTitle(doc, 'DELETE /api/drugs/:id  —  Delete Drug', y);
  y = para(doc, 'Permanently delete a drug from the inventory. Only the drug\'s owner can delete it.', y);
  y -= 4;
  y = codeLine(doc, 'URL Param: id (drug ID)', y);
  y = codeLine(doc, 'Response 200: { "message": "Drug deleted successfully" }  |  Error 404: Drug not found', y);
  y -= 10;

  y = subTitle(doc, 'GET /api/drugs/stats/dashboard  —  Dashboard Stats', y);
  y = para(doc, 'Returns aggregated analytics for the owner\'s dashboard including inventory counts, today\'s revenue, 7-day sales trend, and top-selling drugs.', y);
  y -= 4;
  y = codeLine(doc, 'Response 200: { totalDrugs, totalUnits, lowStock, outOfStock, todaySales, todayRevenue,', y);
  y = codeLine(doc, '               salesTrend: [{day_name, formatted_date, revenue, transactions}],', y);
  y = codeLine(doc, '               topSelling: [{name, total_sold}] }', y);

  pageFooter(doc, pageNum++);

  // ── PAGE 8: Sales API ───────────────────────────────────────────────────────
  doc.newPage();
  y = H - MT;

  doc.rect(0, H - MT - 10, W, MT + 10, ...DARK, true);
  doc.text(ML, H - 42, '5.3 Sales Endpoints', FB, 18, ...WHITE);
  doc.line(ML, H - MT - 12, W - MR, H - MT - 12, ...GOLD, 1);
  y = H - MT - 50;

  y = para(doc, 'All sales endpoints require Authorization: Bearer <token>. Sales data is tenant-isolated by owner_id.', y);
  y -= 10;

  y = subTitle(doc, 'POST /api/sales  —  Record a Sale', y);
  y = para(doc, 'Record one or more drug sales. Supports two modes: single-item sale and batch/cart checkout. Both modes use PostgreSQL transactions (BEGIN/COMMIT/ROLLBACK) and SELECT FOR UPDATE to prevent race conditions and guarantee atomicity.', y);
  y -= 6;
  y = codeLine(doc, 'Mode 1 — Single: { "drug_id": 1, "quantity": 3 }', y);
  y = codeLine(doc, 'Mode 2 — Batch:  { "items": [{ "drug_id": 1, "quantity": 2 }, { "drug_id": 5, "quantity": 1 }] }', y);
  y = codeLine(doc, 'Response 201 (single): { "message": "Sale recorded! Sold 3x Amoxicillin", "sale": {...}, "remainingStock": 147 }', y);
  y = codeLine(doc, 'Response 201 (batch): { "message": "Checkout successful!", "sales": [{...}, {...}] }', y);
  y = codeLine(doc, 'Error 400: Insufficient stock  |  Error 404: Drug not found', y);
  y -= 10;

  y = subTitle(doc, 'GET /api/sales/daily  —  Sales Report', y);
  y = para(doc, 'Returns the last 50 sales records with full summary statistics. Includes today, yesterday, week (7-day), and month (30-day) aggregations plus 7-day revenue trend.', y);
  y -= 4;
  y = codeLine(doc, 'Response 200: {', y);
  y = codeLine(doc, '  sales: [{id, drug_name, quantity, unit_price, total_price, date_str, time_str, is_today}],', y);
  y = codeLine(doc, '  trend: [{day_name, formatted_date, revenue, transactions}],', y);
  y = codeLine(doc, '  summary: { todayRevenue, todayTransactions, todayItems, weekRevenue, weekTransactions,', y);
  y = codeLine(doc, '             monthRevenue, monthTransactions, avgSale, topDrug }', y);
  y = codeLine(doc, '}', y);
  y -= 10;

  y = subTitle(doc, 'GET /api/sales/top  —  Top Selling Drugs', y);
  y = para(doc, 'Returns the top 10 best-selling drugs by total quantity sold across all time for the authenticated owner.', y);
  y -= 4;
  y = codeLine(doc, 'Response 200: [ { "name": "Paracetamol 500mg", "total_sold": "150" }, ... ]', y);

  pageFooter(doc, pageNum++);

  // ── PAGE 9: Frontend + Auth ─────────────────────────────────────────────────
  doc.newPage();
  y = H - MT;

  doc.rect(0, H - MT - 10, W, MT + 10, ...DARK, true);
  doc.text(ML, H - 42, '6. Frontend Components', FB, 18, ...WHITE);
  doc.line(ML, H - MT - 12, W - MR, H - MT - 12, ...GOLD, 1);
  y = H - MT - 50;

  const compCols = [130, 120, 233];
  y = tableRow(doc, ['Component', 'File', 'Purpose'], compCols, y, false, true);
  const comps = [
    ['Login', 'Login.jsx', 'Luxury gold-themed login portal; username/password auth'],
    ['Register', 'Register.jsx', 'New pharmacy owner registration form'],
    ['Dashboard', 'Dashboard.jsx', 'Live stats cards + 7-day chart + top drugs chart'],
    ['All Drugs', 'AllDrugs.jsx', 'Drug table with stock badges, search, add/edit/delete'],
    ['Add Drug Modal', 'AddDrugModal.jsx', 'Modal form for adding a new drug'],
    ['Sell Drug', 'SellDrug.jsx', 'POS interface: select drug, quantity, record sale, receipt'],
    ['Daily Sales', 'DailySales.jsx', 'Sales history + today/week/month summaries + trend chart'],
    ['Sidebar', 'Sidebar.jsx', 'Desktop navigation sidebar with pharmacy branding'],
    ['Header', 'Header.jsx', 'Top bar with page title and user info'],
    ['Mobile Bottom Nav', 'MobileBottomNav.jsx', 'Mobile tab bar for small screens'],
    ['Settings', 'Settings.jsx', 'Change-password form'],
    ['Protected Route', 'ProtectedRoute.jsx', 'HOC redirecting unauthenticated users to /login'],
    ['Create Account Modal', 'CreateAccountModal.jsx', 'Dashboard modal to create additional accounts'],
  ];
  for (const r of comps) y = tableRow(doc, r, compCols, y, false, false);

  y -= 15;
  y = subTitle(doc, 'App Routing (React Router v6)', y);
  const routeCols = [120, 130, 233];
  y = tableRow(doc, ['Path', 'Component', 'Auth Required'], routeCols, y, false, true);
  const routes = [
    ['/login', 'Login', 'No'],
    ['/register', 'Register', 'No'],
    ['/', 'Dashboard', 'Yes — ProtectedRoute'],
    ['/drugs', 'AllDrugs', 'Yes — ProtectedRoute'],
    ['/sell', 'SellDrug', 'Yes — ProtectedRoute'],
    ['/sales', 'DailySales', 'Yes — ProtectedRoute'],
    ['/settings', 'Settings', 'Yes — ProtectedRoute'],
  ];
  for (const r of routes) y = tableRow(doc, r, routeCols, y, false, false);

  y -= 20;
  doc.rect(0, y - 10, W, 36, ...DARK, true);
  doc.text(ML, y + 18, '7. Authentication & Security', FB, 18, ...WHITE);
  doc.line(ML, y - 12, W - MR, y - 12, ...GOLD, 1);
  y -= 50;

  y = bullet(doc, 'JWT tokens are signed with a secret key and expire after 30 days', y);
  y = bullet(doc, 'Tokens stored in localStorage; sent as Authorization: Bearer <token> on every protected API call', y);
  y = bullet(doc, 'Passwords hashed using bcryptjs with 10 salt rounds — plain-text passwords are never stored', y);
  y = bullet(doc, 'All /api/drugs and /api/sales routes pass through middleware/auth.js (JWT verification)', y);
  y = bullet(doc, 'If token is missing, malformed, or expired the API returns 401 Unauthorized', y);

  pageFooter(doc, pageNum++);

  // ── PAGE 10: Multi-tenant + Setup ──────────────────────────────────────────
  doc.newPage();
  y = H - MT;

  doc.rect(0, H - MT - 10, W, MT + 10, ...DARK, true);
  doc.text(ML, H - 42, '8. Multi-Tenant System', FB, 18, ...WHITE);
  doc.line(ML, H - MT - 12, W - MR, H - MT - 12, ...GOLD, 1);
  y = H - MT - 50;

  y = para(doc, 'Every pharmacy that registers gets a fully isolated data environment. This is achieved through a simple but effective owner_id column strategy.', y);
  y -= 8;
  y = bullet(doc, 'Each users row represents one pharmacy owner', y);
  y = bullet(doc, 'Every drugs row and every sales row carries an owner_id column referencing users.id', y);
  y = bullet(doc, 'All database queries include WHERE owner_id = $1 using req.user.id from the JWT', y);
  y = bullet(doc, 'One owner can never read or modify another owner\'s data', y);
  y = bullet(doc, 'On first startup, the backend auto-migrates older schema versions to add owner_id and assigns any legacy records to the default admin account', y);
  y -= 20;

  doc.rect(0, y - 10, W, 36, ...DARK, true);
  doc.text(ML, y + 18, '9. Setup & Installation', FB, 18, ...WHITE);
  doc.line(ML, y - 12, W - MR, y - 12, ...GOLD, 1);
  y -= 50;

  y = sectionTitle(doc, 'Prerequisites', y);
  y = bullet(doc, 'Node.js v18 or higher', y);
  y = bullet(doc, 'PostgreSQL 14 or higher', y);
  y = bullet(doc, 'npm (Node Package Manager)', y);
  y -= 10;

  y = sectionTitle(doc, 'Step 1 — Database Setup', y);
  y = codeLine(doc, 'psql -U postgres', y);
  y = codeLine(doc, 'CREATE DATABASE pharmacy_db;  \\q', y);
  y = codeLine(doc, 'psql -U postgres -d pharmacy_db -f database.sql', y);
  y -= 10;

  y = sectionTitle(doc, 'Step 2 — Backend Setup', y);
  y = codeLine(doc, 'cd backend && npm install', y);
  y = codeLine(doc, 'copy .env.example .env  # then edit with your credentials', y);
  y -= 4;
  y = para(doc, 'Edit backend/.env:', y);
  y = codeLine(doc, 'PORT=5000  |  DB_USER=postgres  |  DB_HOST=localhost  |  DB_NAME=pharmacy_db', y);
  y = codeLine(doc, 'DB_PASSWORD=your_password  |  DB_PORT=5432  |  JWT_SECRET=your_secret_here', y);
  y = codeLine(doc, 'npm start  # API available at http://localhost:5000', y);
  y -= 10;

  y = sectionTitle(doc, 'Step 3 — Frontend Setup', y);
  y = codeLine(doc, 'cd frontend && npm install', y);
  y = codeLine(doc, 'npm run dev  # App available at http://localhost:3000', y);
  y -= 10;

  y = sectionTitle(doc, 'Default Admin Credentials', y);
  const credCols = [150, 333];
  y = tableRow(doc, ['Field', 'Value'], credCols, y, false, true);
  y = tableRow(doc, ['Username', 'admin'], credCols, y, false, false);
  y = tableRow(doc, ['Password', 'eyerus1234'], credCols, y, false, false);
  y = tableRow(doc, ['Pharmacy', 'Eyerus Pharmacy'], credCols, y, false, false);
  y = tableRow(doc, ['Pharmacist', 'Eyerus Gebremariam'], credCols, y, false, false);
  y -= 10;
  doc.rect(ML, y - 20, CW, 22, 255, 240, 240, true);
  doc.rect(ML, y - 20, 3, 22, ...RED, true);
  doc.text(ML + 10, y - 4, 'Change the default password immediately after first login in Settings.', FB, 9, ...RED);

  pageFooter(doc, pageNum++);

  // ── PAGE 11: File Structure ─────────────────────────────────────────────────
  doc.newPage();
  y = H - MT;

  doc.rect(0, H - MT - 10, W, MT + 10, ...DARK, true);
  doc.text(ML, H - 42, '10. Project File Structure', FB, 18, ...WHITE);
  doc.line(ML, H - MT - 12, W - MR, H - MT - 12, ...GOLD, 1);
  y = H - MT - 50;

  const structLines = [
    'pharmacy-management-system/',
    '├── backend/',
    '│   ├── server.js              # Express app, CORS, route registration, auto-migration',
    '│   ├── db.js                  # PostgreSQL connection pool (pg)',
    '│   ├── package.json',
    '│   ├── .env                   # Environment variables (not committed)',
    '│   ├── .env.example           # Template for .env',
    '│   ├── middleware/',
    '│   │   └── auth.js            # JWT verification middleware',
    '│   └── routes/',
    '│       ├── authRoutes.js      # Login, register, verify, change-password',
    '│       ├── drugRoutes.js      # CRUD for drugs + dashboard stats',
    '│       └── saleRoutes.js      # Record sales, daily report, top drugs',
    '├── frontend/',
    '│   ├── index.html',
    '│   ├── vite.config.js         # Vite + API proxy config',
    '│   ├── vercel.json            # Vercel deployment config',
    '│   ├── package.json',
    '│   ├── public/',
    '│   │   ├── login-bg.jpg       # Login background image',
    '│   │   ├── login-logo-badge.png',
    '│   │   └── pills-accent.png',
    '│   └── src/',
    '│       ├── main.jsx           # React entry point',
    '│       ├── App.jsx            # Router + protected routes',
    '│       ├── App.css            # Global styles',
    '│       ├── api.js             # Axios instance with JWT interceptor',
    '│       ├── context/           # AuthContext (React Context API)',
    '│       └── components/',
    '│           ├── Login.jsx  |  Register.jsx  |  Dashboard.jsx',
    '│           ├── AllDrugs.jsx  |  AddDrugModal.jsx  |  SellDrug.jsx',
    '│           ├── DailySales.jsx  |  Sidebar.jsx  |  Header.jsx',
    '│           ├── MobileBottomNav.jsx  |  Settings.jsx',
    '│           ├── ProtectedRoute.jsx  |  CreateAccountModal.jsx',
    '├── database.sql               # PostgreSQL schema + sample data',
    '├── DOCUMENTATION.md           # Full technical documentation',
    '├── README.md                  # Quick-start guide',
    '└── .gitignore',
  ];

  doc.rect(ML, y - structLines.length * 13 - 10, CW, structLines.length * 13 + 10, 245, 245, 250, true);
  for (const l of structLines) {
    doc.text(ML + 8, y, l, FI, 8, 40, 40, 100);
    y -= 13;
  }

  pageFooter(doc, pageNum++);

  // ── BACK COVER ──────────────────────────────────────────────────────────────
  doc.newPage();
  y = H - MT;

  doc.rect(0, 0, W, H, ...DARK, true);
  doc.rect(0, H / 2 - 2, W, 4, ...GOLD, true);

  doc.text(ML, H / 2 + 60, 'Eyerus Pharmacy Management System', FB, 22, ...WHITE);
  doc.text(ML, H / 2 + 32, 'Technical Documentation v1.0.0', F, 14, ...GOLD);
  doc.text(ML, H / 2 - 20, 'Built with React, Node.js, Express, and PostgreSQL', F, 11, 180, 180, 190);
  doc.text(ML, H / 2 - 40, 'github.com/asmerom-dev/pharmacy-management-system', F, 11, 150, 180, 220);
  doc.text(ML, H / 2 - 65, 'Asmerom — 3rd Year Software Engineering Student — November 2026', F, 10, 150, 150, 160);

  return doc.build();
}

// ─── Write output ──────────────────────────────────────────────────────────────

const outputPath = path.join(__dirname, 'Eyerus-Pharmacy-Documentation.pdf');
const pdfContent = buildDoc();
fs.writeFileSync(outputPath, pdfContent, 'binary');
console.log(`PDF generated: ${outputPath}`);
console.log(`Size: ${(pdfContent.length / 1024).toFixed(1)} KB`);
