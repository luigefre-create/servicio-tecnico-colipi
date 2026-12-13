import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { PanelError } from './catalogo-panel.mjs';

const loginCookie = '__Host-colipi-login';
const sessionCookie = '__Host-colipi-session';
const loginAge = 10 * 60;
const sessionAge = 12 * 60 * 60;
const callback = '/auth/google';
const tokenEndpoint = 'https://oauth2.googleapis.com/token';
const keyEndpoint = 'https://www.googleapis.com/oauth2/v3/certs';
const now = () => Math.floor(Date.now() / 1000);
const random = () => randomBytes(32).toString('base64url');
const decodeJson = value => JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
const forbidden = () => new PanelError(403, 'Esta cuenta no tiene acceso al panel.');

function cookie(request, name) {
  const prefix = name + '=';
  return request.headers.get('Cookie')?.split(';').map(value => value.trim())
    .find(value => value.startsWith(prefix))?.slice(prefix.length);
}

function redirect(location, cookies) {
  const headers = new Headers({ Location: location });
  for (const [name, value, age] of cookies) {
    headers.append('Set-Cookie', `${name}=${value}; Max-Age=${age}; Path=/; Secure; HttpOnly; SameSite=Lax`);
  }
  return new Response(null, { status: 303, headers });
}

export function googleLogin(request, env, requestGoogle = (url, options) => fetch(url, options)) {
  const clientId = env.COLIPI_OAUTH_CLIENT_ID;
  const clientSecret = env.COLIPI_OAUTH_CLIENT_SECRET;
  const secret = env.COLIPI_SESSION_SECRET;
  const redirectUri = env.COLIPI_PANEL_ORIGIN + callback;
  const listed = (env.COLIPI_PANEL_EMAILS ?? '').split(',').map(email => email.trim().toLowerCase()).filter(Boolean);
  const emails = new Set(listed);
  if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId ?? '') || !clientSecret ||
      !/^[\w-]{43}$/.test(secret ?? '') || !listed.length || listed.some(email => !/^[^\s@]+@gmail\.com$/.test(email))) {
    throw new PanelError(503, 'El acceso privado todavía está en configuración.');
  }
  const mac = (name, value) => createHmac('sha256', Buffer.from(secret, 'base64url')).update(`${name}.${value}`).digest();

  function issue(name, payload) {
    const value = Buffer.from(JSON.stringify(payload)).toString('base64url');
    return value + '.' + mac(name, value).toString('base64url');
  }

  function read(name) {
    const raw = cookie(request, name);
    if (!raw || raw.length > 2048 || !/^[\w-]+\.[\w-]{43}$/.test(raw)) return null;
    const [value, signature] = raw.split('.');
    if (!timingSafeEqual(Buffer.from(signature, 'base64url'), mac(name, value))) return null;
    try {
      const payload = decodeJson(value);
      return Number.isSafeInteger(payload.exp) && payload.exp > now() ? payload : null;
    } catch { return null; }
  }

  function start() {
    const state = random();
    const nonce = random();
    const verifier = random();
    const google = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    google.search = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: 'code',
      scope: 'openid email', state, nonce, prompt: 'select_account', code_challenge_method: 'S256',
      code_challenge: createHash('sha256').update(verifier).digest('base64url') });
    return redirect(google.href, [[loginCookie, issue(loginCookie, { state, nonce, verifier, exp: now() + loginAge }), loginAge]]);
  }

  async function finish(url) {
    const attempt = read(loginCookie);
    const code = url.searchParams.get('code');
    if (!attempt || url.searchParams.get('state') !== attempt.state || !code || code.length > 2048) {
      throw new PanelError(400, 'No se pudo completar el inicio de sesión. Vuelve a abrir el panel para reintentar.');
    }
    const params = new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri,
      code_verifier: attempt.verifier, grant_type: 'authorization_code' });
    let response;
    try {
      response = await requestGoogle(tokenEndpoint, { method: 'POST', signal: AbortSignal.timeout(6500), redirect: 'manual',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: params.toString() });
    } catch (error) {
      console.error('Panel Colipi: intercambio OAuth', error.name);
      throw new PanelError(503, 'No pudimos conectar con Google para iniciar sesión. Vuelve a abrir el panel.');
    }
    if (!response.ok) throw new PanelError(503, 'Google no pudo confirmar el inicio de sesión. Vuelve a abrir el panel.');
    const { id_token: jwt } = await response.json();
    if (typeof jwt !== 'string' || jwt.length > 8192 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(jwt)) throw forbidden();
    const [header, payload, signature] = jwt.split('.');
    let head, claims;
    try { head = decodeJson(header); claims = decodeJson(payload); }
    catch { throw forbidden(); }
    const email = typeof claims?.email === 'string' ? claims.email.toLowerCase() : '';
    if (head?.alg !== 'RS256' || typeof head.kid !== 'string' ||
      !['https://accounts.google.com', 'accounts.google.com'].includes(claims?.iss) || claims.aud !== clientId ||
      (claims.azp && claims.azp !== clientId) || !Number.isSafeInteger(claims.exp) || claims.exp <= now() ||
      !Number.isSafeInteger(claims.iat) || claims.iat > now() + 60 ||
      typeof claims.sub !== 'string' || !claims.sub || claims.nonce !== attempt.nonce || claims.email_verified !== true ||
      !emails.has(email)) throw forbidden();
    const keyResponse = await requestGoogle(keyEndpoint, { signal: AbortSignal.timeout(6500), redirect: 'manual' });
    if (!keyResponse.ok) throw new PanelError(503, 'Las claves de Google no están disponibles. Reintenta en un momento.');
    const { keys } = await keyResponse.json();
    const jwk = keys?.find(key => key.kid === head.kid && key.kty === 'RSA' && (!key.alg || key.alg === 'RS256'));
    if (!jwk) throw forbidden();
    const method = 'RSASSA-PKCS1-v1_5';
    const key = await crypto.subtle.importKey('jwk', jwk, { name: method, hash: 'SHA-256' }, false, ['verify']);
    if (!await crypto.subtle.verify(method, key, Buffer.from(signature, 'base64url'), Buffer.from(`${header}.${payload}`))) throw forbidden();
    return redirect('/', [[loginCookie, '', 0], [sessionCookie, issue(sessionCookie, { email, exp: now() + sessionAge }), sessionAge]]);
  }

  return { start, finish, authenticated: () => emails.has(read(sessionCookie)?.email) };
}
