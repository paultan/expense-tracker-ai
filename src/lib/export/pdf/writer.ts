/**
 * A deliberately small PDF 1.4 writer: Letter pages, the two standard Helvetica
 * faces (no font embedding), text, lines and filled rectangles. Coordinates are
 * top-left based (y grows downwards) and converted to PDF space internally.
 */

export type Rgb = readonly [number, number, number];

export function hexToRgb(hex: string): Rgb {
  const v = parseInt(hex.replace('#', ''), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

export const PAGE_LETTER = { width: 612, height: 792 } as const;

// Advance widths (1/1000 em) for character codes 32–126, from the standard 14 font AFMs.
// prettier-ignore
const HELVETICA = [
  278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,
  556,556,556,556,556,556,556,556,556,556,
  278,278,584,584,584,556,1015,
  667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,
  278,278,278,469,556,333,
  556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,
  334,260,334,584,
];
// prettier-ignore
const HELVETICA_BOLD = [
  278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,
  556,556,556,556,556,556,556,556,556,556,
  333,333,584,584,584,611,975,
  722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,
  333,278,333,584,556,333,
  556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,
  389,280,389,584,
];
const WIDE_CODES: Record<number, number> = { 0x85: 1000, 0x95: 350, 0x96: 556, 0x97: 1000, 0xb7: 278 };

// Unicode code points that WinAnsiEncoding places in the 0x80–0x9F range.
const WIN_ANSI_EXTRAS: Record<number, number> = {
  0x20ac: 0x80, 0x201a: 0x82, 0x0192: 0x83, 0x201e: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87,
  0x02c6: 0x88, 0x2030: 0x89, 0x0160: 0x8a, 0x2039: 0x8b, 0x0152: 0x8c, 0x017d: 0x8e, 0x2018: 0x91,
  0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02dc: 0x98,
  0x2122: 0x99, 0x0161: 0x9a, 0x203a: 0x9b, 0x0153: 0x9c, 0x017e: 0x9e, 0x0178: 0x9f,
};

/** Maps text to WinAnsi byte codes. Characters the standard fonts cannot show become '?'. */
export function toWinAnsi(text: string): number[] {
  const out: number[] = [];
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    if (cp === 9 || cp === 10 || cp === 13) out.push(32);
    else if ((cp >= 32 && cp <= 126) || (cp >= 160 && cp <= 255)) out.push(cp);
    else out.push(WIN_ANSI_EXTRAS[cp] ?? 63);
  }
  return out;
}

function codeWidth(code: number, bold: boolean): number {
  if (code >= 32 && code <= 126) return (bold ? HELVETICA_BOLD : HELVETICA)[code - 32];
  return WIDE_CODES[code] ?? 556;
}

export function measureText(text: string, size: number, bold = false): number {
  return (toWinAnsi(text).reduce((w, c) => w + codeWidth(c, bold), 0) / 1000) * size;
}

/** Shortens text with a trailing ellipsis so it fits within maxWidth points. */
export function fitText(text: string, maxWidth: number, size: number, bold = false): string {
  if (measureText(text, size, bold) <= maxWidth) return text;
  const ellipsis = '…';
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measureText(text.slice(0, mid).trimEnd() + ellipsis, size, bold) <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return lo === 0 ? '' : text.slice(0, lo).trimEnd() + ellipsis;
}

function pdfString(text: string): string {
  let s = '(';
  for (const c of toWinAnsi(text)) {
    if (c === 0x28 || c === 0x29 || c === 0x5c) s += '\\' + String.fromCharCode(c);
    else if (c > 126) s += '\\' + c.toString(8).padStart(3, '0');
    else s += String.fromCharCode(c);
  }
  return s + ')';
}

const num = (n: number) => (Math.round(n * 100) / 100).toString();
const color = (c: Rgb) => c.map(num).join(' ');

export interface TextOptions {
  size?: number;
  bold?: boolean;
  color?: Rgb;
  align?: 'left' | 'right' | 'center';
  /** Truncate with an ellipsis to fit. */
  maxWidth?: number;
}

export class PdfPage {
  readonly ops: string[] = [];

  constructor(
    readonly width: number,
    readonly height: number,
  ) {}

  fillRect(x: number, top: number, w: number, h: number, fill: Rgb): void {
    this.ops.push(`${color(fill)} rg ${num(x)} ${num(this.height - top - h)} ${num(w)} ${num(h)} re f`);
  }

  strokeRect(x: number, top: number, w: number, h: number, stroke: Rgb, lineWidth = 0.75): void {
    this.ops.push(`${color(stroke)} RG ${num(lineWidth)} w ${num(x)} ${num(this.height - top - h)} ${num(w)} ${num(h)} re S`);
  }

  line(x1: number, top1: number, x2: number, top2: number, stroke: Rgb, lineWidth = 0.75): void {
    this.ops.push(
      `${color(stroke)} RG ${num(lineWidth)} w ${num(x1)} ${num(this.height - top1)} m ${num(x2)} ${num(this.height - top2)} l S`,
    );
  }

  /** Draws a single line of text; `baseline` is measured from the top of the page. */
  text(value: string, x: number, baseline: number, opts: TextOptions = {}): void {
    const { size = 10, bold = false, color: fill = [0, 0, 0], align = 'left', maxWidth } = opts;
    const str = maxWidth !== undefined ? fitText(value, maxWidth, size, bold) : value;
    if (!str) return;
    const w = align === 'left' ? 0 : measureText(str, size, bold);
    const tx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    this.ops.push(
      `BT /${bold ? 'F2' : 'F1'} ${num(size)} Tf ${color(fill)} rg ${num(tx)} ${num(this.height - baseline)} Td ${pdfString(str)} Tj ET`,
    );
  }
}

export interface PdfInfo {
  title?: string;
  subject?: string;
  creator?: string;
}

type Bytes = Uint8Array<ArrayBuffer>;

function ascii(s: string): Bytes {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff;
  return out;
}

async function deflate(data: Bytes): Promise<Bytes | null> {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    // 'deflate' is zlib-wrapped, which is exactly what PDF's FlateDecode expects.
    const stream = new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    return null;
  }
}

function pdfDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `D:${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

export class PdfDocument {
  private readonly _pages: PdfPage[] = [];

  constructor(
    private readonly info: PdfInfo = {},
    readonly pageSize: { width: number; height: number } = PAGE_LETTER,
  ) {}

  get pages(): readonly PdfPage[] {
    return this._pages;
  }

  addPage(): PdfPage {
    const page = new PdfPage(this.pageSize.width, this.pageSize.height);
    this._pages.push(page);
    return page;
  }

  async toBytes({ compress = true, createdAt = new Date() }: { compress?: boolean; createdAt?: Date } = {}): Promise<Bytes> {
    if (this._pages.length === 0) this.addPage();

    // Fixed objects: 1 catalog, 2 page tree, 3/4 fonts, 5 info; then a page + content pair per page.
    const pageId = (i: number) => 6 + i * 2;
    const objects: (string | Bytes[])[] = [];
    objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objects[2] = `<< /Type /Pages /Kids [${this._pages.map((_, i) => `${pageId(i)} 0 R`).join(' ')}] /Count ${this._pages.length} >>`;
    objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    const infoEntries = [
      this.info.title && `/Title ${pdfString(this.info.title)}`,
      this.info.subject && `/Subject ${pdfString(this.info.subject)}`,
      this.info.creator && `/Creator ${pdfString(this.info.creator)}`,
      `/Producer ${pdfString('Expense Tracker')}`,
      `/CreationDate ${pdfString(pdfDate(createdAt))}`,
    ].filter(Boolean);
    objects[5] = `<< ${infoEntries.join(' ')} >>`;

    for (let i = 0; i < this._pages.length; i++) {
      const page = this._pages[i];
      const id = pageId(i);
      objects[id] =
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(page.width)} ${num(page.height)}] ` +
        `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${id + 1} 0 R >>`;
      const raw = ascii(page.ops.join('\n'));
      const packed = compress ? await deflate(raw) : null;
      const data = packed ?? raw;
      objects[id + 1] = [
        ascii(`<< /Length ${data.length}${packed ? ' /Filter /FlateDecode' : ''} >>\nstream\n`),
        data,
        ascii('\nendstream'),
      ];
    }

    const chunks: Bytes[] = [];
    const offsets: number[] = [];
    let offset = 0;
    const push = (b: Bytes) => {
      chunks.push(b);
      offset += b.length;
    };

    push(ascii('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'));
    for (let id = 1; id < objects.length; id++) {
      offsets[id] = offset;
      push(ascii(`${id} 0 obj\n`));
      const body = objects[id];
      if (typeof body === 'string') push(ascii(body));
      else body.forEach(push);
      push(ascii('\nendobj\n'));
    }

    const xrefAt = offset;
    let xref = `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
    for (let id = 1; id < objects.length; id++) xref += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
    push(ascii(xref));
    push(ascii(`trailer\n<< /Size ${objects.length} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`));

    const out = new Uint8Array(offset);
    let at = 0;
    for (const c of chunks) {
      out.set(c, at);
      at += c.length;
    }
    return out;
  }

  async toBlob(options?: { compress?: boolean; createdAt?: Date }): Promise<Blob> {
    return new Blob([await this.toBytes(options)], { type: 'application/pdf' });
  }
}
