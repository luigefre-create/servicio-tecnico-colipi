import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { atenderCatalogo, derivar, validar } from './fuente-catalogo.mjs';
import { leerPublico, leerCSV } from './catalogo-publico.js';

const csv = [
  'ID,Categoria,Nombre,Descripcion,Precio,Stock,Stock_Minimo,Estado,Imagen,Codigo_Interno,Privado',
  'A,Repuestos,Prueba,"Línea, uno ""OK""\ny dos",12345,2,875432,,img/col-01.jpeg,REP-001,CONFIDENCIAL',
  'B,Accesorios,Agotado,Consulta,1000,0,20,,,ADMINISTRATIVO,',
  'C,Repuestos,Pausa,Consulta,1000,10,5,Agotado,,,',
  'D,Servicio Tecnico,Taller,Consulta,0,0,2,,,,',
  'E,Brother (A Pedido),Equipo,Consulta,1000,0,2,,,,',
  'F,Repuestos,Desconocido,Consulta,1000,,2,,,,',
  'G,Repuestos,Sin nombre de código,Consulta,2500,1500,2,,javascript:alert(1),ACC-002,',
].join('\n');

test('lista permitida, código comercial, campos entrecomillados y filas ambiguas', () => {
  const { texto } = derivar(csv);
  assert.doesNotMatch(texto, /Stock|Codigo_Interno|875432|CONFIDENCIAL|ADMINISTRATIVO|ACC-002|javascript:/i);
  assert.equal(leerCSV(texto)[0].length, 9);
  const [a,b,c,d,e,f] = leerPublico(texto);
  assert.equal(a.codigoVisible, 'REP-001');
  assert.equal(a.descripcion, 'Línea, uno "OK"\ny dos');
  assert.equal(a.bajoStock, true);
  assert.deepEqual([b,c,d,e,f].map(p=>p.disponibilidad), ['Agotado','Agotado','Disponible','A pedido','Por confirmar']);
  assert.throws(() => derivar(csv + '\nA,Repuestos,Duplicado'));
  assert.throws(() => leerPublico(csv));
});

test('topes, consultas, entradas no válidas y cambios privados sin huella pública', () => {
  const { limites, version } = derivar(csv);
  assert.equal(version, derivar(csv.replace(',2,875432,', ',3,875433,')).version);
  assert.deepEqual(validar([['A',1]],limites), ['aceptada']);
  assert.deepEqual(validar([['A',2]],limites), ['limite']);
  assert.deepEqual(validar([['A',3]],limites), ['excede']);
  for (const id of 'BCDEFG') assert.deepEqual(validar([[id,999]],limites),['limite']);
  for (const input of [[],null,{},[['A',1],['A',2]],[['X',1]],[['A',1,'extra']], ...[0,-1,1.5,1000,'1',true].map(n=>[['A',n]])]) {
    assert.equal(validar(input,limites),null);
  }
});

test('HTTP solo lectura, cambio de existencias, precio obsoleto y error del origen', async t => {
  let actual = csv;
  const server = http.createServer((req,res)=>atenderCatalogo(req,res,req.url,async()=>{
    if (!actual) throw new Error('CONFIDENCIAL');
    return actual;
  }));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  const respuesta = await fetch(base+'/api/catalogo.csv');
  assert.equal(respuesta.headers.get('cache-control'),'no-store');
  const version = respuesta.headers.get('x-catalogo');
  const post = body => fetch(base+'/api/cantidades',{method:'POST',body,headers:{'Content-Type':'application/json','X-Catalogo':version}});
  assert.equal((await fetch(base+'/api/privado')).status,404);
  assert.equal((await post('invalido')).status,400);
  assert.equal((await post('x'.repeat(16385))).status,413);
  const pedido = JSON.stringify([['A',2]]);
  assert.deepEqual(await (await post(pedido)).json(),['limite']);
  actual=csv.replace(',2,875432,',',1,875432,');
  assert.deepEqual(await (await post(pedido)).json(),['excede']);
  actual=csv.replace('12345','12346');
  assert.equal((await post(pedido)).status,409);
  actual=null;
  const error=await post(pedido);
  assert.equal(error.status,503);
  assert.equal(await error.text(),'');
});

test('capacidad de 200, sin cantidades privadas y sin datos personales en la validación', () => {
  const lineas = Array.from({ length: 200 }, (_, i) => ['COL-' + (i+1), 1]);
  const maestro = [csv.split('\n')[0], ...lineas.map(([id]) =>
    [id,'Repuestos','Producto','Descripción',990,52431,27111,'','','',''].join(','))].join('\n');
  const { texto, limites } = derivar(maestro);
  assert.equal(leerPublico(texto).length, 200);
  assert.doesNotMatch(texto, /52431|27111/);
  assert.equal(validar(lineas, limites).length, 200);
  assert.equal(validar([...lineas, ['otro',1]], limites), null);
  assert.equal(validar([{ nombre: 'Prueba' }], limites), null);
});
