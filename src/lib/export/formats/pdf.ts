import { CATEGORY_META } from '@/lib/categories';
import { formatCurrency, formatDate } from '@/lib/format';
import { describeRange } from '../presets';
import { describeCategories } from '../select';
import { hexToRgb, PdfDocument, type PdfPage } from '../pdf/writer';
import type { Exporter, ExportDataset } from '../types';

const INK = hexToRgb('#0f172a');
const MUTED = hexToRgb('#64748b');
const FAINT = hexToRgb('#94a3b8');
const RULE = hexToRgb('#e2e8f0');
const ZEBRA = hexToRgb('#f8fafc');
const HEAD = hexToRgb('#f1f5f9');
const BRAND = hexToRgb('#2370cd');

const MARGIN = 48;
const FOOTER_SPACE = 36;
const ROW_H = 18;
const HEAD_H = 20;

function formatGenerated(d: Date): string {
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export async function renderPdfReport(ds: ExportDataset): Promise<Blob> {
  const { rows, summary, criteria, generatedAt } = ds;
  const rangeLabel = describeRange(criteria.startDate, criteria.endDate);
  const doc = new PdfDocument({ title: 'Expense Report', subject: rangeLabel, creator: 'Expense Tracker' });
  const { width: W, height: H } = doc.pageSize;
  const left = MARGIN;
  const right = W - MARGIN;
  const contentW = right - left;
  const bottomLimit = H - MARGIN - FOOTER_SPACE;

  let page: PdfPage = doc.addPage();
  let y = MARGIN;

  const ensureSpace = (needed: number, onNewPage?: () => void) => {
    if (y + needed <= bottomLimit) return;
    page = doc.addPage();
    y = MARGIN;
    onNewPage?.();
  };

  const sectionTitle = (title: string) => {
    page.text(title, left, y + 11, { size: 11, bold: true, color: INK });
    y += 22;
  };

  // ── Header ──────────────────────────────────────────────────────────────
  page.fillRect(0, 0, W, 5, BRAND);
  page.text('Expense Report', left, y + 18, { size: 20, bold: true, color: INK });
  page.text(`Generated ${formatGenerated(generatedAt)}`, right, y + 18, { size: 8.5, color: MUTED, align: 'right' });
  y += 36;
  page.text(`${rangeLabel}  ·  ${describeCategories(criteria.categories)}`, left, y, { size: 10, color: MUTED, maxWidth: contentW });
  y += 24;

  // ── Summary tiles ───────────────────────────────────────────────────────
  // The activity tile shows its date span on two smaller lines so full dates always fit.
  const span: string[] =
    summary.firstDate && summary.lastDate
      ? summary.firstDate === summary.lastDate
        ? [formatDate(summary.firstDate)]
        : [`${formatDate(summary.firstDate)} –`, formatDate(summary.lastDate)]
      : ['—'];
  const tiles: [string, string[]][] = [
    ['RECORDS', [summary.count.toLocaleString('en-US')]],
    ['TOTAL SPENT', [formatCurrency(summary.total)]],
    ['AVERAGE', [formatCurrency(summary.average)]],
    ['ACTIVITY', span],
  ];
  const gap = 10;
  const tileW = (contentW - gap * (tiles.length - 1)) / tiles.length;
  tiles.forEach(([label, lines], i) => {
    const x = left + i * (tileW + gap);
    page.fillRect(x, y, tileW, 50, ZEBRA);
    page.strokeRect(x, y, tileW, 50, RULE);
    page.text(label, x + 10, y + 16, { size: 7.5, bold: true, color: MUTED });
    if (i === 3) {
      lines.forEach((line, j) => page.text(line, x + 10, y + 30 + j * 11, { size: 9, color: INK, maxWidth: tileW - 20 }));
    } else {
      page.text(lines[0], x + 10, y + 36, { size: 14, bold: true, color: INK, maxWidth: tileW - 20 });
    }
  });
  y += 50 + 28;

  // ── Category breakdown ──────────────────────────────────────────────────
  sectionTitle('Spending by category');
  const barX = left + 300;
  const barW = contentW - 300 - 50;
  page.fillRect(left, y, contentW, HEAD_H, HEAD);
  page.text('CATEGORY', left + 8, y + 13, { size: 7.5, bold: true, color: MUTED });
  page.text('RECORDS', left + 190, y + 13, { size: 7.5, bold: true, color: MUTED, align: 'right' });
  page.text('TOTAL', left + 280, y + 13, { size: 7.5, bold: true, color: MUTED, align: 'right' });
  page.text('SHARE', right - 8, y + 13, { size: 7.5, bold: true, color: MUTED, align: 'right' });
  y += HEAD_H;
  for (const c of summary.byCategory) {
    page.fillRect(left + 8, y + 5, 8, 8, hexToRgb(CATEGORY_META[c.category].color));
    page.text(c.category, left + 22, y + 12.5, { size: 9, color: INK });
    page.text(String(c.count), left + 190, y + 12.5, { size: 9, color: INK, align: 'right' });
    page.text(formatCurrency(c.total), left + 280, y + 12.5, { size: 9, color: INK, align: 'right' });
    page.fillRect(barX, y + 6, barW, 6, HEAD);
    page.fillRect(barX, y + 6, Math.max(barW * c.share, 1), 6, hexToRgb(CATEGORY_META[c.category].color));
    page.text(`${(c.share * 100).toFixed(1)}%`, right - 8, y + 12.5, { size: 9, color: INK, align: 'right' });
    y += ROW_H;
    page.line(left, y, right, y, RULE, 0.5);
  }
  y += 28;

  // ── Transactions ────────────────────────────────────────────────────────
  const col = { date: left + 8, category: left + 86, description: left + 186, amount: right - 8 };
  const descriptionW = col.amount - 90 - col.description;
  const drawTableHead = () => {
    page.fillRect(left, y, contentW, HEAD_H, HEAD);
    page.text('DATE', col.date, y + 13, { size: 7.5, bold: true, color: MUTED });
    page.text('CATEGORY', col.category, y + 13, { size: 7.5, bold: true, color: MUTED });
    page.text('DESCRIPTION', col.description, y + 13, { size: 7.5, bold: true, color: MUTED });
    page.text('AMOUNT', col.amount, y + 13, { size: 7.5, bold: true, color: MUTED, align: 'right' });
    y += HEAD_H;
  };

  ensureSpace(22 + HEAD_H + ROW_H * 3);
  sectionTitle('Transactions');
  drawTableHead();
  rows.forEach((e, i) => {
    ensureSpace(ROW_H, drawTableHead);
    if (i % 2 === 1) page.fillRect(left, y, contentW, ROW_H, ZEBRA);
    page.text(formatDate(e.date), col.date, y + 12.5, { size: 8.5, color: INK });
    page.text(e.category, col.category, y + 12.5, { size: 8.5, color: INK });
    page.text(e.description, col.description, y + 12.5, { size: 8.5, color: INK, maxWidth: descriptionW });
    page.text(formatCurrency(e.amount), col.amount, y + 12.5, { size: 8.5, color: INK, align: 'right' });
    y += ROW_H;
  });
  ensureSpace(ROW_H + 4);
  page.line(left, y, right, y, INK, 0.75);
  page.text(`Total (${summary.count.toLocaleString('en-US')} ${summary.count === 1 ? 'record' : 'records'})`, col.date, y + 14, {
    size: 9,
    bold: true,
    color: INK,
  });
  page.text(formatCurrency(summary.total), col.amount, y + 14, { size: 9, bold: true, color: INK, align: 'right' });

  // ── Footers (need the final page count) ─────────────────────────────────
  const footerTop = H - MARGIN - 8;
  doc.pages.forEach((p, i) => {
    p.line(left, footerTop, right, footerTop, RULE, 0.5);
    p.text(`Expense Report  ·  ${rangeLabel}`, left, footerTop + 14, { size: 7.5, color: FAINT, maxWidth: contentW - 80 });
    p.text(`Page ${i + 1} of ${doc.pages.length}`, right, footerTop + 14, { size: 7.5, color: FAINT, align: 'right' });
  });

  return doc.toBlob({ createdAt: generatedAt });
}

export const pdfExporter: Exporter = {
  format: 'pdf',
  label: 'PDF',
  description: 'Formatted report to print or share',
  extension: 'pdf',
  mimeType: 'application/pdf',
  build: renderPdfReport,
};
