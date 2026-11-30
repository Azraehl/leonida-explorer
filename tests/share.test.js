import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeShare, decodeShare, readShareFromHash, buildShareUrl } from '../js/share.js';
import { createPin } from '../js/pin.js';

const pin = createPin({
  x: 10, y: 20, hint: 'Look up 🌴', category: 'vehicle', locationType: 'Garage',
  title: 'Neon coupe', details: 'Behind the shutter', howTo: '', notes: 'my secret',
});

async function rawJson(payload) {
  const b64 = payload.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(stream).text();
}

test('round trip produces a received pin with the same shared content', async () => {
  const payload = await encodeShare({ ...pin, status: 'completed' });
  assert.match(payload, /^[A-Za-z0-9_-]+$/);
  const r = await decodeShare(payload);
  assert.equal(r.id, pin.id);
  assert.equal(r.title, 'Neon coupe');
  assert.equal(r.hint, 'Look up 🌴');
  assert.deepEqual(r.area0, pin.area0);
  assert.equal(r.origin, 'received');
  assert.equal(r.status, 'none');
  assert.equal(r.notes, '');
  assert.equal(r.revealLevel, 0);
});

test('payload never contains private notes or status', async () => {
  const json = await rawJson(await encodeShare({ ...pin, status: 'completed' }));
  assert.ok(!json.includes('my secret'));
  assert.ok(!json.includes('completed'));
});

test('corrupted payloads are rejected', async () => {
  await assert.rejects(decodeShare('not-a-real-payload'));
  await assert.rejects(decodeShare(''));
});

test('readShareFromHash and buildShareUrl', () => {
  assert.equal(readShareFromHash('#share=abc_-1'), 'abc_-1');
  assert.equal(readShareFromHash(''), null);
  assert.equal(readShareFromHash('#other'), null);
  assert.equal(readShareFromHash(undefined), null);
  assert.equal(buildShareUrl('https://x.io/map/', 'abc'), 'https://x.io/map/#share=abc');
});
