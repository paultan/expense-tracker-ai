'use client';

import { useMemo } from 'react';
import { Download } from 'lucide-react';
import { encodeQr, qrToSvgPath } from '@/lib/cloud/qr';

/** Longer links still encode, but phone cameras struggle with very dense codes. */
export const QR_MAX_CHARS = 1600;

export function QrCode({ value, fileName = 'share-qr' }: { value: string; fileName?: string }) {
  const qr = useMemo(() => {
    if (value.length > QR_MAX_CHARS) return null;
    try {
      return encodeQr(value, value.length > 600 ? 'L' : 'M');
    } catch {
      return null;
    }
  }, [value]);

  if (!qr) {
    return (
      <div className="flex h-48 w-48 items-center justify-center rounded-2xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
        This link is too long for a reliable QR code. Share a summary template, or send the link instead.
      </div>
    );
  }

  const dim = qr.size + 8;
  // Dense codes need more screen pixels per module for phone cameras to read them.
  const px = Math.min(300, Math.max(192, Math.round(dim * 2.4)));
  const downloadPng = () => {
    const scale = 10;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = dim * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#0f172a';
    qr.modules.forEach((row, y) => row.forEach((dark, x) => dark && ctx.fillRect((x + 4) * scale, (y + 4) * scale, scale, scale)));
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement('a'), { href: url, download: `${fileName}.png` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  };

  return (
    <figure className="flex flex-col items-center gap-2">
      <svg
        viewBox={`0 0 ${dim} ${dim}`}
        shapeRendering="crispEdges"
        width={px}
        height={px}
        className="rounded-2xl border border-slate-200 bg-white"
        role="img"
        aria-label="QR code for the share link"
        data-qr-version={qr.version}
      >
        <rect width="100%" height="100%" fill="#fff" />
        <path d={qrToSvgPath(qr)} fill="#0f172a" />
      </svg>
      <figcaption className="flex items-center gap-2 text-xs text-slate-500">
        Version {qr.version}-{qr.ecc}
        <button type="button" onClick={downloadPng} className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline">
          <Download className="h-3 w-3" aria-hidden /> PNG
        </button>
      </figcaption>
    </figure>
  );
}
