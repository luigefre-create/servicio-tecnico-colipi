import { readFile, writeFile } from 'node:fs/promises';
import { negocio } from './config.js';
import { urlHttps } from './catalogo.js';

function escapar(valor) {
  return valor.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

const direccion = urlHttps(negocio.urlPublica);
if (!direccion) throw new Error('Define una URL pública HTTPS en config.js.');
const pagina = new URL(direccion);
if (pagina.search || pagina.hash || !pagina.pathname.endsWith('/')) {
  throw new Error('La URL pública debe terminar en / y no incluir parámetros ni fragmentos.');
}

const archivo = nombre => new URL(nombre, import.meta.url);
const html = await readFile(archivo('index.html'), 'utf8');
const bloqueSEO = /<!-- seo-publico:inicio -->[\s\S]*?<!-- seo-publico:fin -->/;
const bloqueSchema = /(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/;
if (!bloqueSEO.test(html) || !bloqueSchema.test(html)) throw new Error('Faltan los bloques SEO de index.html.');
const imagen = new URL('img/local-fachada.jpeg', pagina).href;
const meta = [
  '<!-- seo-publico:inicio -->',
  `<link rel="canonical" href="${escapar(pagina.href)}">`,
  `<meta property="og:url" content="${escapar(pagina.href)}">`,
  `<meta property="og:image" content="${escapar(imagen)}">`,
  '<!-- seo-publico:fin -->',
].join('\n  ');
const actualizado = html.replace(bloqueSEO, () => meta).replace(bloqueSchema, (_, apertura, contenido, cierre) => {
  const schema = { ...JSON.parse(contenido), url: pagina.href, image: imagen };
  return apertura + JSON.stringify(schema).replaceAll('<', '\\u003c') + cierre;
});

await Promise.all([
  writeFile(archivo('index.html'), actualizado),
  writeFile(archivo('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${escapar(pagina.href)}</loc></url>\n</urlset>\n`),
  writeFile(archivo('robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${new URL('sitemap.xml', pagina).href}\n`),
]);
