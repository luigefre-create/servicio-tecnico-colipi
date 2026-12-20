export function onRequestGet() {
  return new Response('google-site-verification: googledf1208f3be33a272.html', {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' },
  });
}