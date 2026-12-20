import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { negocio } from './config.js';

const root = new URL('./', import.meta.url);
const dist = new URL('./.pages-public/', root);
const sourceImages = new URL('img/', root);
const destImages = new URL('img/', dist);
const images = await readdir(sourceImages, { withFileTypes: true });
const siteFiles = ['styles.css', 'app.js', 'catalogo-publico.js', 'config.js', 'manifest.webmanifest', 'sw.js'];
const args = process.argv.slice(2);
if (args.length > 1 || (args.length && !['--preview', '--production'].includes(args[0]))) {
  throw new Error('Usa --preview o --production. La opción predeterminada es --preview.');
}
const preview = args[0] !== '--production' || Boolean(process.env.CF_PAGES_BRANCH && process.env.CF_PAGES_BRANCH !== 'main');
const html = await readFile(new URL('index.html', root), 'utf8');

if (!preview) {
  const canonical = URL.parse(negocio.urlPublica);
  if (!canonical || canonical.protocol !== 'https:' || canonical.pathname !== '/' || canonical.search || canonical.hash ||
      canonical.href !== negocio.urlPublica || canonical.username || canonical.password || canonical.port ||
      !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.pages\.dev$/.test(canonical.hostname) ||
      /noindex/i.test(html) ||
      !html.includes(`<link rel="canonical" href="${canonical.href}">`)) {
    throw new Error('Define el dominio público definitivo y ejecuta preparar-seo.mjs antes de compilar para producción.');
  }
  siteFiles.push('robots.txt', 'sitemap.xml');
  const config = await readFile(new URL('wrangler.toml', root), 'utf8');
  if (!config.includes(`name = "${canonical.hostname.split('.')[0]}"`)) {
    throw new Error('La dirección pública debe coincidir con el proyecto Pages.');
  }
}

await rm(dist, { recursive: true, force: true });
await mkdir(destImages, { recursive: true });
await Promise.all([
  writeFile(new URL('index.html', dist), preview ? html.replace('</head>', '  <meta name="robots" content="noindex, nofollow, noarchive">\n</head>') : html),
  writeFile(new URL('404.html', dist), '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="color-scheme" content="light only"><meta name="robots" content="noindex"><title>Página no encontrada</title><a href="/">Volver a Servicio Técnico Colipi</a></html>'),
  ...siteFiles.map(name => copyFile(new URL(name, root), new URL(name, dist))),
  ...images.filter(entry => entry.isFile() && entry.name !== 'icono.svg' && (
    (/^(?:col-\d|icono[.-]|local-|logo\.|marca-|portada-brother(?:-ilustraciones)?\.webp$|whatsapp\.)/.test(entry.name)
      && /\.(?:avif|gif|jpeg|jpg|png|svg|webp)$/i.test(entry.name))
    || (/\.(?:mp4|webm)$/i.test(entry.name) && negocio.videoUbicacion === 'img/' + entry.name)
  ))
    .map(({ name }) => copyFile(new URL(name, sourceImages), new URL(name, destImages))),
]);

if (preview) {
  await Promise.all([
    writeFile(new URL('_headers', dist), '/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n'),
    writeFile(new URL('robots.txt', dist), [
      'User-agent: Googlebot', 'User-agent: Googlebot-Image', 'User-agent: Bingbot',
      'User-agent: DuckDuckBot', 'User-agent: Applebot', 'User-agent: YandexBot',
      'User-agent: Baiduspider', 'User-agent: Slurp', 'Disallow: /', '',
      'User-agent: *', 'Disallow: /$', 'Disallow: /*', 'Disallow: /img/',
      'Disallow: /index.html', 'Disallow: /', '',
    ].join('\n')),
  ]);
}
