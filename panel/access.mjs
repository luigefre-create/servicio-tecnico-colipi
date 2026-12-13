import { createPublicKey, verify } from "node:crypto";
import { PanelError } from "./catalogo-panel.mjs";

const denied = () => new PanelError(403, "Esta cuenta no tiene acceso al panel.");

export function privateAccess({ issuer, audience, emails, request = fetch }) {
  if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer ?? '') ||
      !audience || !Array.isArray(emails) || !emails.length) throw new Error('Configura Cloudflare Access y los correos autorizados.');
  const allowed = new Set(emails.map(email => email.toLowerCase()));
  let keys = new Map();
  let expires = 0;
  let lastRefresh = 0;
  let refreshing;

  async function loadKeys() {
    lastRefresh = Date.now();
    const response = await request(issuer + '/cdn-cgi/access/certs', { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error('No se pudieron verificar las claves de acceso.');
    const { keys: values } = await response.json();
    keys = new Map(values.filter(key => key.kty === 'RSA' && (!key.alg || key.alg === 'RS256'))
      .map(key => [key.kid, createPublicKey({ key, format: 'jwk' })]));
    expires = Date.now() + 5 * 60_000;
  }

  return async req => {
    const token = req.headers.get?.('cf-access-jwt-assertion') ?? req.headers['cf-access-jwt-assertion'];
    if (typeof token !== 'string' || token.length > 8192 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) throw denied();
    try {
      const [head, claims, signature] = token.split('.');
      const read = value => JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
      const header = read(head);
      const payload = read(claims);
      const now = Math.floor(Date.now() / 1000);
      if (header.alg !== 'RS256' || typeof header.kid !== 'string' || payload.iss !== issuer ||
          ![payload.aud].flat().includes(audience) || !Number.isFinite(payload.exp) || payload.exp <= now ||
          (payload.nbf !== undefined && (!Number.isFinite(payload.nbf) || payload.nbf > now)) ||
          !allowed.has(typeof payload.email === 'string' ? payload.email.toLowerCase() : '')) throw denied();
      if (Date.now() >= expires || (!keys.has(header.kid) && Date.now() - lastRefresh > 5000)) {
        if (!refreshing && Date.now() - lastRefresh >= 1000) refreshing = loadKeys().finally(() => { refreshing = undefined; });
        if (refreshing) await refreshing;
      }
      const key = keys.get(header.kid);
      if (Date.now() >= expires || !key || !verify('RSA-SHA256', Buffer.from(head + '.' + claims), key,
        Buffer.from(signature, 'base64url'))) throw denied();
    } catch {
      throw denied();
    }
  };
}
