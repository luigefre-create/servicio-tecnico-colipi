import { googleLogin } from './google-login.mjs';
import { catalogService, googleStorage, PanelError, serviceToken } from './catalogo-panel.mjs';

const security = {
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; img-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
};
const shell = new Set(['/', '/panel.css', '/panel.js']);
export const catalogImage = /^col-\d{2,}(?:\.jpeg)?\.(?:jpeg|jpg|png|webp|avif|gif)$/i;
const maxBody = 8192;

function catalogFor(env) {
  if (!/^[\w-]+$/.test(env.COLIPI_SPREADSHEET_ID ?? '')) throw new PanelError(503, 'El catálogo todavía está en configuración.');
  return env.CATALOG.get(env.CATALOG.idFromName('catalogo:' + env.COLIPI_SPREADSHEET_ID));
}

function secured(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(security)) headers.set(name, value);
  return new Response(response.body, { status: response.status, headers });
}

function failure(error) {
  if (error instanceof PanelError) return Response.json({ error: error.message }, { status: error.status });
  console.error('Panel Colipi:', error.name);
  return Response.json({ error: 'El panel no pudo completar la operación. Vuelve a cargar antes de reintentar.' }, { status: 503 });
}

async function readInput(request) {
  if (request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') {
    throw new PanelError(415, 'La solicitud debe usar JSON.');
  }
  if (Number(request.headers.get('Content-Length')) > maxBody) throw new PanelError(413, 'La solicitud es demasiado grande.');
  const buffer = new Uint8Array(maxBody);
  let size = 0;
  if (request.body) {
    const reader = request.body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (size + value.byteLength > maxBody) {
          await reader.cancel();
          throw new PanelError(413, 'La solicitud es demasiado grande.');
        }
        buffer.set(value, size);
        size += value.byteLength;
      }
    } finally { reader.releaseLock(); }
  }
  try { return JSON.parse(new TextDecoder().decode(buffer.subarray(0, size))); }
  catch { throw new PanelError(400, 'No pudimos leer los datos del formulario.'); }
}

export function createWorker({ loginFor = googleLogin } = {}) {
  return {
    async fetch(request, env) {
      const { origin, pathname } = new URL(request.url);
      const { method } = request;
      const read = method === 'GET' || method === 'HEAD';
      try {
        if (origin !== env.COLIPI_PANEL_ORIGIN) throw new PanelError(404, 'Ruta no encontrada.');
        if (read && pathname === '/robots.txt') {
          return secured(new Response(method === 'HEAD' ? null : 'User-agent: *\nDisallow: /\n', {
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          }));
        }
        const login = loginFor(request, env);
        if (method === 'GET' && pathname === '/auth/google') return secured(await login.finish(new URL(request.url)));
        if (!login.authenticated()) {
          if (method === 'GET' && pathname === '/') return secured(login.start());
          throw new PanelError(403, 'Esta cuenta no tiene acceso al panel.');
        }
        const image = pathname === '/img/logo.png' || (pathname.startsWith('/img/') && catalogImage.test(pathname.slice(5)));
        if (read && (shell.has(pathname) || image)) {
          return secured(await env.ASSETS.fetch(request));
        }
        if (method === 'GET' && pathname === '/api/catalogo') {
          const catalog = catalogFor(env);
          return secured(await catalog.fetch(new Request('https://catalogo.internal/list')));
        }
        if (method === 'PATCH' && pathname.startsWith('/api/productos/')) {
          if (request.headers.get('Origin') !== origin) throw new PanelError(403, 'Esta solicitud no tiene acceso al panel.');
          let id;
          try { id = decodeURIComponent(pathname.slice('/api/productos/'.length)); }
          catch { throw new PanelError(400, 'Código de producto inválido.'); }
          if (!id || id.length > 100 || id.includes('/')) throw new PanelError(400, 'Código de producto inválido.');
          const input = await readInput(request);
          const catalog = catalogFor(env);
          return secured(await catalog.fetch(new Request('https://catalogo.internal/save', {
            method: 'POST', body: JSON.stringify({ id, input }),
          })));
        }
        throw new PanelError(404, 'Ruta no encontrada.');
      } catch (error) { return secured(failure(error)); }
    },
  };
}

// A single object serializes writes from different Worker instances.
export class Catalogo {
  constructor(_context, env) { this.env = env; }

  async fetch(request) {
    try {
      if (!this.service) {
        const secret = JSON.parse(this.env.COLIPI_GOOGLE_CREDENTIALS);
        if (secret.type !== 'service_account') throw new Error('Se requiere una cuenta de servicio.');
        const token = serviceToken({ email: secret.client_email, privateKey: secret.private_key });
        this.service = catalogService(googleStorage({ spreadsheetId: this.env.COLIPI_SPREADSHEET_ID, token }));
      }
      const path = new URL(request.url).pathname;
      if (request.method === 'GET' && path === '/list') return Response.json(await this.service.list());
      if (request.method === 'POST' && path === '/save') {
        const { id, input } = await request.json();
        return Response.json({ producto: await this.service.save(id, input) });
      }
      throw new PanelError(404, 'Ruta no encontrada.');
    } catch (error) { return failure(error); }
  }
}

export default createWorker();
