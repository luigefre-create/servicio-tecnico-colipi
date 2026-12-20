const VERSION = 'colipi-v48';
const ARCHIVOS = ['./', './styles.css', './catalogo-publico.js', './config.js', './app.js',
  './manifest.webmanifest', './img/logo.jpeg', './img/local-fachada.jpeg', './img/local-4.jpeg',
  './img/icono-192.png', './img/icono-512.png', './img/icono-maskable-512.png', './img/icono-apple-180.png',
  './img/logo.png', './img/whatsapp.svg',
  './img/portada-brother.webp', './img/portada-brother-ilustraciones.webp'];
const SHELL = VERSION + '-shell';
const IMAGENES = VERSION + '-imagenes';
const ambito = new URL(self.registration.scope);
const inicio = ambito.href;
const rutaIndice = new URL('index.html', ambito).pathname;
const recursos = new Set(ARCHIVOS.map(archivo => new URL(archivo, ambito).href));

self.addEventListener('install', evento => {
  const peticiones = ARCHIVOS.map(archivo => new Request(archivo, { cache: 'reload' }));
  evento.waitUntil(caches.open(SHELL).then(cache => cache.addAll(peticiones)));
});

self.addEventListener('activate', evento => {
  evento.waitUntil(caches.keys().then(nombres => Promise.all(nombres
    .filter(nombre => nombre.startsWith('colipi-') && ![SHELL, IMAGENES].includes(nombre))
    .map(nombre => caches.delete(nombre)))).then(() => self.clients.claim()));
});

async function servirInicio(peticion) {
  const cache = await caches.open(SHELL);
  return (await cache.match(inicio)) || fetch(peticion);
}

async function servirImagen(peticion) {
  const cache = await caches.open(IMAGENES);
  const guardada = await cache.match(peticion);
  if (guardada) return guardada;
  const respuesta = await fetch(peticion);
  if (respuesta.ok && respuesta.headers.get('content-type')?.startsWith('image/')) {
    try {
      await cache.put(peticion, respuesta.clone());
      const claves = await cache.keys();
      await Promise.all(claves.slice(0, Math.max(0, claves.length - 40)).map(clave => cache.delete(clave)));
    } catch {
      // Una cuota agotada no debe impedir mostrar la imagen.
    }
  }
  return respuesta;
}

self.addEventListener('fetch', evento => {
  const peticion = evento.request;
  const url = new URL(peticion.url);
  if (peticion.method !== 'GET' || url.origin !== ambito.origin || !url.pathname.startsWith(ambito.pathname)) return;
  if (peticion.mode === 'navigate' && (url.pathname === ambito.pathname || url.pathname === rutaIndice)) {
    evento.respondWith(servirInicio(peticion));
  } else if (recursos.has(url.href)) {
    evento.respondWith(caches.open(SHELL).then(async cache => (await cache.match(peticion)) || fetch(peticion)));
  } else if (peticion.destination === 'image' && url.pathname.startsWith(ambito.pathname + 'img/')) {
    evento.respondWith(servirImagen(peticion));
  }
});
