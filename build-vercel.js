const fs = require('fs');
const path = require('path');

const ROOT_DIR = __dirname;
const GAS_DIR = path.join(ROOT_DIR, 'GAS Project');
const OUT_DIR = path.join(ROOT_DIR, 'public');

const SRC_HTML = path.join(GAS_DIR, 'index.html');
const OUT_HTML = path.join(OUT_DIR, 'index.html');

if (!fs.existsSync(SRC_HTML)) {
  console.error('Error: GAS Project/index.html tidak ditemukan.');
  process.exit(1);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

// 1. Copy & inject GAS_EXEC_URL (jika tersedia di Vercel Environment Variables) ke public/index.html
let html = fs.readFileSync(SRC_HTML, 'utf8');
const gasExecUrl = (process.env.GAS_EXEC_URL || '').trim();
if (gasExecUrl) {
  const injectTag = `\n    <script>window.__GAS_EXEC_URL__ = ${JSON.stringify(gasExecUrl)};</script>\n</head>`;
  html = html.replace('</head>', injectTag);
}
fs.writeFileSync(OUT_HTML, html, 'utf8');

// 2. Generate public/manifest.json untuk PWA
const manifest = {
  name: 'Akad — Wedding SuperApp',
  short_name: 'Akad',
  description: 'Aplikasi Web Perencanaan Pernikahan, Buku Kas, Checklist KUA, & Manajemen Vendor',
  start_url: './',
  scope: './',
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#F3F8FD',
  theme_color: '#F3F8FD',
  icons: [
    {
      src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 192 192' fill='%231E88E5'%3E%3Crect width='192' height='192' rx='48' fill='%231E88E5'/%3E%3Ctext x='96' y='128' font-family='sans-serif' font-size='96' font-weight='bold' fill='%23FFFFFF' text-anchor='middle'%3EA%3C/text%3E%3C/svg%3E",
      sizes: '192x192',
      type: 'image/svg+xml',
      purpose: 'any maskable'
    },
    {
      src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512' fill='%231E88E5'%3E%3Crect width='512' height='512' rx='128' fill='%231E88E5'/%3E%3Ctext x='256' y='340' font-family='sans-serif' font-size='256' font-weight='bold' fill='%23FFFFFF' text-anchor='middle'%3EA%3C/text%3E%3C/svg%3E",
      sizes: '512x512',
      type: 'image/svg+xml',
      purpose: 'any maskable'
    }
  ]
};
fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

// 3. Generate public/sw.js (Network-First untuk HTML agar update Vercel langsung tampil)
const swContent = `const CACHE_NAME = 'akad-wedding-superapp-v4';
const ASSETS_TO_CACHE = ['./', './index.html', './manifest.json'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS_TO_CACHE).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.pathname.startsWith('/api/')) return;

  const isHtmlRequest =
    event.request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('/index.html');

  if (isHtmlRequest) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .then(networkResponse => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return networkResponse;
        })
        .catch(() => caches.match(event.request).then(res => res || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cached => {
      const fetchPromise = fetch(event.request).then(networkResponse => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return networkResponse;
      }).catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
`;
fs.writeFileSync(path.join(OUT_DIR, 'sw.js'), swContent, 'utf8');

console.log('Build Vercel selesai -> public/index.html, public/manifest.json, public/sw.js');
