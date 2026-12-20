import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { negocio } from './config.js';

const dist = new URL('./.pages-public/', import.meta.url);
const leer = nombre => readFile(new URL(nombre, dist), 'utf8');
const raiz = ['404.html','app.js','catalogo-publico.js','config.js','img','index.html',
  'manifest.webmanifest','robots.txt','sitemap.xml','styles.css','sw.js'];
assert.deepEqual((await readdir(dist)).sort(), raiz.sort());
const recursos = new Set();
let bytes = 0;
for (const carpeta of ['', 'img/']) {
  for (const entrada of await readdir(new URL(carpeta, dist), { withFileTypes: true })) {
    if (!carpeta && entrada.name === 'img' && entrada.isDirectory()) continue;
    assert(entrada.isFile(), 'Entrada no admitida');
    const nombre = carpeta + entrada.name;
    if (carpeta && nombre !== negocio.videoUbicacion) {
      assert.match(entrada.name, /^(?:col-\d{2,3}\.jpeg|col-07\.jpeg\.jpeg|icono-(?:192|512|apple-180|maskable-512)\.png|local-(?:2|3|4|fachada)\.jpeg|logo\.(?:png|jpeg)|marca-[a-z]+\.(?:svg|png|jpeg)|portada-brother(?:-ilustraciones)?\.webp|whatsapp\.svg)$/);
    }
    const data = await readFile(new URL(nombre, dist));
    assert(data.length && data.length < 25 * 1024 * 1024, nombre);
    assert.doesNotMatch(data.toString('latin1'), /BEGIN [A-Z ]*PRIVATE KEY|private_key_id|gserviceaccount\.com|COLIPI_(?:PRIVATE|CLIENT|SPREADSHEET)|docs\.google\.com\/spreadsheets|stock_minimo|codigo_interno|umbralUltimasUnidades|panel-colipi|REGISTRO-OPERATIVO|AIza[\w-]{35}/i, nombre);
    recursos.add(nombre);
    bytes += data.length;
  }
}
const url = negocio.urlPublica;
const html = await leer('index.html');
assert(!/noindex/i.test(html));
assert(html.includes('<link rel="canonical" href="' + url + '">'));
assert(html.includes('property="og:url" content="' + url + '"'));
const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)</)[1]);
assert.equal(schema.url, url);
assert.equal(schema['@type'], 'LocalBusiness');
assert(html.includes('property="og:image" content="' + schema.image + '"'));
assert(schema.image.startsWith(url) && recursos.has(schema.image.slice(url.length)));
assert.equal(await leer('robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + url + 'sitemap.xml\n');
assert.deepEqual([...((await leer('sitemap.xml')).matchAll(/<loc>(.*?)<\/loc>/g))].map(m => m[1]), [url]);
for (const icono of JSON.parse(await leer('manifest.webmanifest')).icons) assert(recursos.has(icono.src));
for (const [, ruta] of (await leer('sw.js')).matchAll(/'\.\/([^']+)'/g)) assert(recursos.has(ruta), ruta);
assert(recursos.has(negocio.videoUbicacion));
console.log({ archivos: recursos.size, bytes, seo: true, pwa: true });
