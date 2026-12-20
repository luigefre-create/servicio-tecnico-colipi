import http from 'node:http';
import {createReadStream, statSync, readFileSync} from 'node:fs';
import {extname} from 'node:path';
import { atenderCatalogo, lectorPrivado } from './fuente-catalogo.mjs';
const leer = lectorPrivado(process.env);
const root = new URL('./.pages-public/', import.meta.url);
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.txt':'text/plain','.webmanifest':'application/manifest+json','.mp4':'video/mp4','.jpeg':'image/jpeg','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const aviso = process.argv.includes('--aviso');
const base = process.argv.includes('--entrega-03') ? '/colipi/entrega-03/' : '/';
let hora;
const script = `<script>
function registrar(e) {
  if (!e.isTrusted || document.visibilityState !== 'visible') return;
  for (const tipo of ['click','pointerup','keydown']) document.removeEventListener(tipo, registrar, true);
  fetch('./primera-visita', {method:'POST', keepalive:true, credentials:'omit', referrerPolicy:'no-referrer'}).catch(()=>{});
}
for (const tipo of ['click','pointerup','keydown']) document.addEventListener(tipo, registrar, true);
</script>`;
export const server = http.createServer((req,res)=>{
  res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');
  const ruta = req.url.split('?')[0];
  if (ruta !== '/robots.txt' && !ruta.startsWith(base)) return res.writeHead(404).end();
  const path = ruta === '/robots.txt' ? ruta : '/' + ruta.slice(base.length);
  res.setHeader('Cache-Control','no-store');
  if (path.startsWith('/api/')) return atenderCatalogo(req, res, path, leer);
  if (aviso && path === '/primera-visita' && req.method === 'POST' && req.headers['sec-fetch-site'] === 'same-origin') {
    if (!hora) {
      hora = new Date().toLocaleTimeString('es-CL',{timeZone:'America/Santiago',hour12:false});
      console.log('Primera interacción (Chile)',hora);
      server.emit('primera',hora);
    }
    return res.writeHead(204).end();
  }
  const file = path === '/' ? 'index.html' : path.slice(1);
  const type = types[extname(file)];
  if (!['GET','HEAD'].includes(req.method) || !type || !/^(img\/)?[\w.-]+$/.test(file)) return res.writeHead(404).end();
  const url = new URL(file,root);
  const size = statSync(url,{throwIfNoEntry:false})?.size;
  if (!size) return res.writeHead(404).end();
  res.setHeader('Content-Type',type);
  if (aviso && file === 'index.html') return res.end(readFileSync(url,'utf8').replace('</body>',script+'</body>'));
  let start = 0, end = size-1;
  res.setHeader('Accept-Ranges','bytes');
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
  if (range) {
    start = Number(range[1]);
    if (range[2]) end = Math.min(end,Number(range[2]));
    if (start>end) return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
    res.statusCode = 206;
    res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
  }
  res.setHeader('Content-Length',end-start+1);
  if (req.method==='HEAD') return res.end();
  const stream = createReadStream(url,{start,end});
  res.on('close',()=>stream.destroy());
  stream.on('error',()=>res.destroy()).pipe(res);
});
server.listen(base !== '/' ? 5519 : aviso ? 4174 : 4193,'127.0.0.1');
