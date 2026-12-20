import { readFile } from 'node:fs/promises';
import { derivar, validar, lectorGoogle } from './catalogo-servidor.mjs';
export { derivar, validar };

export function lectorPrivado(env) {
  if (env.COLIPI_CSV_LOCAL) return () => readFile(env.COLIPI_CSV_LOCAL, 'utf8');
  return lectorGoogle(env);
}

export async function atenderCatalogo(req, res, ruta, leer) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const descarga = ruta === '/api/catalogo.csv';
  if (!(descarga && req.method === 'GET') && !(ruta === '/api/cantidades' && req.method === 'POST')) {
    return res.writeHead(404).end();
  }
  let lineas;
  if (!descarga) {
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return res.writeHead(415).end();
    if (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') return res.writeHead(403).end();
    try {
      let bytes = 0;
      const partes = [];
      for await (const parte of req) {
        bytes += parte.length;
        if (bytes > 16384) return res.writeHead(413).end();
        partes.push(parte);
      }
      lineas = JSON.parse(Buffer.concat(partes).toString('utf8'));
    } catch { return res.writeHead(400).end(); }
  }
  try {
    const { texto, version, limites } = derivar(await leer());
    if (descarga) return res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'X-Catalogo': version }).end(texto);
    if (req.headers['x-catalogo'] !== version) return res.writeHead(409).end();
    const estados = validar(lineas, limites);
    if (!estados) return res.writeHead(400).end();
    return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(estados));
  } catch { return res.writeHead(503).end(); }
}
