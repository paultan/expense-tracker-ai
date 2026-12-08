/**
 * Serverless share links. The report travels inside the URL *fragment* (#…), which browsers
 * never send to a server, so a link works wherever the app is hosted without uploading data.
 *
 * Token = one mode char + base64url body:
 *   'z' deflate-raw(JSON)                       – compact, readable by anyone with the link
 *   'j' JSON                                    – fallback where CompressionStream is missing
 *   'e' salt(16) ‖ iv(12) ‖ AES-GCM(flag ‖ body) – passphrase-protected (PBKDF2-SHA-256)
 */
import type { ReportModel } from './types';

export interface SharePayload {
  v: 1;
  report: ReportModel;
  createdAt: string;
  expiresAt: string | null;
  note?: string;
}

export type ShareErrorCode = 'needs-passphrase' | 'bad-passphrase' | 'corrupt' | 'unsupported';

export class ShareError extends Error {
  constructor(
    readonly code: ShareErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ShareError';
  }
}

type Bytes = Uint8Array<ArrayBuffer>;
const PBKDF2_ITERATIONS = 210_000;

export function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(s: string): Bytes {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const canCompress = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

async function transform(data: Bytes, stream: CompressionStream | DecompressionStream): Promise<Bytes> {
  return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());
}

async function deriveKey(passphrase: string, salt: Bytes): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** Serialises (and optionally encrypts) a payload into a URL-safe token. */
export async function encodeShare(payload: SharePayload, passphrase?: string): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(payload));
  const compressed = canCompress() ? await transform(json, new CompressionStream('deflate-raw')) : null;
  if (!passphrase) return compressed ? 'z' + toBase64Url(compressed) : 'j' + toBase64Url(json);

  const body = compressed ?? json;
  const plain = new Uint8Array(body.length + 1);
  plain[0] = compressed ? 1 : 0;
  plain.set(body, 1);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await deriveKey(passphrase, salt), plain));
  const out = new Uint8Array(28 + cipher.length);
  out.set(salt, 0);
  out.set(iv, 16);
  out.set(cipher, 28);
  return 'e' + toBase64Url(out);
}

export function isEncryptedToken(token: string): boolean {
  return token.startsWith('e');
}

function parsePayload(bytes: Bytes): SharePayload {
  try {
    const p = JSON.parse(new TextDecoder().decode(bytes));
    if (p?.v !== 1 || !p.report || !Array.isArray(p.report.sections)) throw new Error('shape');
    return p as SharePayload;
  } catch {
    throw new ShareError('corrupt', 'This link is incomplete or damaged.');
  }
}

async function inflate(bytes: Bytes): Promise<Bytes> {
  if (!canCompress()) throw new ShareError('unsupported', 'This browser cannot open compressed share links.');
  try {
    return await transform(bytes, new DecompressionStream('deflate-raw'));
  } catch {
    throw new ShareError('corrupt', 'This link is incomplete or damaged.');
  }
}

export async function decodeShare(token: string, passphrase?: string): Promise<SharePayload> {
  const mode = token[0];
  let body: Bytes;
  try {
    body = fromBase64Url(token.slice(1));
  } catch {
    throw new ShareError('corrupt', 'This link is incomplete or damaged.');
  }
  if (mode === 'j') return parsePayload(body);
  if (mode === 'z') return parsePayload(await inflate(body));
  if (mode !== 'e') throw new ShareError('corrupt', 'This link is not a shared report.');

  if (!passphrase) throw new ShareError('needs-passphrase', 'This report is protected with a passphrase.');
  if (body.length < 29) throw new ShareError('corrupt', 'This link is incomplete or damaged.');
  let plain: Bytes;
  try {
    const key = await deriveKey(passphrase, body.slice(0, 16));
    plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: body.slice(16, 28) }, key, body.slice(28)));
  } catch {
    throw new ShareError('bad-passphrase', 'That passphrase is not correct.');
  }
  const inner = plain.slice(1);
  return parsePayload(plain[0] === 1 ? await inflate(inner) : inner);
}

export function isExpired(payload: Pick<SharePayload, 'expiresAt'>, now = new Date()): boolean {
  return payload.expiresAt !== null && new Date(payload.expiresAt) <= now;
}

export function shareUrl(origin: string, token: string): string {
  return `${origin}/share#${token}`;
}
