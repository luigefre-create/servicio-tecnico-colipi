import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign, verify } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';
import { catalogService, demoStorage, googleStorage, headers, serviceToken } from './catalogo-panel.mjs';
import { createPanel, privateAccess } from './servidor.mjs';
import { createWorker } from './worker.mjs';
import { googleLogin } from './google-login.mjs';
import { encabezadoCodigo, interpretarCatalogo, presentarProducto } from '../catalogo.js';

const base = ['COL-01', 'Respuestos', 'Prensatelas', 'Pieza de prueba', 1500, 2, 1, 'Disponible', 'img/col-01.jpeg'];

test('una edición guarda solo las columnas solicitadas y rechaza versiones obsoletas', async () => {
  const rows = [headers, base.slice()];
  const writes = [];
  const service = catalogService({
    async read() { return structuredClone(rows); },
    async write(row, changes) {
      writes.push(changes);
      for (const change of changes) rows[row - 1][change.column] = change.value;
    },
  });
  const [item] = (await service.list()).productos;
  assert.equal(item.categoria, 'Repuestos');
  const concurrent = await Promise.allSettled([
    service.save(item.id, { version: item.version, cambios: { stock: 3, descripcion: 'Texto \n con coma, 2026' } }),
    service.save(item.id, { version: item.version, cambios: { precio: 1900 } }),
  ]);
  assert.equal(concurrent[0].value.stock, 3);
  assert.equal(concurrent[1].reason.status, 409);
  assert.deepEqual(writes, [[{ column: 5, value: 3 }, { column: 3, value: 'Texto \n con coma, 2026' }]]);
  assert.deepEqual(rows[1].filter((_, i) => i !== 3 && i !== 5), base.filter((_, i) => i !== 3 && i !== 5));
});

test('rechaza datos inválidos y excluye IDs ambiguos o filas sin nombre', async () => {
  const demo = catalogService(demoStorage(), true);
  const [item] = (await demo.list()).productos;
  for (const cambios of [{ id: 'otro' }, { imagen: 'foto.png' }, { stock: -1 }, { precio: '1000' }, { descripcion: 'a'.repeat(1001) }, { estado: 'ocupado' }, { categoria: 'otra' }]) {
    await assert.rejects(demo.save(item.id, { version: item.version, cambios }), { status: 400 });
  }
  const rows = [headers, base, base.slice(), ['COL-24', 'Repuestos', '']];
  const duplicate = catalogService({ async read() { return rows; } });
  assert.deepEqual((await duplicate.list()).productos, []);
  const invalidHeaders = catalogService({ async read() { return [headers.slice().reverse()]; } });
  await assert.rejects(invalidHeaders.list(), { status: 503 });
});

test('el adaptador de Sheets verifica el gid y escribe valores RAW solo en las celdas indicadas', async () => {
  const calls = [];
  const request = async (url, options) => {
    calls.push({ url, options });
    if (url.includes('?fields')) return Response.json({ sheets: [{ properties: { title: 'Catalogo', sheetId: 0 } }] });
    if (url.includes('valueRenderOption')) return Response.json({ values: [headers, base] });
    return Response.json({ totalUpdatedCells: 2 });
  };
  const storage = googleStorage({ spreadsheetId: 'book', token: async () => 'test', request });
  assert.deepEqual(await storage.read(), [headers, base]);
  await storage.write(2, [{ column: 3, value: '=texto literal' }, { column: 5, value: '' }, { column: 9, value: 'REP-004' }]);
  assert.match(calls[1].url, /Catalogo!A%3AJ/);
  assert.equal(calls[2].options.headers.Authorization, 'Bearer test');
  assert.deepEqual(JSON.parse(calls[2].options.body), {
    valueInputOption: 'RAW',
    data: [{ range: 'Catalogo!D2', values: [['=texto literal']] }, { range: 'Catalogo!F2', values: [['']] },
      { range: 'Catalogo!J2', values: [['REP-004']] }],
  });
});

