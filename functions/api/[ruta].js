export async function onRequest({ request, env }) {
  const { pathname } = new URL(request.url);
  const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
  if (!(pathname === '/api/catalogo.csv' && request.method === 'GET') &&
      !(pathname === '/api/cantidades' && request.method === 'POST')) {
    return new Response(null, { status: 404, headers });
  }
  try {
    const copia = new Request(request);
    copia.headers.delete('Cookie');
    copia.headers.delete('Authorization');
    return await env.LECTOR.fetch(copia);
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
