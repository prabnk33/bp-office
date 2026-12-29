// The program's own files are kept on the computer, so it opens at once. Never a paper, a price or a name: those come from the sheet.
const V = 'e5f54e2c89', BOX = 'bpo-' + V, TITLE = '<title>BreezePoint</title>', PAGE = './index.html';
const CORE = [PAGE, './app.js?v=' + V, './app.css?v=' + V, './win.html', './engine.js?v=67f799c2', './calc.js?v=bb758779', './manifest.json', './lib/jspdf.umd.min.js', './lib/jspdf.plugin.autotable.min.js', './lib/jszip.min.js', './lib/pdf.min.js', './lib/pdf.worker.min.js', './icons/icon-192.png', './icons/logo.png', './fonts/inter-latin-400-normal.woff2', './fonts/inter-latin-600-normal.woff2', './fonts/space-grotesk-latin-600-normal.woff2'];
const fresh = async u => { const r = await fetch(new Request(u, { cache: 'reload' })), html = /html/.test(r.headers.get('content-type') || ''); if (!r.ok || (html && !/\.html$/.test(u)) || (u === PAGE && !(await r.clone().text()).includes(TITLE)) || (/\?v=/.test(u) && !(await r.clone().text()).includes(u.split('?v=')[1]))) throw new Error(u + ' ' + r.status); return r; };
self.addEventListener('install', e => { e.waitUntil((async () => { const c = await caches.open(BOX); await Promise.all(CORE.map(async u => { await c.put(u, await fresh(u)); })); await self.skipWaiting(); })()); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.indexOf('bpo-') === 0 && x !== BOX).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
// the page itself: the newest one when the internet is good, else the saved one after 2 seconds
async function page(req) { const c = await caches.open(BOX), old = await c.match(PAGE), net = fetch(req.url, { cache: 'no-cache' }).then(async r => { if (!r.ok) return null; const t = await r.clone().text(); return t.includes(TITLE) ? r : null; }).catch(() => null); if (!old) return await net || fetch(req); return await Promise.race([net, new Promise(ok => setTimeout(() => ok(null), 2000))]) || old; }
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url), home = new URL('./', self.location).pathname; if (q.method !== 'GET' || u.origin !== location.origin || u.pathname.indexOf(home) !== 0) return;
  if (q.mode === 'navigate' && !/win\.html$/.test(u.pathname)) { if (u.pathname === home || u.pathname === home + 'index.html') e.respondWith(page(q)); return; }
  e.respondWith(caches.open(BOX).then(c => c.match(q).then(hit => hit || fetch(q).then(r => { if (r.ok) c.put(q, r.clone()); return r; }))));
});