test('el código del catálogo conserva el ID técnico y omite los códigos anteriores de la vista pública', () => {
  const [product] = interpretarCatalogo([[...headers, encabezadoCodigo],
    [...base.slice(0, 2), 'Prensatelas (COD. 004)', 'Pieza de prueba (COD. 004)', ...base.slice(4), 'REP-004']]
    .map(row => row.join(',')).join('\n'));
  assert.equal(presentarProducto(product, true).id, 'COL-01');
  assert.equal(presentarProducto(product, true).nombre, 'Prensatelas');
  assert.equal(presentarProducto(product, true).descripcion, 'Pieza de prueba');
  assert.equal(presentarProducto(product, true).codigoVisible, 'REP-004');
  assert.equal(presentarProducto({ ...product, codigoProducto: '' }, true).codigoVisible, '');
  assert.equal(presentarProducto({ ...product, codigoProducto: 'ACC-004' }, true).codigoVisible, '');
  assert.equal(presentarProducto(product, false).codigoVisible, 'COL-01');
  assert.equal(presentarProducto(product, false).nombre, 'Prensatelas (COD. 004)');
});

test('el código de J se guarda, conserva ceros, rechaza duplicados y sigue la categoría', async () => {
  const rows = [[...headers, encabezadoCodigo], [...base, ''], ['COL-02', ...base.slice(1), 'REP-005']];
  const service = catalogService({
    async read() { return structuredClone(rows); },
    async write(row, changes) { for (const { column, value } of changes) rows[row - 1][column] = value; },
  });
  const [initial] = (await service.list()).productos;
  for (const codigoProducto of ['004', 'ACC-004', '=REP-004']) {
    await assert.rejects(service.save(initial.id, { version: initial.version, cambios: { codigoProducto } }), { status: 400 });
  }
  await assert.rejects(service.save(initial.id, { version: initial.version, cambios: { codigoProducto: 'REP-005' } }), { status: 422 });
  const saved = await service.save(initial.id, { version: initial.version, cambios: { codigoProducto: 'REP-004' } });
  assert.equal(saved.codigoProducto, 'REP-004');
  assert.deepEqual(rows[1].slice(0, 9), base);
  await assert.rejects(service.save(initial.id, { version: initial.version, cambios: { codigoProducto: '' } }), { status: 409 });
  const moved = await service.save(saved.id, { version: saved.version, cambios: { categoria: 'Accesorios' } });
  assert.equal(moved.codigoProducto, 'ACC-004');
  assert.equal((await service.save(moved.id, { version: moved.version, cambios: { codigoProducto: '' } })).codigoProducto, '');
  const oldBook = catalogService({ async read() { return [headers, base]; } });
  const [oldItem] = (await oldBook.list()).productos;
  assert.equal(oldItem.codigoProducto, null);
  await assert.rejects(oldBook.save(oldItem.id, { version: oldItem.version, cambios: { codigoProducto: 'REP-004' } }), { status: 409 });
});

test('la cuenta de servicio firma la solicitud y reutiliza el token durante su vigencia', async () => {
  const key = generateKeyPairSync('rsa', { modulusLength: 2048 });
  let requests = 0;
  const token = serviceToken({
    email: 'agent@example.test', privateKey: key.privateKey,
    async request(url, options) {
      requests++;
      assert.equal(url, 'https://oauth2.googleapis.com/token');
      const [head, payload, signature] = options.body.get('assertion').split('.');
      assert(verify('RSA-SHA256', Buffer.from(head + '.' + payload), key.publicKey, Buffer.from(signature, 'base64url')));
      assert.match(Buffer.from(payload, 'base64url').toString('utf8'), /agent@example.test/);
      return Response.json({ access_token: 'token-de-prueba', expires_in: 3600 });
    },
  });
  assert.deepEqual(await Promise.all([token(), token(), token()]), Array(3).fill('token-de-prueba'));
  assert.equal(requests, 1);
});

test('el panel privado valida la firma, la audiencia y la cuenta', async () => {
  const key = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const issuer = 'https://test.cloudflareaccess.com';
  const email = 'editor@example.test';
  const jwk = { ...key.publicKey.export({ format: 'jwk' }), kid: 'test' };
  const authorize = privateAccess({ issuer, audience: 'panel-colipi', emails: [email], request: async () => Response.json({ keys: [jwk] }) });
  const exp = Math.floor(Date.now() / 1000) + 200;
  function req(overrides = {}, valid = true) {
    const parts = [{ alg: 'RS256', kid: 'test' }, { iss: issuer, aud: ['panel-colipi'], email, exp, ...overrides }];
    const message = parts.map(part => Buffer.from(JSON.stringify(part)).toString('base64url')).join('.');
    const sig = valid ? sign('RSA-SHA256', Buffer.from(message), key.privateKey).toString('base64url') : 'incorrecta';
    return { headers: { 'cf-access-jwt-assertion': message + '.' + sig } };
  }
  await authorize(req());
  for (const invalid of [req({ email: 'other@example.test' }), req({ aud: ['otra'] }), req({ exp: 1 }), req({}, false), { headers: {} }]) {
    await assert.rejects(authorize(invalid), { status: 403 });
  }
});

