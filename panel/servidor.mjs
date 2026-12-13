import { privateAccess } from './access.mjs';
export { privateAccess } from './access.mjs';
import { readFile, realpath } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { catalogService, demoStorage, googleStorage, PanelError, serviceToken } from './catalogo-panel.mjs';

const root = resolve(import.meta.dirname, '..');
const panel = import.meta.dirname;
const shell = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/panel.css', ['panel.css', 'text/css; charset=utf-8']],
  ['/panel.js', ['panel.js', 'text/javascript; charset=utf-8']],
]);
const formats = { '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif' };
const maxBody = 8192;

const encode = value => JSON.stringify(value);
const json = (res, status, body) => res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }).end(encode(body));
const denied = () => new PanelError(403, 'Esta cuenta no tiene acceso al panel.');

async function body(req) {
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    throw new PanelError(415, 'La solicitud debe usar JSON.');
  }
  if (Number(req.headers['content-length']) > maxBody) {
    req.resume();
    throw new PanelError(413, 'La solicitud es demasiado grande.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxBody) {
      req.resume();
      throw new PanelError(413, 'La solicitud es demasiado grande.');
    }
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new PanelError(400, 'No pudimos leer los datos del formulario.'); }
}

async function serve(res, file, mime, head, image = false) {
  let data;
  try { data = await readFile(file); }
  catch (error) {
    if (error.code === 'ENOENT') throw new PanelError(404, 'Archivo no encontrado.');
    throw error;
  }
  res.writeHead(200, { 'Content-Type': mime, 'Content-Length': data.length,
    'Cache-Control': image ? 'private, max-age=86400' : 'no-cache' });
  res.end(head ? undefined : data);
}

export function createPanel({ service, authorize, demo = false, origin }) {
  const server = createServer(async (req, res) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    try {
      const local = '127.0.0.1:' + server.address().port;
      if (demo && req.headers.host !== local) throw denied();
      if (!demo) {
        if (typeof authorize !== 'function') throw denied();
        await authorize(req);
      }
      if (!req.url.startsWith('/') || req.url.startsWith('//')) throw new PanelError(400, 'Solicitud inválida.');
      const path = new URL(req.url, 'http://' + local).pathname;
      if (req.method === 'GET' && path === '/api/catalogo') return json(res, 200, await service.list());
      if (req.method === 'PATCH' && path.startsWith('/api/productos/')) {
        if (req.headers.origin !== (demo ? 'http://' + local : origin)) throw denied();
        let id;
        try { id = decodeURIComponent(path.slice('/api/productos/'.length)); }
        catch { throw new PanelError(400, 'Código de producto inválido.'); }
        if (!id || id.length > 100 || id.includes('/')) throw new PanelError(400, 'Código de producto inválido.');
        return json(res, 200, { producto: await service.save(id, await body(req)) });
      }
      const head = req.method === 'HEAD';
      if (req.method === 'GET' || head) {
        const file = shell.get(path);
        if (file) return await serve(res, join(panel, file[0]), file[1], head);
        const image = /^\/img\/(logo\.png|col-\d{2,}(?:\.jpeg)?\.(?:jpeg|jpg|png|webp|avif|gif))$/i.exec(path);
        if (image) return await serve(res, join(root, 'img', image[1]), formats[extname(image[1]).toLowerCase()], head, true);
      }
      throw new PanelError(404, 'Ruta no encontrada.');
    } catch (error) {
      if (error instanceof PanelError) return json(res, error.status, { error: error.message });
      console.error('Panel Colipi:', error.code || error.name);
      return json(res, 503, { error: 'El panel no pudo completar la operación. Vuelve a cargar antes de reintentar.' });
    }
  });
  server.requestTimeout = 15000;
  server.headersTimeout = 10000;
  return server;
}

async function configuration(demo) {
  const env = process.env;
  if (demo) return { service: catalogService(demoStorage(), true), demo };
  const origin = new URL(env.COLIPI_PANEL_ORIGIN ?? 'https://localhost');
  if (!env.COLIPI_PANEL_ORIGIN || origin.protocol !== 'https:' || origin.origin !== env.COLIPI_PANEL_ORIGIN) {
    throw new Error('Configura el origen HTTPS de la aplicación privada.');
  }
  const authorize = privateAccess({
    issuer: env.COLIPI_ACCESS_ISSUER, audience: env.COLIPI_ACCESS_AUD,
    emails: (env.COLIPI_PANEL_EMAILS ?? '').split(',').map(x => x.trim()).filter(Boolean),
  });
  if (!env.COLIPI_GOOGLE_CREDENTIALS) throw new Error('Configura la ubicación de la credencial de Google.');
  const credentials = await realpath(env.COLIPI_GOOGLE_CREDENTIALS);
  const rel = relative(await realpath(root), credentials);
  if (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep)) {
    throw new Error('La credencial debe estar fuera del repositorio.');
  }
  const secret = JSON.parse(await readFile(credentials, 'utf8'));
  if (secret.type !== 'service_account') throw new Error('Usa las credenciales de una cuenta de servicio.');
  const token = serviceToken({ email: secret.client_email, privateKey: secret.private_key });
  const storage = googleStorage({ spreadsheetId: env.COLIPI_SPREADSHEET_ID, token });
  return { service: catalogService(storage), authorize, origin: origin.origin };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const demo = process.argv.includes('--demo');
    const port = Number(process.env.COLIPI_PANEL_PORT ?? 5512);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Puerto inválido para el panel.');
    const server = createPanel(await configuration(demo));
    server.on('error', error => { console.error('No se pudo iniciar el panel:', error.code); process.exitCode = 1; });
    server.listen(port, '127.0.0.1', () => console.log('Colipi · ' + (demo ? 'demostración' : 'panel privado') + ' · http://127.0.0.1:' + port + '/'));
  } catch (error) {
    console.error(error instanceof SyntaxError ? 'La credencial de Google no es JSON válido.' : error.message);
    process.exitCode = 1;
  }
}
