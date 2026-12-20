import { derivar, lectorGoogle, lineasValidas, validar } from '../catalogo-servidor.mjs';

function respuesta(status, body = null, extra = {}) {
  return new Response(body, { status, headers: {
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'X-Content-Type-Options': 'nosniff',
    ...extra,
  } });
}

export function crearWorker(lector = lectorGoogle) {
  const lectores = new WeakMap();
  return { async fetch(req, env) {
    const url = new URL(req.url);
    const descarga = url.pathname === '/api/catalogo.csv' && req.method === 'GET';
    if (!descarga && !(url.pathname === '/api/cantidades' && req.method === 'POST')) return respuesta(404);
    const origen = req.headers.get('Origin');
    const sitio = req.headers.get('Sec-Fetch-Site');
    if ((origen && origen !== url.origin) || (sitio && sitio !== 'same-origin')) return respuesta(403);
    try {
      const control = descarga ? env.CATALOGO : env.CANTIDADES;
      const key = req.headers.get('CF-Connecting-IP') || 'sin-direccion';
      if (!(await control.limit({ key })).success) return respuesta(429, null, { 'Retry-After': '60' });
      let lineas;
      const revision = req.headers.get('X-Catalogo');
      if (!descarga) {
        if (req.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return respuesta(415);
        if (!/^[a-f0-9]{64}$/.test(revision ?? '') || !req.body) return respuesta(400);
        const datos = new Uint8Array(16384);
        let n = 0;
        try {
          for await (const parte of req.body) {
            if (n + parte.length > datos.length) return respuesta(413);
            datos.set(parte, n);
            n += parte.length;
          }
          lineas = JSON.parse(new TextDecoder().decode(datos.subarray(0, n)));
          if (!lineasValidas(lineas)) return respuesta(400);
        } catch { return respuesta(400); }
      }
      if (!lectores.has(env)) lectores.set(env, lector(env));
      const { texto, version, limites } = derivar(await lectores.get(env)());
      if (descarga) return respuesta(200, texto, { 'Content-Type': 'text/csv; charset=utf-8', 'X-Catalogo': version });
      if (revision !== version) return respuesta(409);
      const estados = validar(lineas, limites);
      return estados ? respuesta(200, JSON.stringify(estados), { 'Content-Type': 'application/json' }) : respuesta(400);
    } catch { return respuesta(503); }
  } };
}

export default crearWorker();
