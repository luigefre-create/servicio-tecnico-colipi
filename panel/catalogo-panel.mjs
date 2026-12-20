import { createHash, sign as rsaSign } from 'node:crypto';
import { categorias, codigoProductoValido, encabezadoCodigo, interpretarCatalogo, prefijoCodigo } from '../catalogo.js';

export const headers = ['ID', 'Categoria', 'Nombre', 'Descripcion', 'Precio', 'Stock', 'Stock_Minimo', 'Estado', 'Imagen'];
const categoryValues = Object.fromEntries(categorias.slice(1).map((name, index) => [
  name, ['Servicio Tecnico', 'Repuestos', 'Accesorios', 'Maquinas', 'Brother ( Importacion A Pedido)'][index],
]));
const editColumns = { categoria: 1, descripcion: 3, precio: 4, stock: 5, stockMinimo: 6, estado: 7, codigoProducto: 9 };
const colLetter = 'ABCDEFGHIJ';
const prefijos = Object.fromEntries(categorias.slice(1).map(categoria => [categoria, prefijoCodigo(categoria)]));
const stateValues = new Set(['', 'Disponible', 'Agotado']);

export class PanelError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const string = value => String(value ?? '');
const clean = value => string(value).trim();
const toCsv = (rows, width) => rows.map(row => row.slice(0, width)
  .map(value => '"' + string(value).replaceAll('"', '""') + '"').join(',')).join('\n');
const asInteger = value => {
  const text = clean(value);
  const n = Number(text);
  return /^\d+$/.test(text) && Number.isSafeInteger(n) ? n : null;
};
const fingerprint = (row, width) => createHash('sha256')
  .update(JSON.stringify(Array.from({ length: width }, (_, index) => row[index] ?? '')))
  .digest('base64url');

