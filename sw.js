// CIVOPS Labs: Service Worker
// Cacheia o "app shell" (páginas, estilos e scripts locais) e as bibliotecas de CDN
// (Tailwind, Lucide, Cytoscape, fontes) para uso offline, depois da primeira visita.
// Nunca cacheia chamadas a serviços de consulta (ipapi.co, Cloudflare DNS, RDAP, ipify):
// essas sempre precisam de dados ao vivo da rede.

const CACHE_VERSION = 'civops-v1';
const SHELL_CACHE = CACHE_VERSION + '-shell';
const RUNTIME_CACHE = CACHE_VERSION + '-runtime';

const SHELL_FILES = [
    './',
    './index.html',
    './audiospectre.html',
    './dorkbuilder.html',
    './fingerprint.html',
    './geoint.html',
    './hashlab.html',
    './metaforensics.html',
    './photorev.html',
    './relationgraph.html',
    './usernameintel.html',
    './vault.html',
    './workspace.html',
    './manifest.json',
    './favicon.ico',
    './favicon-16x16.png',
    './favicon-32x32.png',
    './apple-touch-icon.png',
    './icon-192.png',
    './icon-512.png',
    './assets/styles/style.css',
    './assets/styles/labcommon.css',
    './assets/styles/photorevstyle.css',
    './assets/scripts/script.js',
    './assets/scripts/audiospectrescript.js',
    './assets/scripts/dorkbuilderscript.js',
    './assets/scripts/fingerprintscript.js',
    './assets/scripts/geointscript.js',
    './assets/scripts/hashlabscript.js',
    './assets/scripts/metaforensicsscript.js',
    './assets/scripts/photorevscript.js',
    './assets/scripts/relationgraphscript.js',
    './assets/scripts/usernameintelscript.js',
    './assets/scripts/vaultscript.js',
    './assets/scripts/workspacescript.js'
];

// Hosts que nunca devem ser cacheados: serviços de consulta ao vivo usados pelos módulos de OSINT.
const NEVER_CACHE_HOSTS = [
    'ipapi.co',
    'cloudflare-dns.com',
    'rdap.org',
    'api.ipify.org',
    'staticmap.openstreetmap.de',
    'www.openstreetmap.org'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_FILES)).catch(() => {
            // Se algum arquivo do app shell falhar (ex: ícone ausente em versões antigas),
            // não impede a instalação do service worker como um todo.
        })
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((key) => key.startsWith('civops-') && key !== SHELL_CACHE && key !== RUNTIME_CACHE)
                    .map((key) => caches.delete(key))
            )
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    let url;
    try { url = new URL(req.url); } catch { return; }

    // Nunca cacheia consultas de rede ao vivo (geolocalização, DNS, RDAP etc.)
    if (NEVER_CACHE_HOSTS.some((h) => url.hostname === h || url.hostname.endsWith('.' + h))) {
        return;
    }

    const isSameOrigin = url.origin === self.location.origin;

    if (isSameOrigin) {
        // App shell: cache-first, com atualização em segundo plano (stale-while-revalidate).
        event.respondWith(
            caches.match(req).then((cached) => {
                const network = fetch(req)
                    .then((res) => {
                        if (res && res.ok) {
                            const resClone = res.clone();
                            caches.open(SHELL_CACHE).then((cache) => cache.put(req, resClone));
                        }
                        return res;
                    })
                    .catch(() => cached);
                return cached || network;
            })
        );
    } else {
        // Bibliotecas de CDN (Tailwind, Lucide, Cytoscape, Google Fonts): stale-while-revalidate também,
        // assim o site funciona offline depois da primeira visita, mesmo usando CDN.
        event.respondWith(
            caches.open(RUNTIME_CACHE).then((cache) =>
                cache.match(req).then((cached) => {
                    const network = fetch(req)
                        .then((res) => {
                            if (res && res.ok) cache.put(req, res.clone());
                            return res;
                        })
                        .catch(() => cached);
                    return cached || network;
                })
            )
        );
    }
});
