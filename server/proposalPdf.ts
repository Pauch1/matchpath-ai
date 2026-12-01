import { Buffer } from 'node:buffer';

import { estimateSetupRefund, extractProvince } from '../src/services/dostWorkflow.ts';
import type {
  AssessmentRecord,
  BusinessProfile,
  SetupApplication,
  SetupProposal
} from '../src/types/workspace';

/**
 * Generates a verbatim-aligned DOST-MIMAROPA SETUP Form 001 Project Proposal
 * multi-page PDF binary (PDF 1.4, Letter 612x792pt, built-in Helvetica /
 * Helvetica-Bold Type1 fonts — zero external dependencies).
 */

const PAGE_W = 612;
const PAGE_H = 792;
const MARGIN_X = 46;
const MARGIN_TOP = 46;
const MARGIN_BOTTOM = 54;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

const NAVY = '0.043 0.133 0.294'; // #0b224b
const BLUE = '0.059 0.298 0.678'; // #0f4cad
const LIGHT_BG = '0.937 0.961 0.996'; // #eff5fe
const SOFT_BG = '0.968 0.976 0.992';
const BORDER = '0.760 0.824 0.902';
const INK = '0.098 0.145 0.227';
const MUTED = '0.320 0.390 0.490';
const WHITE = '1 1 1';

/**
 * Maps Unicode punctuation, currency symbols, and accented letters into clean
 * PDF WinAnsi/ASCII-safe text so Helvetica renders cleanly in every PDF viewer.
 */
function pdfSafeText(raw: string): string {
  return String(raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/₱/g, 'PhP ')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, '-')
    .replace(/•/g, '*')
    .replace(/·/g, ' | ')
    .replace(/×/g, 'x')
    .replace(/₂/g, '2')
    .replace(/…/g, '...')
    .replace(/ñ/g, 'n')
    .replace(/Ñ/g, 'N')
    .replace(/[áàâä]/g, 'a')
    .replace(/[éèêë]/g, 'e')
    .replace(/[íìîï]/g, 'i')
    .replace(/[óòôö]/g, 'o')
    .replace(/[úùûü]/g, 'u');
}

function stripNonPrintable(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    out += code === 10 || (code >= 32 && code <= 126) ? text[i] : ' ';
  }
  return out;
}