function view(rows) {
  if (!headers.every((h, index) => clean(rows[0]?.[index]).toLowerCase() === h.toLowerCase())) {
    throw new PanelError(503, 'La estructura de Catalogo cambió. Revisa sus nueve encabezados.');
  }
  const hasCode = clean(rows[0]?.[9]).toLowerCase() === encabezadoCodigo.toLowerCase();
  const width = hasCode ? 10 : 9;
  const counts = new Map();
  for (const row of rows.slice(1)) {
    const id = clean(row[0]);
    if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const parsed = new Map(interpretarCatalogo(toCsv(rows, width)).map(product => [product.id, product]));
  const result = [];
  for (let index = 1; index < rows.length; index++) {
    const row = rows[index];
    const id = clean(row[0]);
    const publicProduct = parsed.get(id);
    if (counts.get(id) !== 1 || !publicProduct) continue;
    const imagen = publicProduct.imagen;
    result.push({
      row: index + 1,
      product: {
        id, nombre: publicProduct.nombre, categoria: publicProduct.grupo,
        descripcion: clean(row[3]), precio: publicProduct.precio ?? (asInteger(row[4]) === 0 ? 0 : null),
        stock: asInteger(row[5]), stockMinimo: asInteger(row[6]), estado: clean(row[7]),
        disponibilidad: publicProduct.disponibilidad,
        imagen: imagen.startsWith('./img/') ? imagen.slice(1) : '',
        codigoProducto: hasCode ? clean(row[9]) : null,
        version: fingerprint(row, width),
      },
    });
  }
  return result;
}

function normalizeChanges(changes, current, rows, currentRow) {
  if (!changes || Array.isArray(changes) || typeof changes !== 'object') {
    throw new PanelError(400, 'Indica los campos que quieres guardar.');
  }
  const entries = Object.entries(changes);
  if (!entries.length || entries.some(([key]) => !Object.hasOwn(editColumns, key))) {
    throw new PanelError(400, 'Solo se pueden guardar los campos habilitados del formulario.');
  }
  const newCategory = Object.hasOwn(changes, 'categoria') ? changes.categoria : current.categoria;
  if (typeof newCategory !== 'string' || !Object.hasOwn(categoryValues, newCategory)) throw new PanelError(400, 'Selecciona una categoría del catálogo.');
  const prefix = prefijos[newCategory] + '-';
  if (!Object.hasOwn(changes, 'codigoProducto') && current.codigoProducto && newCategory !== current.categoria) {
    if (!codigoProductoValido(current.codigoProducto)) throw new PanelError(400, 'Corrige el número del código antes de cambiar la categoría.');
    entries.push(['codigoProducto', prefix + current.codigoProducto.slice(4)]);
  }
  const values = [];
  for (const [key, value] of entries) {
    let normalized;
    if (key === 'categoria') {
      normalized = categoryValues[value];
    } else if (key === 'codigoProducto') {
      if (current.codigoProducto === null) throw new PanelError(409, 'La columna de código todavía no está habilitada.');
      if (typeof value !== 'string' || (value && (!codigoProductoValido(value) || !value.startsWith(prefix)))) {
        throw new PanelError(400, 'Escribe un número de hasta 28 dígitos con el prefijo de la categoría.');
      }
      if (value && value !== current.codigoProducto && rows.some((row, index) => index > 0 && index + 1 !== currentRow && clean(row[9]).toUpperCase() === value)) {
        throw new PanelError(422, 'Ese código ya pertenece a otro producto. Elige otro número.');
      }
      normalized = value;
    } else if (key === 'descripcion') {
      if (typeof value !== 'string' || value.length > 1000) throw new PanelError(400, 'La descripción admite hasta 1000 caracteres.');
      normalized = value.trim();
    } else if (key === 'estado') {
      if (!stateValues.has(value)) throw new PanelError(400, 'Selecciona un estado permitido.');
      normalized = value;
    } else {
      const max = key === 'precio' ? 999999999 : 999999;
      if (value !== null && (!Number.isInteger(value) || value < 0 || value > max)) {
        throw new PanelError(400, 'Usa valores enteros no negativos para precio y existencias.');
      }
      normalized = value ?? '';
    }
    if (value !== current[key]) values.push({ column: editColumns[key], value: normalized });
  }
  return values;
}

export function catalogService(storage, demo = false) {
  let lastWrite = Promise.resolve();
  async function update(id, input) {
    if (typeof input?.version !== 'string' || !/^[\w-]{43}$/.test(input.version)) {
      throw new PanelError(400, 'Abre el producto para recuperar una versión válida.');
    }
    const rows = await storage.read();
    const record = view(rows).find(item => item.product.id === id);
    if (!record) throw new PanelError(404, 'El producto ya no está disponible para edición.');
    if (record.product.version !== input.version) {
      throw new PanelError(409, 'El producto cambió desde que lo abriste.');
    }
    const changes = normalizeChanges(input.cambios, record.product, rows, record.row);
    if (!changes.length) return record.product;
    await storage.write(record.row, changes);
    const updated = view(await storage.read()).find(item => item.product.id === id);
    if (!updated) throw new PanelError(409, 'El catálogo cambió durante la actualización. Vuelve a cargarlo.');
    return updated.product;
  }

  return {
    async list() {
      return { demo, categorias: categorias.slice(1), prefijos, productos: view(await storage.read()).map(row => row.product) };
    },
    save(id, input) {
      const pending = lastWrite.then(() => update(id, input));
      lastWrite = pending.catch(() => {});
      return pending;
    },
  };
}

export function demoStorage() {
  const examples = [
    ['DEMO-01', 'Accesorios', 'Aguja a mano', 'Agujas para costura a mano', 1000, 0, 2, 'Agotado', 'img/col-01.jpeg'],
    ['DEMO-02', 'Accesorios', 'Huincha de medir', 'Huincha de medir flexible', 2500, 4, 2, 'Disponible', 'img/col-02.jpeg'],
    ['DEMO-03', 'Accesorios', 'Tiza para tela', 'Tiza para marcar moldes', 1500, 8, 2, 'Disponible', 'img/col-03.jpeg'],
    ['DEMO-04', 'Repuestos', 'Carrete metálico', 'Carrete para máquina doméstica', 1250, 2, 3, '', 'img/col-32.jpeg', 'REP-004'],
    ['DEMO-05', 'Servicio Tecnico', 'Mantención preventiva', 'Limpieza y revisión de máquina', 0, '', '', '', ''],
    ['DEMO-06', 'Maquinas', 'Máquina de coser portátil', 'Máquina compacta de costura', 39990, 4, 1, '', 'img/col-33.jpeg'],
    ['DEMO-07', 'Brother ( Importacion A Pedido)', 'Máquina Brother a pedido', 'Consulta disponibilidad y plazo', 0, '', '', '', ''],
    ['DEMO-08', 'Repuestos', 'Prensatelas zigzag', 'Prensatelas para uso doméstico', 3290, 3, 2, '', 'img/col-41.jpeg'],
    ['DEMO-09', 'Accesorios', 'Cortador rotativo', 'Cortador para tela', 8990, 6, 2, '', 'img/col-29.jpeg'],
  ];
  const rows = [[...headers, encabezadoCodigo], ...examples];
  for (let index = examples.length + 1; index <= 53; index++) {
    const example = examples[(index - 1) % examples.length];
    rows.push(['DEMO-' + String(index).padStart(2, '0'), example[1], example[2] + ' · modelo ' + index,
      ...example.slice(3, 9)]);
  }
  return {
    async read() { return structuredClone(rows); },
    async write(row, changes) {
      for (const { column, value } of changes) rows[row - 1][column] = value;
    },
  };
}

const tab = 'Catalogo';
const apiRoot = 'https://sheets.googleapis.com/v4/spreadsheets/';
const tokenUrl = 'https://oauth2.googleapis.com/token';
const scope = 'https://www.googleapis.com/auth/spreadsheets';
const fetchSignal = () => AbortSignal.timeout(8500);

export function googleStorage({ spreadsheetId, token, request = fetch }) {
  if (!/^[\w-]+$/.test(spreadsheetId ?? '') || typeof token !== 'function') throw new Error('Configura el libro de Google Sheets.');
  const root = apiRoot + spreadsheetId;
  let checkedTab = false;
  async function call(url, options = {}) {
    const response = await request(url, {
      ...options, signal: fetchSignal(), redirect: 'manual',
      headers: { Authorization: 'Bearer ' + await token(), ...options.headers },
    });
    if (!response.ok) throw new PanelError(503, 'Google Sheets no confirmó la operación. Vuelve a cargar antes de reintentar.');
    return response.json();
  }

  return {
    async read() {
      if (!checkedTab) {
        const meta = await call(root + '?fields=sheets.properties(sheetId,title)');
        if (!meta.sheets?.some(sheet => sheet.properties?.title === tab && sheet.properties.sheetId === 0)) {
          throw new PanelError(503, 'La pestaña Catalogo debe conservar el gid 0.');
        }
        checkedTab = true;
      }
      const data = await call(root + '/values/' + encodeURIComponent(tab + '!A:J') + '?valueRenderOption=UNFORMATTED_VALUE');
      return data.values ?? [];
    },
    async write(row, changes) {
      const data = changes.map(({ column, value }) => ({ range: tab + '!' + colLetter[column] + row, values: [[value]] }));
      await call(root + '/values:batchUpdate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ valueInputOption: 'RAW', data }),
      });
    },
  };
}

