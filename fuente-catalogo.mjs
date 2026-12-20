import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { categorias, camposPublicos, interpretarCatalogo, leerCSV, presentarProducto } from './catalogo.js';
import { negocio } from './config.js';
import { googleStorage, serviceToken } from './panel/catalogo-panel.mjs';

const filaCSV = fila => fila.map(valor => '"' + String(valor ?? '').replaceAll('"', '""') + '"').join(',');
const serializar = filas => filas.map(filaCSV).join('\r\n');

export function lectorPrivado(env) {
  if (env.COLIPI_CSV_LOCAL) return () => readFile(env.COLIPI_CSV_LOCAL, 'utf8');
  const token = serviceToken({ email: env.COLIPI_CLIENT_EMAIL, privateKey: env.COLIPI_PRIVATE_KEY, soloLectura: true });
  const origen = googleStorage({ spreadsheetId: env.COLIPI_SPREADSHEET_ID, token });
  return async () => serializar(await origen.read());
}

export function derivar(csv) {
  const [cabecera, ...filas] = leerCSV(csv);
  const columna = cabecera?.findIndex(c => c.toLowerCase() === 'id');
  if (columna == null || columna < 0) throw new Error('Falta ID');
  const ids = new Set();
  for (const fila of filas) {
    const id = fila[columna];
    if (!id) continue;
    if (ids.has(id)) throw new Error('ID duplicado');
    ids.add(id);
  }
  const limites = new Map();
  const publicas = interpretarCatalogo(csv).map(p => {
    const consulta = p.grupo === categorias[1] || p.disponibilidad !== 'Disponible';
    const estado = !consulta && p.unidades === null ? 'Por confirmar' : p.disponibilidad;
    limites.set(p.id, consulta || p.unidades === null ? 999 : Math.min(999, p.unidades));
    const codigo = negocio.usarCodigoProducto ? presentarProducto(p).codigoVisible : '';
    const imagen = p.imagen.startsWith('./img/') ? p.imagen : '';
    return [p.id, p.grupo, p.nombre, p.descripcion, p.precio, estado, Number(p.bajoStock), imagen, codigo];
  });
  const texto = serializar([camposPublicos, ...publicas]);
  const version = createHash('sha256').update(texto).digest('hex');
  return { texto, version, limites };
}

export function validar(lineas, limites) {
  if (!Array.isArray(lineas) || !lineas.length || lineas.length > 200) return null;
  const vistos = new Set();
  const estados = [];
  for (const linea of lineas) {
    if (!Array.isArray(linea) || linea.length !== 2) return null;
    const [id, cantidad] = linea;
    if (!limites.has(id) || vistos.has(id) || !Number.isSafeInteger(cantidad) || cantidad < 1 || cantidad > 999) return null;
    vistos.add(id);
    const maximo = limites.get(id);
    estados.push(cantidad > maximo ? 'excede' : cantidad === maximo ? 'limite' : 'aceptada');
  }
  return estados;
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