async function listen(t, options) {
  const server = createPanel(options).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return 'http://127.0.0.1:' + server.address().port;
}

test('HTTP demuestra el guardado, evita escrituras externas y mantiene aislados los archivos', async t => {
  const origin = await listen(t, { service: catalogService(demoStorage(), true), demo: true });
  const page = await fetch(origin);
  assert.match(await page.text(), /Edición de catálogo/);
  assert.match(page.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/);
  assert.equal((await fetch(origin + '/img/logo.png')).status, 200);
  assert.equal((await fetch(origin + '/servidor.mjs')).status, 404);
  assert.equal((await fetch(origin + '/manifest.webmanifest')).status, 404);
  const listResponse = await fetch(origin + '/api/catalogo');
  assert.equal(listResponse.headers.get('Cache-Control'), 'no-store');
  const list = await listResponse.json();
  assert.equal(list.demo, true);
  assert.equal(list.productos.length, 53);
  const item = list.productos[1];
  const path = origin + '/api/productos/' + item.id;
  const options = { method: 'PATCH', headers: { 'Content-Type': 'application/json', Origin: 'https://externo.example' },
    body: JSON.stringify({ version: item.version, cambios: { precio: 3900, estado: '' } }) };
  assert.equal((await fetch(path, options)).status, 403);
  options.headers.Origin = origin;
  const response = await fetch(path, options);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).producto.precio, 3900);
  assert.equal((await fetch(path, options)).status, 409);
  assert.equal((await fetch(path, { ...options, body: 'x'.repeat(9000) })).status, 413);
});

test('HTTP privado falla cerrado si no hay autenticación', async t => {
  const origin = await listen(t, { service: catalogService(demoStorage()), origin: 'https://panel.example' });
  assert.equal((await fetch(origin)).status, 403);
  assert.equal((await fetch(origin + '/api/catalogo')).status, 403);
});

