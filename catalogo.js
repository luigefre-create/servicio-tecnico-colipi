import { negocio } from './config.js';
import { categorias, leerCSV, imagenSegura, normalizar } from './catalogo-publico.js';
export * from './catalogo-publico.js';

export const encabezadoCodigo = 'Codigo_Interno';
const columnas = ['ID', 'Categoria', 'Nombre', 'Descripcion', 'Precio', 'Stock', 'Stock_Minimo', 'Estado', 'Imagen'];

const aliasCategorias = new Map([
  ['servicio tecnico', categorias[1]],
  ['respuestos', categorias[2]],
  ['maquinas', categorias[4]],
  ['brother (importacion a pedido)', categorias[5]],
]);
const entero = texto => /^\d+$/.test(texto) && Number.isSafeInteger(Number(texto)) ? Number(texto) : null;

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
