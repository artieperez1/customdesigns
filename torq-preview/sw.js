// Serves the encrypted preview: looks a path up in the encrypted manifest, fetches the blob, decrypts it here.
const BASE = '/customdesigns/torq-preview', SALT = '8e2adffe4ef5e4223d2d22957c784283';
let state;
const db = () => new Promise((ok, no) => { const r = indexedDB.open('torq-preview', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const getKey = async () => { const d = await db(); return new Promise((ok, no) => { const r = d.transaction('k').objectStore('k').get(SALT); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).finally(() => d.close()); };
async function open(key, buf) {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12));
  return new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
async function blob(name, cache) { const r = await fetch(`${BASE}/data/${name}`, { cache }); if (!r.ok) throw new Error(`${name} ${r.status}`); return r.arrayBuffer(); }
async function load() {
  const key = await getKey(); if (!key) return null;
  return { key, files: JSON.parse(new TextDecoder().decode(await open(key, await blob('manifest.bin', 'no-cache')))) };
}
const ready = fresh => { if (!state || fresh) { state = load(); state.catch(() => { state = null; }).then(s => { if (!s) state = null; }); } return state; };
async function serve(req, url) {
  let s; try { s = await ready(req.mode === 'navigate'); } catch { return fetch(req); }
  if (!s) return fetch(req);
  let p = decodeURIComponent(url.pathname); if (p === BASE || p.startsWith(BASE + '/')) p = p.slice(BASE.length) || '/';
  let hit = s.files[p] || s.files[p.replace(/\/?$/, '/index.html')], status = 200;
  if (!hit && req.mode === 'navigate') { hit = s.files['/404.html']; status = 404; }
  if (!hit) return url.pathname.startsWith(BASE + '/') ? new Response('Not found', { status: 404 }) : fetch(req);
  return new Response(await open(s.key, await blob(hit[0], 'force-cache')), { status, headers: { 'Content-Type': hit[1], 'Cache-Control': 'no-store' } });
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith(BASE + '/data/') || url.pathname === BASE + '/sw.js') return;
  e.respondWith(serve(e.request, url));
});