test('Worker aísla el origen, autentica página y API, y protege los guardados y la indexación', async () => {
  const key = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const issuer = 'https://accounts.google.com';
  const audience = 'panel-test.apps.googleusercontent.com';
  const email = 'editor@gmail.com';
  const origin = 'https://panel.example.test';
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const iat = Math.floor(Date.now() / 1000);
  const claims = { iss: issuer, aud: audience, iat, exp: iat + 180, sub: '123', email_verified: true, email };
  function token(nonce, changes, forged = false) {
    const message = encode({ alg: 'RS256', kid: 'test' }) + '.' + encode({ ...claims, nonce, ...changes });
    const sig = forged ? 'incorrecta' : sign('RSA-SHA256', Buffer.from(message), key.privateKey).toString('base64url');
    return message + '.' + sig;
  }
  const jwk = { ...key.publicKey.export({ format: 'jwk' }), kid: 'test' };
  let google, changes, forged;
  let exchanged = 0;
  const worker = createWorker({ loginFor: (request, env) => googleLogin(request, env, async (url, options) => {
    if (url === 'https://www.googleapis.com/oauth2/v3/certs') return Response.json({ keys: [jwk] });
    exchanged++;
    assert.equal(url, 'https://oauth2.googleapis.com/token');
    assert.equal(options.redirect, 'manual');
    const params = new URLSearchParams(options.body);
    assert.equal(params.get('redirect_uri'), `${origin}/auth/google`);
    const challenge = createHash('sha256').update(params.get('code_verifier')).digest('base64url');
    assert.equal(challenge, google.searchParams.get('code_challenge'));
    return Response.json({ id_token: token(google.searchParams.get('nonce'), changes, forged) });
  }) });
  const service = catalogService(demoStorage());
  let accesses = 0;
  const env = {
    COLIPI_PANEL_ORIGIN: origin, COLIPI_OAUTH_CLIENT_ID: audience, COLIPI_PANEL_EMAILS: email,
    COLIPI_OAUTH_CLIENT_SECRET: 'test', COLIPI_SESSION_SECRET: Buffer.alloc(32, 7).toString('base64url'),
    COLIPI_SPREADSHEET_ID: 'libro-prueba',
    ASSETS: { fetch: async () => new Response('archivo del panel') },
    CATALOG: {
      idFromName: name => name,
      get: name => {
        assert.equal(name, 'catalogo:' + env.COLIPI_SPREADSHEET_ID);
        accesses++;
        return { async fetch(request) {
          if (request.method === 'GET') return Response.json(await service.list());
          const { id, input } = await request.json();
          try { return Response.json({ producto: await service.save(id, input) }); }
          catch (error) { return Response.json({ error: error.message }, { status: error.status }); }
        } };
      },
    },
  };
  const call = (path, { headers, ...options } = {}) => worker.fetch(new Request(new URL(path, origin), { ...options, headers }), env);
  for (const path of ['/panel.js', '/img/logo.png', '/api/catalogo']) assert.equal((await call(path)).status, 403);
  const start = await call('/');
  assert.equal(start.status, 303);
  assert.match(start.headers.get('X-Robots-Tag'), /noindex/);
  google = new URL(start.headers.get('Location'));
  assert.equal(google.origin, issuer);
  assert.equal(google.searchParams.get('scope'), 'openid email');
  const loginCookie = start.headers.getSetCookie()[0];
  assert.match(loginCookie, /Secure; HttpOnly; SameSite=Lax/);
  const toCallback = state => call('/auth/google?code=test&state=' + state, { headers: { Cookie: loginCookie.split(';')[0] } });
  assert.equal((await toCallback('incorrecto')).status, 400);
  assert.equal(exchanged, 0);
  const state = google.searchParams.get('state');
  for (changes of [{ email: 'otra@gmail.com' }, { aud: 'otra' }, { exp: 1 }, { nonce: 'otra' }, { email_verified: false }]) {
    assert.equal((await toCallback(state)).status, 403);
  }
  changes = {};
  forged = true;
  assert.equal((await toCallback(state)).status, 403);
  forged = false;
  const login = await toCallback(state);
  assert.equal(login.status, 303);
  assert.equal(login.headers.get('Location'), '/');
  assert.deepEqual(login.headers.getSetCookie().map(cookie => cookie.split('=')[0]), ['__Host-colipi-login', '__Host-colipi-session']);
  const authorized = { Cookie: login.headers.getSetCookie()[1].split(';')[0] };
  assert.equal((await call('/api/catalogo', { headers: { Cookie: authorized.Cookie.replace(/=./, '=!') } })).status, 403);
  env.COLIPI_PANEL_EMAILS = 'otra@gmail.com';
  assert.equal((await call('/api/catalogo', { headers: authorized })).status, 403);
  env.COLIPI_PANEL_EMAILS = email;
  assert.equal((await call('https://otro.example.test/', { headers: authorized })).status, 404);
  assert.equal((await call('/worker.mjs', { headers: authorized })).status, 404);
  assert.equal(accesses, 0);
  const robots = await call('/robots.txt');
  assert.match(await robots.text(), /Disallow: \//);
  assert.match(robots.headers.get('X-Robots-Tag'), /noindex/);
  const page = await call('/', { headers: authorized });
  assert.equal(page.status, 200);
  assert.match(page.headers.get('X-Robots-Tag'), /noindex/);
  const list = await call('/api/catalogo', { headers: authorized });
  assert.match(list.headers.get('Cache-Control'), /no-store/);
  const [product] = (await list.json()).productos;
  const path = '/api/productos/' + product.id;
  const update = { method: 'PATCH', body: JSON.stringify({ version: product.version, cambios: { stock: 8 } }),
    headers: { ...authorized, 'Content-Type': 'application/json', Origin: 'https://otro.example.test' } };
  assert.equal((await call(path, update)).status, 403);
  update.headers.Origin = origin;
  assert.equal((await call(path, { ...update, body: 'x'.repeat(8193) })).status, 413);
  const saved = await call(path, update);
  assert.equal((await saved.json()).producto.stock, 8);
  assert.equal((await call(path, update)).status, 409);
});
