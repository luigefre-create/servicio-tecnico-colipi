import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { catalogService, headers } from '../panel/catalogo-panel.mjs';
import { serializar } from '../catalogo-servidor.mjs';
import { leerPublico } from '../catalogo-publico.js';
import { crearWorker } from './worker.mjs';

const libre = { limit: async () => ({ success: true }) };
const env = { CATALOGO: libre, CANTIDADES: libre };
const url = 'https://local.test/api/';
const consulta = (version, lineas) => new Request(url + 'cantidades', {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Catalogo': version },
  body: JSON.stringify(lineas),
});

test('panel y Worker comparten la lectura, sin escribir en el maestro', async t => {
  const filas = process.env.COLIPI_PRUEBA_JSON
    ? JSON.parse(await readFile(process.env.COLIPI_PRUEBA_JSON, 'utf8'))
    : [headers, ['COL-01','Repuestos','Pieza','Prueba',1500,8,1,'Disponible','img/col-01.jpeg']];
  const memoria = {
    async read() { return structuredClone(filas); },
    async write(row, cambios) {
      for (const { column, value } of cambios) filas[row - 1][column] = value;
    },
  };
  const panel = catalogService(memoria);
  const worker = crearWorker(() => async () => serializar(await memoria.read()));
  const cargar = () => worker.fetch(new Request(url + 'catalogo.csv'), env);
  const inicial = await cargar();
  const csv = await inicial.text();
  assert.ok(!/stock|codigo_interno/i.test(csv.split('\n')[0]));
  const productos = leerPublico(csv);
  const lista = (await panel.list()).productos;
  t.diagnostic('Fichas públicas / panel: ' + productos.length + ' / ' + lista.length);
  assert.ok(productos.length && productos.length === lista.length);
  const item = lista.find(p => p.categoria === 'Repuestos' && p.stock > 0 && p.estado !== 'Agotado');
  assert.ok(item);
  const guardar = (p, cambios) => panel.save(p.id, { version: p.version, cambios });
  const a = await guardar(item, { stock: 998 });
  const version = (await cargar()).headers.get('X-Catalogo');
  const validar = n => worker.fetch(consulta(version, [[item.id,n]]), env);
  assert.deepEqual(await (await validar(998)).json(), ['limite']);
  const b = await guardar(a, { stock: 999 });
  assert.deepEqual(await (await validar(998)).json(), ['aceptada']);
  const c = await guardar(b, { precio: b.precio + 1 });
  assert.equal((await validar(1)).status, 409);
  const nueva = (await cargar()).headers.get('X-Catalogo');
  const d = await guardar(c, { estado: 'Agotado' });
  assert.notEqual((await cargar()).headers.get('X-Catalogo'), nueva);
  await guardar(d, { estado: 'Disponible' });
  assert.equal((await cargar()).headers.get('X-Catalogo'), nueva);
});

test('límite, entrada inválida y fallo de lectura sin datos internos', async () => {
  let lecturas = 0;
  const worker = crearWorker(() => async () => { lecturas++; throw Error('privado'); });
  const pedir = (x, e = env) => worker.fetch(consulta('a'.repeat(64), x), e);
  const limitado = await pedir([['A',1]], { CANTIDADES: { limit: async () => ({success:false}) } });
  assert.equal(limitado.status,429);
  assert.equal(limitado.headers.get('Retry-After'),'60');
  assert.equal((await pedir([['A',1],['A',1]])).status,400);
  assert.equal((await pedir('x'.repeat(17000))).status,413);
  assert.equal(lecturas,0);
  const error = await pedir([['A',1]]);
  assert.equal(error.status,503);
  assert.equal(await error.text(),'');
});
