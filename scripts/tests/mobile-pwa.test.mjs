import { readFileSync } from 'node:fs';

import vm from 'node:vm';

import test from 'node:test';

import assert from 'node:assert/strict';

const source = readFileSync(new URL('../../frontend/public/sw.js', import.meta.url), 'utf8');

function harness() {

  const handlers = {}, deleted = [], cached = [], network = [];

  const offline = { publicOfflinePage: true };

  const caches = {

    open: async () => ({ addAll: async (urls) => cached.push(...urls) }),

    keys: async () => ['khub-offline-v0', 'khub-offline-v1', 'khub-offline-v2', 'khub-offline-v3', 'khub-offline-v4', 'other-app'],

    delete: async (key) => deleted.push(key),

    match: async (key) => key === '/offline.html' ? offline : undefined,

  };

  vm.runInNewContext(source, {

    URL, caches,

    self: { location: { origin: 'https://khub.example' }, clients: { claim: async () => {} }, addEventListener: (type, fn) => handlers[type] = fn },

    fetch: async (request) => { network.push(request.url); throw new Error('offline'); },

  });

  return { handlers, cached, deleted, network, offline };

}

test('offline installation stores only public offline page and brand icons', async () => {

  const h = harness(); let done;

  h.handlers.install({ waitUntil: (promise) => done = promise }); await done;

  assert.deepEqual(h.cached.sort(), ['/favicon.ico?v=khub-1', '/icons/icon-192.png', '/icons/icon-512.png', '/offline.html']);

});

test('private API, uploads, POST operations and external requests are never intercepted', () => {

  const h = harness();

  for (const [path, method] of [['/api/payroll', 'GET'], ['/api/auth/me', 'GET'], ['/api', 'GET'], ['/api/attendance', 'POST'], ['/upload', 'POST'], ['https://outside.example/file', 'GET']]) {

    let intercepted = false;

    h.handlers.fetch({ request: { url: new URL(path, 'https://khub.example').href, method, mode: 'navigate' }, respondWith: () => intercepted = true });

    assert.equal(intercepted, false, path);

  }

});

test('lost network on private page returns public reconnect page without caching private response', async () => {

  const h = harness(); let response;

  h.handlers.fetch({ request: { url: 'https://khub.example/payroll', method: 'GET', mode: 'navigate' }, respondWith: (promise) => response = promise });

  assert.equal(await response, h.offline);

  assert.equal(h.cached.length, 0);

});

test('updates only remove the applications own old offline caches', async () => {

  const h = harness(); let done;

  h.handlers.activate({ waitUntil: (promise) => done = promise }); await done;

  assert.deepEqual(h.deleted, ['khub-offline-v0', 'khub-offline-v1', 'khub-offline-v2', 'khub-offline-v3', 'khub-offline-v4']);

});

test('manifest icons are valid PNGs matching their declared install dimensions', () => {

  const root = new URL('../../frontend/public/', import.meta.url);

  const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', root), 'utf8'));

  assert.equal(manifest.display, 'standalone');

  assert.equal(manifest.scope, '/');

  assert.equal(manifest.start_url, '/app');

  for (const icon of manifest.icons) {

    const png = readFileSync(new URL(icon.src.slice(1), root));

    assert.equal(png.subarray(1, 4).toString(), 'PNG');

    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes);

  }

});


test('KHub tab and offline page use the versioned multi-size favicon', () => {
  const ico = readFileSync(new URL('../../frontend/public/favicon.ico', import.meta.url));
  assert.equal(ico.readUInt32LE(0), 65536);
  const sizes = Array.from({length: ico.readUInt16LE(4)}, (_, i) => ico[6 + i * 16]);
  for (const size of [16, 20, 24, 32, 48, 64]) assert.ok(sizes.includes(size));
  for (const path of ['index.html', 'public/offline.html']) {
    const html = readFileSync(new URL('../../frontend/' + path, import.meta.url), 'utf8');
    assert.ok(html.includes('href="/favicon.ico?v=khub-1"'));
  }
});
