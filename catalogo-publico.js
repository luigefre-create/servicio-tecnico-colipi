import { negocio } from './config.js';

export const categorias = ['Todos', 'Servicios Técnicos', 'Repuestos', 'Accesorios', 'Equipos Nuevos', 'Brother (A Pedido)'];
export const codigoProductoValido = codigo => /^[A-Z]{3}-\d{1,28}$/.test(codigo);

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

export function imagenSegura(valor) {
  const archivoLocal = /^(?:\.\/)?(?:img\/)?([\w.-]+\.(?:jpe?g|png|webp|avif|gif))$/i.exec(valor);
  if (!archivoLocal) return urlHttps(valor);
  const archivo = archivoLocal[1].replace(/^col(\d{2})(?=\.)/i, 'col-$1');
  return './img/' + (archivo.toLowerCase() === 'col-07.jpeg' ? 'col-07.jpeg.jpeg' : archivo);
}

export const normalizar = texto => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\(\s+/g, '(');
export const prefijoCodigo = categoria => normalizar(categoria).slice(0, 3).toUpperCase();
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

export const camposPublicos = ['ID', 'Categoria', 'Nombre', 'Descripcion', 'Precio', 'Disponibilidad', 'Ultimas', 'Imagen', 'Codigo_Comercial'];

export function leerPublico(csv) {
  const [cabecera, ...filas] = leerCSV(csv);
  if (cabecera?.join('|') !== camposPublicos.join('|')) throw new Error('Formato de catálogo inválido');
  const ids = new Set();
  return filas.map(fila => {
    const [id, grupo, nombre, descripcion, importe, disponibilidad, ultimas, foto, codigoProducto] = fila;
    if (fila.length !== camposPublicos.length || !id || ids.has(id) || !nombre ||
        !categorias.slice(1).includes(grupo) || !['Disponible','Agotado','A pedido','Por confirmar'].includes(disponibilidad) ||
        !['0','1'].includes(ultimas) || (importe && (!/^\d+$/.test(importe) || !Number.isSafeInteger(Number(importe))))) {
      throw new Error('Ficha pública inválida');
    }
    ids.add(id);
    return presentarProducto({ id, grupo, nombre, descripcion, precio: Number(importe) || null,
      disponibilidad, bajoStock: ultimas === '1', imagen: imagenSegura(foto), codigoProducto });
  });
}

export async function cargarCatalogo() {
  const respuesta = await fetch('./api/catalogo.csv', { cache: 'no-store', signal: AbortSignal.timeout(12000) });
  const version = respuesta.headers.get('X-Catalogo');
  if (!respuesta.ok || !version) throw new Error('Catálogo no disponible');
  return { productos: leerPublico(await respuesta.text()), version };
}

export async function validarCantidades(seleccion, version) {
  const respuesta = await fetch('./api/cantidades', {
    method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(12000),
    headers: { 'Content-Type': 'application/json', 'X-Catalogo': version },
    body: JSON.stringify([...seleccion]),
  });
  if (respuesta.status === 409) return null;
  if (!respuesta.ok) throw new Error('Validación no disponible');
  const estados = await respuesta.json();
  if (!Array.isArray(estados) || estados.length !== seleccion.size ||
      estados.some(e => !['aceptada', 'limite', 'excede'].includes(e))) throw new Error('Respuesta inválida');
  return estados;
}