function pdfEscape(text: string): string {
  return stripNonPrintable(pdfSafeText(text)).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/** Approximate character width factor for Helvetica (conservative to prevent clipping). */
function approxTextWidth(text: string, fontSize: number, bold = false): number {
  const safe = pdfSafeText(text);
  let width = 0;
  for (const ch of safe) {
    if (ch >= 'A' && ch <= 'Z') width += fontSize * (bold ? 0.66 : 0.62);
    else if (ch === 'i' || ch === 'l' || ch === 'I' || ch === '.' || ch === ',' || ch === ' ') width += fontSize * 0.28;
    else width += fontSize * (bold ? 0.56 : 0.52);
  }
  return width;
}

function wrapLines(text: string, maxWidth: number, fontSize: number, bold = false): string[] {
  const safe = pdfSafeText(text);
  const paragraphs = safe.split('\n');
  const out: string[] = [];
  const maxChars = Math.max(12, Math.floor(maxWidth / (fontSize * (bold ? 0.545 : 0.515))));

  for (const rawPara of paragraphs) {
    const para = rawPara.trim();
    if (!para) {
      if (out.length && out[out.length - 1] !== '') out.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let line = '';
    for (const word of words) {
      if (!line) {
        if (word.length > maxChars) {
          let rest = word;
          while (rest.length > maxChars) {
            out.push(rest.slice(0, maxChars));
            rest = rest.slice(maxChars);
          }
          line = rest;
        } else {
          line = word;
        }
      } else if (line.length + 1 + word.length <= maxChars) {
        line += ' ' + word;
      } else {
        out.push(line);
        if (word.length > maxChars) {
          let rest = word;
          while (rest.length > maxChars) {
            out.push(rest.slice(0, maxChars));
            rest = rest.slice(maxChars);
          }
          line = rest;
        } else {
          line = word;
        }
      }
    }
    if (line) out.push(line);
  }

  return out.length ? out : ['-'];
}

function fmtPhp(amount: number): string {
  return `PhP ${Math.round(amount).toLocaleString('en-US')}.00`;
}

function fmtDate(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

class PdfDocBuilder {
  private pages: string[][] = [];
  private current: string[] = [];
  private y = PAGE_H - MARGIN_TOP;
  private readonly docFooterLeft: string;

  constructor(footerLeft: string) {
    this.docFooterLeft = footerLeft;
    this.startNewPage();
  }

  private startNewPage(): void {
    this.current = [];
    this.pages.push(this.current);
    this.y = PAGE_H - MARGIN_TOP;
  }

  ensureSpace(heightNeeded: number): void {
    if (this.y - heightNeeded < MARGIN_BOTTOM) {
      this.startNewPage();
    }
  }

  advance(dy: number): void {
    this.y -= dy;
  }

  private rect(x: number, yTop: number, w: number, h: number, fillRgb?: string, strokeRgb?: string, lineWidth = 0.7): void {
    const yBottom = yTop - h;
    if (fillRgb && strokeRgb) {
      this.current.push(
        `${lineWidth} w ${fillRgb} rg ${strokeRgb} RG ${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re B`
      );
    } else if (fillRgb) {
      this.current.push(
        `${fillRgb} rg ${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`
      );
    } else if (strokeRgb) {
      this.current.push(
        `${lineWidth} w ${strokeRgb} RG ${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`
      );
    }
  }

  private line(x1: number, y1: number, x2: number, y2: number, strokeRgb = BORDER, lineWidth = 0.7): void {
    this.current.push(
      `${lineWidth} w ${strokeRgb} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`
    );
  }

  private textAt(
    text: string,
    x: number,
    yBaseline: number,
    size: number,
    bold = false,
    color = INK
  ): void {
    const font = bold ? '/F2' : '/F1';
    this.current.push(
      `BT ${color} rg ${font} ${size} Tf ${x.toFixed(2)} ${yBaseline.toFixed(2)} Td (${pdfEscape(text)}) Tj ET`
    );
  }

  private centeredText(text: string, yBaseline: number, size: number, bold = false, color = INK): void {
    const w = approxTextWidth(text, size, bold);
    const x = Math.max(MARGIN_X, (PAGE_W - w) / 2);
    this.textAt(text, x, yBaseline, size, bold, color);
  }

  private rightText(text: string, rightX: number, yBaseline: number, size: number, bold = false, color = INK): void {
    const w = approxTextWidth(text, size, bold);
    this.textAt(text, Math.max(MARGIN_X, rightX - w), yBaseline, size, bold, color);
  }

  drawOfficialLetterhead(province: string, formCode: string): void {
    const boxH = 104;
    this.rect(MARGIN_X, this.y, CONTENT_W, boxH, NAVY, NAVY, 1);
    this.centeredText('REPUBLIC OF THE PHILIPPINES', this.y - 18, 9, true, WHITE);
    this.centeredText('DEPARTMENT OF SCIENCE AND TECHNOLOGY', this.y - 31, 11.5, true, WHITE);
    this.centeredText('REGIONAL OFFICE NO. IV-B (MIMAROPA)', this.y - 44, 9.5, false, WHITE);
    this.centeredText(`Provincial Science and Technology Office - ${province}`, this.y - 56, 8.5, false, '0.80 0.89 0.99');

    this.line(MARGIN_X + 24, this.y - 64, PAGE_W - MARGIN_X - 24, this.y - 64, '0.35 0.56 0.86', 0.8);

    this.centeredText(`${formCode}  |  SMALL ENTERPRISE TECHNOLOGY UPGRADING PROGRAM (SETUP 4.0)`, this.y - 78, 8.5, true, '0.82 0.91 1');
    this.centeredText('PROJECT PROPOSAL FORMAT', this.y - 93, 12.5, true, WHITE);
    this.y -= boxH + 14;
  }

  drawSectionBanner(title: string): void {
    this.ensureSpace(34);
    const h = 22;
    this.rect(MARGIN_X, this.y, CONTENT_W, h, LIGHT_BG, BLUE, 0.8);
    this.rect(MARGIN_X, this.y, 4, h, BLUE);
    this.textAt(title, MARGIN_X + 12, this.y - 15, 10, true, NAVY);
    this.y -= h + 8;
  }

  drawSubHeading(title: string): void {
    this.ensureSpace(22);
    this.textAt(title, MARGIN_X, this.y - 11, 9.5, true, BLUE);
    this.y -= 16;
  }

  drawParagraph(text: string, opts: { size?: number; bold?: boolean; color?: string; indent?: number } = {}): void {
    const size = opts.size ?? 9;
    const bold = opts.bold ?? false;
    const color = opts.color ?? INK;
    const indent = opts.indent ?? 0;
    const lineH = size + 4;
    const lines = wrapLines(text, CONTENT_W - indent, size, bold);

    for (const ln of lines) {
      if (!ln) {
        this.ensureSpace(6);
        this.y -= 6;
        continue;
      }
      this.ensureSpace(lineH + 2);
      this.textAt(ln, MARGIN_X + indent, this.y - size, size, bold, color);
      this.y -= lineH;
    }
    this.y -= 4;
  }

  drawKeyValueTable(rows: { label: string; value: string }[]): void {
    const labelW = 180;
    const valW = CONTENT_W - labelW;
    const padX = 8;
    const padY = 5;
    const fontSize = 8.5;
    const lineH = 12;

    for (const row of rows) {
      const lLines = wrapLines(row.label, labelW - padX * 2, fontSize, true);
      const vLines = wrapLines(row.value || 'Not specified', valW - padX * 2, fontSize, false);
      const rowH = Math.max(lLines.length, vLines.length) * lineH + padY * 2;
      this.ensureSpace(rowH + 2);

      this.rect(MARGIN_X, this.y, labelW, rowH, SOFT_BG, BORDER, 0.6);
      this.rect(MARGIN_X + labelW, this.y, valW, rowH, WHITE, BORDER, 0.6);

      lLines.forEach((ln, idx) => {
        this.textAt(ln, MARGIN_X + padX, this.y - padY - fontSize - idx * lineH, fontSize, true, NAVY);
      });
      vLines.forEach((ln, idx) => {
        this.textAt(ln, MARGIN_X + labelW + padX, this.y - padY - fontSize - idx * lineH, fontSize, false, INK);
      });

      this.y -= rowH;
    }
    this.y -= 10;
  }

  drawTable(
    columns: { title: string; width: number; align?: 'left' | 'right' }[],
    rows: { cells: string[]; bold?: boolean; highlight?: boolean }[]
  ): void {
    const padX = 6;
    const padY = 5;
    const headerSize = 8;
    const bodySize = 8;
    const lineH = 11.2;

    const drawHeader = () => {
      const headerWrapped = columns.map((c) => wrapLines(c.title, c.width - padX * 2, headerSize, true));
      const h = Math.max(...headerWrapped.map((l) => l.length)) * lineH + padY * 2;
      this.ensureSpace(h + 18);
      let x = MARGIN_X;
      columns.forEach((col, ci) => {
        this.rect(x, this.y, col.width, h, NAVY, NAVY, 0.6);
        headerWrapped[ci].forEach((ln, li) => {
          const yBase = this.y - padY - headerSize - li * lineH;
          if (col.align === 'right') this.rightText(ln, x + col.width - padX, yBase, headerSize, true, WHITE);
          else this.textAt(ln, x + padX, yBase, headerSize, true, WHITE);
        });
        x += col.width;
      });
      this.y -= h;
    };

    drawHeader();

    for (let r = 0; r < rows.length; r += 1) {
      const row = rows[r];
      const wrapped = columns.map((col, ci) =>
        wrapLines(row.cells[ci] ?? '-', col.width - padX * 2, bodySize, Boolean(row.bold))
      );
      const rowH = Math.max(...wrapped.map((l) => l.length)) * lineH + padY * 2;

      if (this.y - rowH < MARGIN_BOTTOM) {
        this.startNewPage();
        drawHeader();
      }

      const bg = row.highlight ? LIGHT_BG : r % 2 === 1 ? SOFT_BG : WHITE;
      let x = MARGIN_X;
      columns.forEach((col, ci) => {
        this.rect(x, this.y, col.width, rowH, bg, BORDER, 0.6);
        wrapped[ci].forEach((ln, li) => {
          const yBase = this.y - padY - bodySize - li * lineH;
          const color = row.highlight ? NAVY : INK;
          if (col.align === 'right') this.rightText(ln, x + col.width - padX, yBase, bodySize, Boolean(row.bold), color);
          else this.textAt(ln, x + padX, yBase, bodySize, Boolean(row.bold), color);
        });
        x += col.width;
      });
      this.y -= rowH;
    }
    this.y -= 10;
  }

  drawSignatoryBlock(input: {
    proponentName: string;
    businessName: string;
    province: string;
  }): void {
    this.ensureSpace(150);
    const colW = (CONTENT_W - 18) / 2;
    const leftX = MARGIN_X;
    const rightX = MARGIN_X + colW + 18;

    this.rect(leftX, this.y, colW, 82, WHITE, BORDER, 0.7);
    this.rect(rightX, this.y, colW, 82, WHITE, BORDER, 0.7);

    this.textAt('PREPARED AND SUBMITTED BY:', leftX + 10, this.y - 15, 8, true, NAVY);
    this.line(leftX + 10, this.y - 42, leftX + colW - 10, this.y - 42, INK, 0.7);
    this.textAt(input.proponentName || 'Authorized Representative', leftX + 10, this.y - 54, 8.5, true, INK);
    this.textAt(`Owner / Proponent - ${input.businessName}`.slice(0, 44), leftX + 10, this.y - 65, 7.5, false, MUTED);
    this.textAt('Signature over Printed Name & Date', leftX + 10, this.y - 75, 7.2, false, MUTED);

    this.textAt('RECEIVED & EVALUATED BY (DOST PSTO):', rightX + 10, this.y - 15, 8, true, NAVY);
    this.line(rightX + 10, this.y - 42, rightX + colW - 10, this.y - 42, INK, 0.7);
    this.textAt('Provincial S&T Director / PSTO Focal Person', rightX + 10, this.y - 54, 8.5, true, INK);
    this.textAt(`DOST-MIMAROPA PSTO - ${input.province}`, rightX + 10, this.y - 65, 7.5, false, MUTED);
    this.textAt('Signature over Printed Name & Date Received', rightX + 10, this.y - 75, 7.2, false, MUTED);

    this.y -= 92;

    this.rect(MARGIN_X, this.y, CONTENT_W, 50, SOFT_BG, BORDER, 0.7);
    this.textAt('REGIONAL TECHNICAL EVALUATION COMMITTEE (RTEC) ENDORSEMENT:', MARGIN_X + 10, this.y - 15, 8, true, NAVY);
    this.textAt(
      'RTEC Action:   [  ] Endorsed for Regional Director / NPMO Approval    [  ] Returned for Revision    [  ] Disapproved',
      MARGIN_X + 10,
      this.y - 30,
      8,
      false,
      INK
    );
    this.textAt(
      'RTEC Chair / Members Signature: __________________________________________   Date: _______________',
      MARGIN_X + 10,
      this.y - 43,
      7.8,
      false,
      MUTED
    );
    this.y -= 56;
  }

  toBuffer(): Buffer {
    const totalPages = this.pages.length;

    // Stamp header/footer on every page
    this.pages.forEach((ops, idx) => {
      const pageNum = idx + 1;
      ops.push(`0.5 w ${BORDER} RG ${MARGIN_X} 38 m ${PAGE_W - MARGIN_X} 38 l S`);
      ops.push(
        `BT ${MUTED} rg /F1 7.5 Tf ${MARGIN_X} 26 Td (${pdfEscape(this.docFooterLeft)}) Tj ET`
      );
      const pageStr = `Page ${pageNum} of ${totalPages}`;
      const pageW = approxTextWidth(pageStr, 7.5, false);
      ops.push(
        `BT ${MUTED} rg /F1 7.5 Tf ${(PAGE_W - MARGIN_X - pageW).toFixed(2)} 26 Td (${pdfEscape(pageStr)}) Tj ET`
      );
    });

    // Build raw PDF 1.4 object table
    const objects: string[] = [];
    const addObject = (body: string): number => {
      objects.push(body);
      return objects.length;
    };

    const catalogId = addObject(''); // 1
    const pagesId = addObject(''); // 2
    const fontRegularId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'); // 3
    const fontBoldId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'); // 4

    const pageIds: number[] = [];
    for (const ops of this.pages) {
      const stream = ops.join('\n');
      const streamLen = Buffer.byteLength(stream, 'latin1');
      const contentId = addObject(`<< /Length ${streamLen} >>\nstream\n${stream}\nendstream`);
      const pageId = addObject(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    }

    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

    const chunks: string[] = ['%PDF-1.4\n%\xFF\xFF\xFF\xFF\n'];
    const offsets: number[] = [0];
    let byteOffset = Buffer.byteLength(chunks[0], 'latin1');

    for (let i = 0; i < objects.length; i += 1) {
      offsets.push(byteOffset);
      const entry = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
      chunks.push(entry);
      byteOffset += Buffer.byteLength(entry, 'latin1');
    }

    const xrefOffset = byteOffset;
    const xrefLines = [`xref\n0 ${objects.length + 1}\n`, '0000000000 65535 f \n'];
    for (let i = 1; i <= objects.length; i += 1) {
      xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    }
    const trailer = `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    chunks.push(xrefLines.join(''), trailer);

    return Buffer.from(chunks.join(''), 'latin1');
  }
}

export function buildSetupForm001Pdf(input: {
  app: SetupApplication;
  profile: BusinessProfile | null;
  assessment: AssessmentRecord | null;
}): { fileName: string; buffer: Buffer } {
  const { app, profile, assessment } = input;
  const p: SetupProposal = app.proposal ?? {
    questions: [],
    executiveSummary: 'Project proposal draft not yet generated.',
    technicalAspect: 'Pending technical specification details.',
    marketingAspect: 'Pending marketing aspect details.',
    managementAspect: 'Pending management and manpower details.',
    financialImpact: 'Pending financial viability details.',
    employmentImpact: 'Pending employment impact details.',
    communityImpact: 'Pending community impact details.',
    wasteDisposalPlan: 'Pending waste management plan.'
  };

  const province = app.province || extractProvince(profile?.address) || 'MIMAROPA';
  const guided = assessment?.answers?.guided;
  const effectiveAmount = app.approvedAmount ?? app.requestedAmount;
  const refundMonths: 36 | 60 = app.refundMonths === 60 ? 60 : 36;
  const refundEst = estimateSetupRefund(
    effectiveAmount,
    profile?.annualRevenueRange,
    guided?.counterpartEquityReady,
    refundMonths
  );
  // Conservative 15% indicative proponent counterpart for LIB summary (freight, site prep, insurance, working capital)
  const indicativeCounterpart = Math.round(effectiveAmount * 0.15);
  const totalProjectCost = effectiveAmount + indicativeCounterpart;

  const possessive = app.businessName.endsWith('s') ? `${app.businessName}'` : `${app.businessName}'s`;
  const projectTitle =
    p.projectTitle?.trim() ||
    `Technology Upgrading of ${possessive} ${guided?.product || app.industry} Production Operations under DOST SETUP 4.0`;

  const doc = new PdfDocBuilder(
    `DOST-MIMAROPA SETUP Form 001 - ${app.businessName} | Prepared ${fmtDate(p.updatedAt || app.updatedAt)}`
  );

  doc.drawOfficialLetterhead(province, 'SETUP FORM 001');

  // PROJECT PROFILE
  doc.drawSectionBanner('PROJECT PROFILE');
  const profileRows: { label: string; value: string }[] = [
    { label: 'Project Title', value: projectTitle },
    { label: 'Name of Firm / Proponent', value: app.businessName },
    {
      label: 'Legal Form & Registration',
      value: `${profile?.registrationType || 'In progress'} | ${profile?.yearsOperating ?? 0} year(s) operating | ${profile?.employeeCount ?? 0} staff (${profile?.filipinoOwned === false ? 'Confirm citizenship' : '100% Filipino-owned'})`
    },
    { label: 'Business / Production Address', value: profile?.address || `${province}, MIMAROPA` },
    { label: 'Contact Person / Designation', value: `${profile?.ownerName || 'Authorized Representative'} (Owner / Proponent)` },
    {
      label: 'Contact Details (Phone / Email)',
      value: [profile?.phone, profile?.email].filter(Boolean).join(' | ') || 'On file with PSTO'
    },
    {
      label: 'SETUP Priority Sector & Phase',
      value: `${app.classification?.businessSector || app.industry} | ${app.programTrack} (Phase ${app.setupPhase ?? 1}) | ${app.approvalTier} Tier`
    },
    { label: 'Total Indicative Project Cost', value: `${fmtPhp(totalProjectCost)} (DOST Request + Indicative 15% Proponent Counterpart)` },
    {
      label: 'Amount Requested (DOST-SETUP)',
      value: `${fmtPhp(app.requestedAmount)} (0% interest, ${app.graceMonths}-mo grace, ${refundMonths} monthly PDCs)`
    }
  ];
  if (app.approvedAmount) {
    profileRows.push({
      label: 'DOST Recommended / Approved iFund',
      value: `${fmtPhp(app.approvedAmount)} (Officer-recorded evaluation figure)`
    });
  }
  doc.drawKeyValueTable(profileRows);

  // I. PROJECT OBJECTIVES & EXECUTIVE SUMMARY
  doc.drawSectionBanner('I. PROJECT OBJECTIVES AND EXECUTIVE SUMMARY');
  doc.drawSubHeading('1.1 Executive Summary');
  doc.drawParagraph(p.executiveSummary);
  const cleanPeriod = (value?: string) => (value || '').trim().replace(/\.+$/, '');
  doc.drawSubHeading('1.2 General and Specific Objectives');
  doc.drawParagraph(
    p.objectives ||
      `General Objective: Upgrade ${possessive} production capability to improve product quality, output volume, and regional market competitiveness.\nSpecific Objectives:\n1. Acquire and install DOST-evaluated equipment addressing ${cleanPeriod(guided?.bottleneck) || 'core production bottlenecks'}.\n2. Standardize batch quality and comply with applicable FDA/LGU/PNS standards.\n3. Increase monthly production throughput to sustain the 0% interest SETUP refund schedule.`
  );

  // II. PROJECT BACKGROUND, TECHNICAL & BUSINESS ASSESSMENT
  doc.drawSectionBanner('II. PROJECT BACKGROUND, TECHNICAL AND BUSINESS ASSESSMENT');
  doc.drawSubHeading('2.1 Company Profile, Management and Administrative Aspect');
  doc.drawParagraph(p.managementAspect);
  doc.drawSubHeading('2.2 Marketing Aspect (Target Market, Outlets, Pricing & Competitors)');
  doc.drawParagraph(p.marketingAspect);
  doc.drawSubHeading('2.3 Technical / Technological Aspect (Current Operations, Bottlenecks & Proposed Intervention)');
  if (guided) {
    doc.drawParagraph(
      `Baseline Operations Summary: Product/Service - ${cleanPeriod(guided.product)}. Current Process - ${cleanPeriod(guided.process)}. Existing Equipment - ${cleanPeriod(guided.equipment) || 'Manual / basic tools'}. Available Power - ${cleanPeriod(guided.availablePower)}. Workspace - ${cleanPeriod(guided.workspace)}.${guided.capacity ? ` Current Capacity - ${guided.capacity.amount} ${guided.capacity.unit} per ${guided.capacity.period}.` : ''}`,
      { size: 8.5, color: MUTED }
    );
  }
  doc.drawParagraph(p.technicalAspect);

  doc.drawSubHeading('2.4 Cost and Specification of S&T Intervention-Related Equipment (Canvassed Leads)');
  const leads = app.canvassingShortlist ?? [];
  if (leads.length) {
    doc.drawTable(
      [
        { title: 'Item / Equipment Model', width: 130 },
        { title: 'Supplier & Origin', width: 120 },
        { title: 'Technical Specifications & Delivery Notes', width: 185 },
        { title: 'Indicative Price', width: 85, align: 'right' }
      ],
      leads.map((lead, idx) => ({
        cells: [
          `${idx + 1}. ${lead.model} (${lead.category})`,
          `${lead.supplier} | ${lead.base}`,
          `${lead.specs} Delivery: ${lead.delivery}`,
          lead.pricePhp.min !== null ? fmtPhp(lead.pricePhp.min) : 'Quote required'
        ]
      }))
    );
  } else {
    doc.drawParagraph(
      'Three (3) competitive formal written quotations from verified suppliers will be attached as Annexes prior to RTEC endorsement.'
    );
  }

  doc.drawSubHeading('2.5 Implementation Schedule of Activities');
  doc.drawParagraph(
    p.scheduleOfActivities ||
      'Month 1: PSTO Technical Needs Assessment (TNA), 3 formal supplier quotations, and RTEC endorsement.\nMonth 2: MOA signing, PDC issuance, and equipment procurement/delivery.\nMonth 3: Site installation, electrical verification, trial runs, and staff training.\nMonths 4-12: Commercial operation under 12-month grace period and quarterly PSTO monitoring.\nMonths 13-48 (or 72): Monthly 0% interest SETUP refund remittance via Post-Dated Checks.'
  );

  doc.drawSubHeading('2.6 Waste Management and Environmental Compliance Plan');
  doc.drawParagraph(p.wasteDisposalPlan);

  // III. FINANCIAL ASPECT, LINE-ITEM BUDGET & REFUND SCHEDULE
  doc.drawSectionBanner('III. FINANCIAL ASPECT, LINE-ITEM BUDGET (LIB) AND REFUND SCHEDULE');
  doc.drawSubHeading('3.1 Financial Viability and Profit Impact');
  doc.drawParagraph(p.financialImpact);

  doc.drawSubHeading('3.2 Project Line-Item Budget (LIB)');
  doc.drawTable(
    [
      { title: 'Particulars / Expenditure Category', width: 235 },
      { title: 'DOST-SETUP', width: 95, align: 'right' },
      { title: 'Proponent', width: 95, align: 'right' },
      { title: 'Total (PhP)', width: 95, align: 'right' }
    ],
    [
      {
        cells: [
          'A. Capital Outlay (CO) - S&T Equipment & Machinery Acquisition',
          fmtPhp(effectiveAmount),
          fmtPhp(0),
          fmtPhp(effectiveAmount)
        ]
      },
      {
        cells: [
          'B. Proponent Counterpart (Site Prep, Freight, Insurance, Utilities & Working Capital - indicative 15%)',
          fmtPhp(0),
          fmtPhp(indicativeCounterpart),
          fmtPhp(indicativeCounterpart)
        ]
      },
      {
        cells: [
          'C. Technical Support / RSTL Testing / Packaging Consultation (Coordinate via PSTO)',
          'As approved',
          'Sample / fees',
          'To confirm'
        ]
      },
      {
        cells: [
          'TOTAL INDICATIVE PROJECT COST',
          fmtPhp(effectiveAmount),
          fmtPhp(indicativeCounterpart),
          fmtPhp(totalProjectCost)
        ],
        bold: true,
        highlight: true
      }
    ]
  );
  if (p.lineItemBudget) {
    doc.drawParagraph(`LIB Details: ${p.lineItemBudget}`, { size: 8.5 });
  }
  if (p.proponentCounterpart) {
    doc.drawParagraph(`Proponent Counterpart Notes: ${p.proponentCounterpart}`, { size: 8.5 });
  }

  doc.drawSubHeading('3.3 Proposed Refund Schedule (0% Interest Innovation System Support)');
  const totalYears = refundMonths / 12;
  const monthlyRefund = refundEst.monthlyRefund36;
  const refundRows: { cells: string[]; bold?: boolean; highlight?: boolean }[] = [
    {
      cells: ['Grace Period (Months 1-12)', '12 months', fmtPhp(0), fmtPhp(0)]
    }
  ];
  let remaining = effectiveAmount;
  for (let yr = 1; yr <= totalYears; yr += 1) {
    const annual = yr === totalYears ? remaining : Math.min(remaining, monthlyRefund * 12);
    remaining = Math.max(0, remaining - annual);
    refundRows.push({
      cells: [
        `Refund Year ${yr} (Months ${12 + (yr - 1) * 12 + 1}-${12 + yr * 12})`,
        '12 Monthly PDCs',
        fmtPhp(Math.round(annual / 12)),
        fmtPhp(annual)
      ]
    });
  }
  refundRows.push({
    cells: ['TOTAL REFUNDABLE PRINCIPAL (0% INTEREST)', `${refundMonths} Monthly PDCs`, '-', fmtPhp(effectiveAmount)],
    bold: true,
    highlight: true
  });
  doc.drawTable(
    [
      { title: 'Repayment Period', width: 205 },
      { title: 'Payment Instrument', width: 115 },
      { title: 'Est. Monthly', width: 100, align: 'right' },
      { title: 'Annual Total', width: 100, align: 'right' }
    ],
    refundRows
  );
  if (p.repaymentScheme) {
    doc.drawParagraph(p.repaymentScheme, { size: 8.5 });
  }

  // IV. SOCIO-ECONOMIC IMPACT
  doc.drawSectionBanner('IV. SOCIO-ECONOMIC IMPACT (EMPLOYMENT AND COMMUNITY)');
  doc.drawSubHeading('4.1 Employment Impact');
  doc.drawParagraph(p.employmentImpact);
  doc.drawSubHeading('4.2 Community and Local Supply Chain Impact');
  doc.drawParagraph(p.communityImpact);

  // V. DOCUMENTARY CHECKLIST ANNEXES
  doc.drawSectionBanner('V. REQUIRED DOST SETUP DOCUMENTARY ANNEXES');
  doc.drawTable(
    [
      { title: 'Stage', width: 70 },
      { title: 'Documentary Requirement', width: 250 },
      { title: 'Status', width: 80 },
      { title: 'Reference / Uploaded File', width: 120 }
    ],
    app.documents.map((d) => ({
      cells: [
        d.stage,
        d.label,
        d.status === 'verified'
          ? 'Verified'
          : d.status === 'submitted'
            ? 'Submitted'
            : d.status === 'not-applicable'
              ? 'N/A'
              : 'Pending',
        d.fileName || d.reference || '-'
      ]
    }))
  );

  // VI. CERTIFICATION & ENDORSEMENT (keep banner, certification text, and signatory boxes together)
  doc.ensureSpace(230);
  doc.drawSectionBanner('VI. CERTIFICATION, SUBMISSION AND DOST ENDORSEMENT');
  doc.drawParagraph(
    'I hereby certify that the information contained in this SETUP Project Proposal and its supporting annexes is true and accurate to the best of my knowledge, and that our enterprise commits to comply with DOST SETUP 4.0 evaluation, monitoring, and 0% interest refund guidelines upon approval.',
    { size: 8.3, color: MUTED }
  );
  doc.drawSignatoryBlock({
    proponentName: profile?.ownerName || 'Authorized Representative',
    businessName: app.businessName,
    province
  });

  const slug = app.businessName
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'MSME';
  return {
    fileName: `DOST-SETUP-Form-001-${slug}.pdf`,
    buffer: doc.toBuffer()
  };
}
