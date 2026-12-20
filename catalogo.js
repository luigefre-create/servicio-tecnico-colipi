import { negocio } from './config.js';

export const categorias = ['Todos', 'Servicios Técnicos', 'Repuestos', 'Accesorios', 'Equipos Nuevos', 'Brother (A Pedido)'];
export const encabezadoCodigo = 'Codigo_Interno';
export const codigoProductoValido = codigo => /^[A-Z]{3}-\d{1,28}$/.test(codigo);
const columnas = ['ID', 'Categoria', 'Nombre', 'Descripcion', 'Precio', 'Stock', 'Stock_Minimo', 'Estado', 'Imagen'];
const fuente = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRkLMUj45Nln7PnbAZcLIsdHdkBvR88yUdKl_529rXhcnpcp181oW2onU6NS7qoyyl_Fh_ON9YVQY7B/pub?gid=0&single=true&output=csv';

export function leerCSV(csv) {
  const filas = [];
  let fila = [], celda = '', entreComillas = false;
  for (let i = 0; i < csv.length; i++) {
    const caracter = csv[i];
    if (caracter === '"') {
      if (entreComillas && csv[i + 1] === '"') {
        celda += '"';
        i++;
      } else if (entreComillas || !celda) entreComillas = !entreComillas;
      else celda += caracter;
    } else if (!entreComillas && (caracter === ',' || caracter === '\n' || caracter === '\r')) {
      fila.push(celda.trim());
      celda = '';
      if (caracter !== ',') {
        filas.push(fila);
        fila = [];
        if (caracter === '\r' && csv[i + 1] === '\n') i++;
      }
    } else celda += caracter;
  }
  if (entreComillas) throw new Error('CSV incompleto');
  fila.push(celda.trim());
  filas.push(fila);
  return filas.filter(registro => registro.some(Boolean));
}

export function urlHttps(valor) {
  try {
    const url = new URL(valor);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

function imagenSegura(valor) {
  const archivoLocal = /^(?:\.\/)?(?:img\/)?([\w.-]+\.(?:jpe?g|png|webp|avif|gif))$/i.exec(valor);
  if (!archivoLocal) return urlHttps(valor);
  const archivo = archivoLocal[1].replace(/^col(\d{2})(?=\.)/i, 'col-$1');
  return './img/' + (archivo.toLowerCase() === 'col-07.jpeg' ? 'col-07.jpeg.jpeg' : archivo);
}

const normalizar = texto => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\(\s+/g, '(');
export const prefijoCodigo = categoria => normalizar(categoria).slice(0, 3).toUpperCase();
const aliasCategorias = new Map([
  ['servicio tecnico', categorias[1]],
  ['respuestos', categorias[2]],
  ['maquinas', categorias[4]],
  ['brother (importacion a pedido)', categorias[5]],
]);
const entero = texto => /^\d+$/.test(texto) && Number.isSafeInteger(Number(texto)) ? Number(texto) : null;

const sinCodigoAnterior = texto => texto.replace(/\s*\(\s*c(?:ó|o)d(?:igo)?\.?\s*[:#]?\s*[a-z0-9-]+\s*\)/gi, '').trim();

export function presentarProducto(producto, usarCodigo = negocio.usarCodigoProducto) {
  if (producto.grupo === categorias[5] && /^combo máquina de coser$/i.test(producto.nombre)
      && /^combo máquina de coser [\w-]+ \+ overlock [\w-]+$/i.test(producto.descripcion)) {
    producto = { ...producto, nombre: producto.descripcion, descripcion: '' };
  }
  if (!usarCodigo) return { ...producto, codigoVisible: producto.id };
  const codigo = producto.codigoProducto ?? '';
  return {
    ...producto,
    nombre: sinCodigoAnterior(producto.nombre) || producto.nombre,
    descripcion: sinCodigoAnterior(producto.descripcion),
    codigoVisible: codigoProductoValido(codigo) && codigo.startsWith(prefijoCodigo(producto.grupo) + '-') ? codigo : '',
  };
}

export function interpretarCatalogo(csv) {
  const [encabezado = [], ...filas] = leerCSV(csv);
  const indices = columnas.map(columna => encabezado.findIndex(celda => normalizar(celda) === normalizar(columna)));
  if (indices.includes(-1)) throw new Error('Columnas de catálogo incompletas');
  const indiceCodigo = encabezado.findIndex(celda => normalizar(celda) === normalizar(encabezadoCodigo));
  const productos = new Map();
  for (const fila of filas) {
    const [id, categoria, nombre, descripcion, precio, stock, , estado, imagen] = indices.map(i => fila[i] ?? '');
    const categoriaNormalizada = normalizar(categoria);
    const grupo = aliasCategorias.get(categoriaNormalizada) ||
      categorias.slice(1).find(opcion => normalizar(opcion) === categoriaNormalizada);
    if (!id || !nombre || !grupo || productos.has(id)) continue;
    const unidades = entero(stock);
    const precioLimpio = precio.replace(/^\$\s*/, '');
    const valor = entero(/^\d{1,3}(?:\.\d{3})+$/.test(precioLimpio) ? precioLimpio.replaceAll('.', '') : precioLimpio);
    const estadoNormalizado = normalizar(estado);
    const disponibilidad = estadoNormalizado === 'agotado' ? 'Agotado'
      : estadoNormalizado === 'a pedido' || grupo === categorias[5] ? 'A pedido'
      : unidades === 0 && grupo !== categorias[1] ? 'Agotado' : 'Disponible';
    productos.set(id, {
      id, grupo, nombre, descripcion, codigoProducto: fila[indiceCodigo] ?? '', precio: valor || null, imagen: imagenSegura(imagen),
      disponibilidad, unidades: grupo === categorias[1] || disponibilidad === 'A pedido' ? null : unidades,
      bajoStock: disponibilidad === 'Disponible' && grupo !== categorias[1] &&
        unidades > 0 && unidades <= negocio.umbralUltimasUnidades,
    });
  }
  return [...productos.values()];
}

export async function cargarCatalogo() {
  const respuesta = await fetch(fuente, { cache: 'no-store', signal: AbortSignal.timeout(12000) });
  if (!respuesta.ok) throw new Error('Catálogo no disponible');
  return interpretarCatalogo(await respuesta.text());
}
