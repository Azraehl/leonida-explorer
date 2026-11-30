import { toShareable, fromShared } from './pin.js';

function toBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function pipeBytes(bytes, transform) {
  const stream = new Blob([bytes]).stream().pipeThrough(transform);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Object → compressed, URL-safe text. */
async function pack(obj) {
  const json = new TextEncoder().encode(JSON.stringify(obj));
  return toBase64Url(await pipeBytes(json, new CompressionStream('deflate-raw')));
}

/** Compressed, URL-safe text → object. Rejects on any malformed input. */
async function unpack(payload) {
  const bytes = await pipeBytes(fromBase64Url(payload), new DecompressionStream('deflate-raw'));
  return JSON.parse(new TextDecoder().decode(bytes));
}

const readHash = (hash, key) => (typeof hash === 'string' && hash.startsWith(`#${key}=`) ? hash.slice(key.length + 2) : null);

/** Pin → URL-safe payload. Only SHAREABLE_FIELDS are included. */
export const encodeShare = (pin) => pack(toShareable(pin));

/** Payload → received pin (level 0, no status/notes). Rejects on any malformed input. */
export const decodeShare = async (payload) => fromShared(await unpack(payload));

export const readShareFromHash = (hash) => readHash(hash, 'share');
export const buildShareUrl = (base, payload) => `${base}#share=${payload}`;

/** Progress card (see friends.js toCard) → URL-safe payload, and back (unchecked: use fromCard). */
export const encodeCard = (card) => pack(card);
export const decodeCard = (payload) => unpack(payload);
export const readCardFromHash = (hash) => readHash(hash, 'card');
export const buildCardUrl = (base, payload) => `${base}#card=${payload}`;