export function serviceToken({ email, privateKey, request = fetch, soloLectura = false }) {
  if (!email || !privateKey) throw new Error('Configura la cuenta de servicio de Google.');
  let access;
  let expires = 0;
  let pending;
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  async function refresh() {
    const now = Math.floor(Date.now() / 1000);
    const message = encode({ alg: 'RS256', typ: 'JWT' }) + '.' +
      encode({ iss: email, scope: soloLectura ? scope + '.readonly' : scope, aud: tokenUrl, iat: now, exp: now + 3600 });
    const assertion = message + '.' + rsaSign('RSA-SHA256', Buffer.from(message), privateKey).toString('base64url');
    const response = await request(tokenUrl, {
      method: 'POST', signal: fetchSignal(), redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    });
    if (!response.ok) throw new PanelError(503, 'No se pudo autenticar el acceso a Google Sheets.');
    const body = await response.json();
    if (typeof body.access_token !== 'string' || !body.access_token || !Number.isFinite(body.expires_in)) {
      throw new PanelError(503, 'Google Sheets no devolvió una credencial válida.');
    }
    access = body.access_token;
    expires = now + body.expires_in - 60;
    return access;
  }
  return async () => {
    if (expires > Date.now() / 1000) return access;
    pending ??= refresh().finally(() => { pending = undefined; });
    return pending;
  };
}
