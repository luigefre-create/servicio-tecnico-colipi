import { cargarCatalogo, categorias, validarCantidades, urlHttps } from './catalogo-publico.js';
import { negocio } from './config.js';

const porId = id => document.getElementById(id);
const moneda = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' });
const formato = valor => moneda.format(valor);
const whatsapp = (telefono, mensaje) => 'https://wa.me/' + telefono + '?text=' + encodeURIComponent(mensaje);
const claveSeleccion = 'colipi-cotizacion';
const fichasPorBloque = 6;
const enLimite = new Set();
let versionCatalogo;
let cola = Promise.resolve();
let revision = 0;
const precioUnitario = producto => producto.precio === null ? 'A consultar' : formato(producto.precio);
const nombreConCodigo = producto => producto.nombre + (producto.codigoVisible ? ' · ' + producto.codigoVisible : '');
let productos = [];
let filtro = categorias[0];
let paginaCatalogo = 0;
let paginaBrother = 0;
let estadoCarga = 'Cargando catálogo…';
let seleccion = new Map();
let temporizadorAviso;
let detalleMensaje = '';

function crear(etiqueta, texto, clase) {
  const nodo = document.createElement(etiqueta);
  if (texto) nodo.textContent = texto;
  if (clase) nodo.className = clase;
  return nodo;
}

function boton(texto, clase, accion) {
  const elemento = crear('button', texto, 'boton ' + clase);
  elemento.type = 'button';
  elemento.addEventListener('click', accion);
  return elemento;
}

try {
  const guardado = JSON.parse(localStorage.getItem(claveSeleccion) || '[]');
  seleccion = new Map(guardado.filter(item => Array.isArray(item) && typeof item[0] === 'string' &&
    Number.isSafeInteger(item[1]) && item[1] > 0 && item[1] <= 999));
} catch {
  seleccion = new Map();
}

function avisar(mensaje) {
  const aviso = porId('aviso-cotizador');
  const estado = porId('estado-cantidades');
  estado.textContent = mensaje;
  estado.hidden = !mensaje;
  aviso.textContent = porId('cotizador').open ? '' : mensaje;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => { aviso.textContent = ''; }, 4200);
}

function ajustar(producto, delta) {
  if (delta > 0) {
    const turno = revision;
    cola = cola.then(async () => {
      if (turno !== revision) return;
      const cantidad = (seleccion.get(producto.id) || 0) + 1;
      const maximo = 'Cantidad máxima para ' + producto.nombre + '.';
      if (cantidad > 999) return avisar(maximo);
      const estados = await validarCantidades(new Map([[producto.id, cantidad]]), versionCatalogo);
      if (turno !== revision) return;
      if (!estados) return refrescarSeleccion();
      if (estados[0] === 'excede') {
        if (enLimite.has(producto.id)) return avisar(maximo);
        return refrescarSeleccion();
      }
      if (estados[0] === 'limite') enLimite.add(producto.id);
      else enLimite.delete(producto.id);
      seleccion.set(producto.id, cantidad);
      guardarSeleccion();
      mostrarCotizador();
      avisar('Agregado a tu cotización. ' + producto.nombre + ' · ' + cantidad);
    }).catch(() => avisar('No se pudo validar la cantidad. Revisa tu conexión e intenta nuevamente.'));
    return;
  }
  revision++;
  enLimite.delete(producto.id);
  avisar('');
  const cantidad = (seleccion.get(producto.id) || 0) + delta;
  if (cantidad > 0) seleccion.set(producto.id, cantidad);
  else seleccion.delete(producto.id);
  guardarSeleccion();
  mostrarCotizador();
}

function guardarSeleccion() {
  try {
    localStorage.setItem(claveSeleccion, JSON.stringify([...seleccion]));
  } catch {
    // La cotización sigue disponible en memoria si el almacenamiento está bloqueado.
  }
}

function mostrarCotizador() {
  const lista = porId('seleccion');
  const acciones = porId('enviar');
  const controlActivo = lista.contains(document.activeElement) ? document.activeElement.dataset.control : undefined;
  lista.replaceChildren();
  acciones.replaceChildren();
  let unidades = 0;
  let total = 0;
  let pendientes = 0;
  const lineas = [];
  for (const producto of productos) {
    const cantidad = seleccion.get(producto.id);
    if (!cantidad) continue;
    unidades += cantidad;
    const subtotal = producto.precio === null ? null : producto.precio * cantidad;
    if (subtotal === null) pendientes++;
    else total += subtotal;
    const importe = subtotal === null ? 'A consultar' : formato(subtotal);
    lineas.push('• ' + nombreConCodigo(producto) + ' × ' + cantidad + '\n' +
      'Unitario: ' + precioUnitario(producto) + ' · Subtotal: ' + importe + '\n' +
      'Estado: ' + producto.disponibilidad);
    const fila = crear('div', '', 'fila-cotizador');
    const controles = crear('div', '', 'controles');
    const menos = boton('−', 'boton-claro', () => ajustar(producto, -1));
    const mas = boton('+', 'boton-claro', () => ajustar(producto, 1));
    const quitar = boton('Quitar', 'boton-quitar', () => ajustar(producto, -cantidad));
    menos.dataset.control = producto.id + ':menos';
    mas.dataset.control = producto.id + ':mas';
    quitar.dataset.control = producto.id + ':quitar';
    menos.setAttribute('aria-label', 'Quitar una unidad de ' + producto.nombre);
    mas.setAttribute('aria-label', 'Agregar una unidad de ' + producto.nombre);
    quitar.setAttribute('aria-label', 'Quitar ' + producto.nombre + ' de la cotización');
    mas.disabled = enLimite.has(producto.id) || cantidad >= 999;
    controles.append(menos, crear('span', String(cantidad)), mas, quitar);
    const detalle = crear('div', '', 'detalle-cotizador');
    const referencias = [producto.codigoVisible, producto.disponibilidad].filter(Boolean).join(' · ');
    detalle.append(crear('small', referencias), crear('strong', producto.nombre),
      crear('small', 'Precio unitario ' + precioUnitario(producto)));
    fila.append(detalle, controles, crear('strong', 'Subtotal ' + importe));
    lista.append(fila);
  }
  porId('cantidad').textContent = String(unidades);
  porId('abrir-cotizador').classList.toggle('con-productos', unidades > 0);
  porId('vaciar-cotizador').hidden = !lineas.length;
  const resumen = pendientes === lineas.length ? 'Total estimado a consultar'
    : 'Total estimado ' + formato(total) + (pendientes ? ' + ítems a consultar' : '');
  porId('total').textContent = lineas.length ? resumen : 'Agrega productos o servicios desde el catálogo.';
  if (controlActivo) {
    const control = [...lista.querySelectorAll('button')].find(elemento => elemento.dataset.control === controlActivo && !elemento.disabled);
    (control || lista.querySelector('button') || porId('cotizador').querySelector('button')).focus();
  }
  const datos = porId('datos-cotizacion');
  datos.hidden = !lineas.length;
  detalleMensaje = '';
  if (!lineas.length) {
    datos.reset();
    return;
  }
  detalleMensaje = ['*Detalle de la cotización*', lineas.join('\n\n'), '*' + resumen + '*'].join('\n\n');
  negocio.telefonos.forEach(telefono => {
    const etiqueta = telefono.replace(/^(56)(9)(\d{4})(\d{4})$/, '+$1 $2 $3 $4');
    const enviar = crear('button', etiqueta, 'boton boton-whatsapp');
    enviar.type = 'submit';
    enviar.value = telefono;
    enviar.setAttribute('aria-label', 'Abrir cotización en WhatsApp al ' + etiqueta);
    acciones.append(enviar);
  });
}

const datosCotizacion = porId('datos-cotizacion');
const camposCliente = [porId('nombre-cotizacion'), porId('apellido-cotizacion')];
for (const campo of camposCliente) {
  campo.addEventListener('input', () => campo.setCustomValidity(''));
}
datosCotizacion.addEventListener('submit', async evento => {
  evento.preventDefault();
  const destino = evento.submitter?.value;
  if (!detalleMensaje || (destino !== 'pdf' && !negocio.telefonos.includes(destino))) return;
  const nombres = camposCliente.map(campo => campo.value.trim().replace(/\s+/g, ' '));
  const campoVacio = camposCliente[nombres.indexOf('')];
  if (campoVacio) {
    campoVacio.setCustomValidity('Completa este campo.');
    campoVacio.reportValidity();
    return;
  }
  const cliente = nombres.join(' ');
  const turno = revision;
  const pendientes = cola;
  await pendientes;
  if (!detalleMensaje || turno !== revision || pendientes !== cola) return;
  const detalle = detalleMensaje;
  try {
    const estados = await validarCantidades(seleccion, versionCatalogo);
    if (turno !== revision || pendientes !== cola || detalle !== detalleMensaje || !porId('cotizador').open) return;
    if (!estados || estados.includes('excede')) return refrescarSeleccion();
  } catch {
    avisar('No se pudo verificar la cotización. Revisa tu conexión e intenta nuevamente.');
    return;
  }
  if (destino === 'pdf') {
    imprimirFicha(cliente);
    return;
  }
  const mensaje = ['Hola, Servicio Técnico Colipi. Quisiera solicitar una cotización.',
    '*Cliente:* ' + cliente, detalleMensaje].join('\n\n');
  window.location.assign(whatsapp(destino, mensaje));
});

async function imprimirFicha(cliente) {
  const ficha = porId('ficha-cotizacion');
  const guardar = porId('guardar-ficha');
  guardar.disabled = true;
  ficha.replaceChildren();
  const encabezado = crear('header', '', 'ficha-encabezado');
  const logo = crear('img');
  logo.alt = 'Servicio Técnico Colipi';
  logo.src = 'img/logo.png';
  const datos = crear('div');
  datos.append(crear('h1', 'Ficha de cotización'),
    crear('p', 'Cliente: ' + cliente),
    crear('p', 'Fecha: ' + new Intl.DateTimeFormat('es-CL', { dateStyle: 'long', timeZone: 'America/Santiago' }).format(new Date())));
  encabezado.append(logo, datos);
  const lista = crear('ul', '', 'ficha-productos');
  for (const producto of productos) {
    const cantidad = seleccion.get(producto.id);
    if (!cantidad) continue;
    const fila = crear('li');
    if (producto.imagen) {
      const foto = crear('img');
      foto.alt = '';
      foto.referrerPolicy = 'no-referrer';
      foto.src = producto.imagen;
      fila.append(foto);
    }
    const detalle = crear('div');
    detalle.append(crear('h2', nombreConCodigo(producto)),
      crear('p', 'Cantidad: ' + cantidad + ' · ' + producto.disponibilidad),
      crear('p', 'Precio unitario: ' + precioUnitario(producto) + ' · Subtotal: ' +
        (producto.precio === null ? 'A consultar' : formato(producto.precio * cantidad))));
    fila.append(detalle);
    lista.append(fila);
  }
  const pie = crear('footer', '', 'ficha-total');
  pie.append(crear('strong', porId('total').textContent),
    crear('p', 'Confirma el precio y la disponibilidad con el taller.'));
  ficha.append(encabezado, lista, pie);
  const imagenes = [...ficha.querySelectorAll('img')];
  let espera;
  await Promise.race([
    Promise.allSettled(imagenes.map(imagen => imagen.decode())),
    new Promise(resolver => { espera = setTimeout(resolver, 2500); }),
  ]);
  clearTimeout(espera);
  for (const imagen of imagenes) {
    if (!imagen.naturalWidth) imagen.remove();
  }
  const limpiar = () => {
    document.body.classList.remove('imprimir-ficha');
    ficha.replaceChildren();
    guardar.disabled = false;
  };
  if (!porId('cotizador').open) {
    limpiar();
    return;
  }
  window.addEventListener('afterprint', limpiar, { once: true });
  document.body.classList.add('imprimir-ficha');
  window.print();
}

function botonAgregar(producto) {
  const agregar = boton('Agregar', 'boton-azul', () => ajustar(producto, 1));
  agregar.setAttribute('aria-label', 'Agregar ' + producto.nombre + ' a la cotización');
  return agregar;
}

function envolverFoto(imagen, nombre) {
  const lupa = crear('button', '', 'foto-ampliable');
  lupa.type = 'button';
  lupa.setAttribute('aria-label', 'Ampliar foto de ' + nombre);
  lupa.setAttribute('aria-haspopup', 'dialog');
  lupa.append(imagen);
  lupa.addEventListener('click', () => abrirFoto(imagen, nombre));
  return lupa;
}

function tarjeta(producto) {
  const articulo = crear('article', '', 'tarjeta');
  const imagen = crear('img');
  imagen.alt = '';
  imagen.loading = 'lazy';
  imagen.decoding = 'async';
  imagen.referrerPolicy = 'no-referrer';
  imagen.src = producto.imagen || 'img/logo.jpeg';
  const foto = producto.imagen ? envolverFoto(imagen, producto.nombre) : imagen;
  if (producto.imagen) imagen.addEventListener('error', () => {
    foto.replaceWith(imagen);
    imagen.src = 'img/logo.jpeg';
  }, { once: true });
  const cuerpo = crear('div', '', 'tarjeta-interior');
  const etiqueta = crear('span', producto.disponibilidad, 'estado');
  etiqueta.dataset.estado = producto.disponibilidad;
  const estados = crear('div', '', 'tarjeta-estados');
  estados.append(etiqueta);
  if (producto.bajoStock) estados.append(crear('span', 'Últimas unidades', 'estado-ultimas'));
  cuerpo.append(estados, crear('h3', producto.nombre));
  if (negocio.usarCodigoProducto && producto.codigoVisible) cuerpo.append(crear('small', producto.codigoVisible, 'codigo-producto'));
  if (producto.descripcion) cuerpo.append(crear('p', producto.descripcion, 'descripcion'));
  const pie = crear('div', '', 'tarjeta-pie');
  pie.append(crear('strong', precioUnitario(producto)));
  pie.append(botonAgregar(producto));
  cuerpo.append(pie);
  articulo.append(foto, cuerpo);
  return articulo;
}

const claveBusqueda = texto => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
function filtrarCatalogo() {
  const busqueda = claveBusqueda(porId('buscar').value.trim());
  const visibles = productos.filter(producto => (filtro === categorias[0] || producto.grupo === filtro) &&
    claveBusqueda([producto.grupo, producto.codigoVisible, producto.nombre, producto.descripcion].join(' ')).includes(busqueda));
  return visibles;
}

function mostrarCatalogo() {
  const visibles = filtrarCatalogo();
  const esBrother = filtro === categorias[5];
  const ultimaPagina = Math.max(0, Math.ceil(visibles.length / fichasPorBloque) - 1);
  paginaCatalogo = Math.max(0, Math.min(paginaCatalogo, ultimaPagina));
  const inicio = paginaCatalogo * fichasPorBloque;
  const fin = Math.min(inicio + fichasPorBloque, visibles.length);
  porId('productos').replaceChildren(...(esBrother ? [] : visibles.slice(inicio, fin).map(tarjeta)));
  porId('paginacion-catalogo').hidden = esBrother || !visibles.length;
  porId('progreso-catalogo').textContent = visibles.length ? (inicio + 1) + '–' + fin + ' de ' + visibles.length : '';
  porId('pagina-anterior').disabled = paginaCatalogo === 0;
  porId('pagina-siguiente').disabled = paginaCatalogo === ultimaPagina;
  porId('brother').hidden = !esBrother;
  if (esBrother) {
    porId('indice-brother').hidden = !visibles.length;
    porId('modelo-brother').replaceChildren(new Option('Portada (' + visibles.length + ')'),
      ...visibles.map(p => new Option(p.nombre.replace(/^Combo máquina de coser /i, ''))));
    if (visibles.length && porId('buscar').value.trim()) paginaBrother = 1;
    mostrarBrother(visibles);
  }
  const sinResultados = !visibles.length && (!esBrother || porId('buscar').value.trim());
  const mensaje = estadoCarga || (sinResultados ? 'No encontramos ítems para esta selección.' : '');
  porId('estado-catalogo').textContent = mensaje;
  porId('estado-catalogo').hidden = !mensaje;
}

async function refrescarSeleccion() {
  await actualizarCatalogo(true);
}

async function actualizarCatalogo(revisar = false) {
  const turno = ++revision;
  porId('reintentar').hidden = true;
  estadoCarga = 'Cargando catálogo…';
  mostrarCatalogo();
  try {
    const datos = await cargarCatalogo();
    const restaurada = new Map(datos.productos.filter(p => seleccion.has(p.id)).map(p => [p.id, seleccion.get(p.id)]));
    let estados = restaurada.size ? await validarCantidades(restaurada, datos.version) : [];
    if (turno !== revision) return;
    if (!estados) throw new Error('El catálogo cambió');
    const reducida = estados.includes('excede');
    if (reducida) {
      [...restaurada.keys()].forEach((id, i) => {
        if (estados[i] === 'excede') restaurada.set(id, 1);
      });
      estados = await validarCantidades(restaurada, datos.version);
      if (turno !== revision) return;
      if (!estados || estados.includes('excede')) throw new Error('La disponibilidad cambió');
    }
    productos = datos.productos;
    versionCatalogo = datos.version;
    estadoCarga = '';
    enLimite.clear();
    [...restaurada.keys()].forEach((id, i) => {
      if (estados[i] === 'limite') enLimite.add(id);
    });
    if (reducida) avisar('Las cantidades que superaban la disponibilidad volvieron a una unidad. Revisa tu selección.');
    else if (revisar || seleccion.size !== restaurada.size) avisar('Cambió el catálogo. Revisa tu selección antes de continuar.');
    seleccion = restaurada;
    guardarSeleccion();
    mostrarCotizador();
  } catch {
    if (turno !== revision) return;
    estadoCarga = 'No pudimos cargar el catálogo. Revisa tu conexión y vuelve a intentarlo.';
    if (revisar) avisar(estadoCarga);
    porId('reintentar').hidden = false;
  }
  mostrarCatalogo();
}

const filtros = porId('filtros');
for (const categoria of categorias) {
  const opcion = boton(categoria, 'boton-claro', () => {
    filtro = categoria;
    paginaCatalogo = 0;
    paginaBrother = 0;
    for (const control of filtros.children) control.setAttribute('aria-pressed', String(control === opcion));
    mostrarCatalogo();
  });
  opcion.setAttribute('aria-pressed', String(categoria === filtro));
  filtros.append(opcion);
}

for (const [dia, horario] of Object.entries(negocio.horarios)) {
  porId('horarios').append(crear('dt', dia), crear('dd', horario || 'Confirmar con el taller'));
}

for (const enlace of porId('redes').querySelectorAll('a')) {
  const url = urlHttps(negocio.redes[enlace.getAttribute('aria-label')]);
  if (!url) continue;
  enlace.href = url;
  enlace.hidden = false;
  porId('redes').hidden = false;
}

const consultaBrother = 'Hola, quiero consultar por el catálogo Brother a pedido.';
const muestrasBrother = [
  {
    nombre: 'Recta industrial · Modelo de muestra',
    descripcion: 'Ficha de ejemplo para confección general.',
    caracteristicas: ['Puntada recta de una aguja', 'Motor servo', 'Mesa industrial incluida'],
  },
  {
    nombre: 'Overlock industrial · Modelo de muestra',
    descripcion: 'Ficha de ejemplo para unir y rematar bordes de tela.',
    caracteristicas: ['Configuración de cuatro hilos', 'Arrastre diferencial', 'Ancho de puntada ajustable'],
  },
  {
    nombre: 'Recubridora industrial · Modelo de muestra',
    descripcion: 'Ficha de ejemplo para dobladillos en prendas de punto.',
    caracteristicas: ['Tres agujas', 'Base plana', 'Largo de puntada ajustable'],
  },
  {
    nombre: 'Recta de doble arrastre · Modelo de muestra',
    descripcion: 'Ficha de ejemplo para costuras en varias capas de material.',
    caracteristicas: ['Doble arrastre', 'Prensatelas ajustable', 'Motor de velocidad regulable'],
  },
];

porId('modelo-brother').addEventListener('change', evento => {
  paginaBrother = evento.target.selectedIndex;
  mostrarBrother(filtrarCatalogo());
});

function mostrarBrother(modelos, paso = 0) {
  const hayModelos = productos.some(producto => producto.grupo === categorias[5]);
  const demostracion = !hayModelos && !estadoCarga && !porId('buscar').value.trim();
  const total = 1 + (demostracion ? muestrasBrother.length : modelos.length);
  paginaBrother = Math.max(0, Math.min(paginaBrother, total - 1));
  porId('modelo-brother').selectedIndex = paginaBrother;
  const modelo = modelos[paginaBrother - 1];
  const hoja = crear('article', '', 'revista-hoja');
  if (paso) hoja.classList.add(paso > 0 ? 'revista-avance' : 'revista-retroceso');
  const texto = crear('div', '', 'revista-texto');
  if (paginaBrother === 0) {
    hoja.classList.add('revista-portada');
    const condiciones = crear('ul', '', 'revista-condiciones');
    condiciones.setAttribute('role', 'list');
    for (const condicion of ['Pago de contado', '10 días para entrega', '1 año de garantía']) {
      condiciones.append(crear('li', condicion));
    }
    texto.append(
      crear('h4', 'Cómo comprar en verde una máquina Brother'),
      crear('p', 'Brother nació en Japón en 1908 como taller de reparación de máquinas de coser. Desde 1936 fabrica equipos industriales para confección, con modelos diseñados para puntadas precisas y acabados consistentes.'),
      condiciones,
    );
  } else {
    const muestra = demostracion ? muestrasBrother[paginaBrother - 1] : null;
    const nombre = (modelo ?? muestra).nombre;
    texto.append(crear('p', modelo ? modelo.disponibilidad : 'Demostración · Datos ficticios', 'revista-etiqueta'),
      crear('h4', nombre));
    if (modelo) {
      if (negocio.usarCodigoProducto && modelo.codigoVisible) texto.append(crear('small', modelo.codigoVisible, 'codigo-producto'));
      if (modelo.descripcion) texto.append(crear('p', modelo.descripcion));
      texto.append(crear('strong', precioUnitario(modelo)), botonAgregar(modelo));
    } else {
      texto.append(crear('p', muestra.descripcion + ' La foto es ilustrativa.'));
      const caracteristicas = crear('ul');
      for (const detalle of muestra.caracteristicas) {
        caracteristicas.append(crear('li', detalle));
      }
      texto.append(caracteristicas, crear('strong', 'Precio a consultar'));
    }
    const ruta = modelo ? modelo.imagen : 'img/local-3.jpeg';
    if (ruta) {
      const imagen = crear('img');
      imagen.alt = modelo ? nombre : 'Foto ilustrativa de una reparación de máquina Brother en el taller';
      imagen.referrerPolicy = 'no-referrer';
      imagen.decoding = 'async';
      const foto = envolverFoto(imagen, nombre);
      imagen.addEventListener('error', () => foto.remove(), { once: true });
      imagen.src = ruta;
      hoja.append(foto);
    }
  }
  hoja.append(texto);
  if (paginaBrother === 0) {
    hoja.append(crear('p', 'Pasa las hojas, elige un modelo y consulta por WhatsApp su precio y disponibilidad.', 'revista-instruccion'));
  }
  porId('hoja-brother').replaceChildren(hoja);
  porId('progreso-brother').textContent = 'Página ' + (paginaBrother + 1) + ' de ' + total;
  porId('brother-anterior').disabled = paginaBrother === 0;
  porId('brother-siguiente').disabled = paginaBrother === total - 1;
  porId('consultar-brother').href = whatsapp(negocio.telefonos[0],
    modelo ? 'Hola, quiero consultar por ' + nombreConCodigo(modelo) + '.' : consultaBrother);
}

for (const [id, paso] of [['brother-anterior', -1], ['brother-siguiente', 1]]) {
  porId(id).addEventListener('click', () => {
    paginaBrother += paso;
    mostrarBrother(filtrarCatalogo(), paso);
    if (porId(id).disabled) porId(paso > 0 ? 'brother-anterior' : 'brother-siguiente').focus({ preventScroll: true });
    const hoja = porId('hoja-brother');
    if (hoja.getBoundingClientRect().top < document.querySelector('.cabecera').offsetHeight) {
      hoja.scrollIntoView({ block: 'start' });
    }
  });
}

const visor = porId('visor-foto');
const fotoAmpliada = porId('foto-ampliada');
const areaFoto = porId('visor-area');
let nivelZoom = 100;

function ajustarZoom(nivel) {
  nivelZoom = Math.max(100, Math.min(300, nivel));
  areaFoto.style.setProperty('--zoom', String(nivelZoom / 100));
  porId('nivel-zoom').textContent = nivelZoom + ' %';
  const noDisponible = !fotoAmpliada.complete || !fotoAmpliada.naturalWidth;
  porId('zoom-menos').disabled = noDisponible || nivelZoom === 100;
  porId('zoom-mas').disabled = noDisponible || nivelZoom === 300;
}

function abrirFoto(imagen, nombre) {
  porId('titulo-foto').textContent = nombre;
  porId('error-foto').hidden = true;
  fotoAmpliada.hidden = false;
  fotoAmpliada.alt = imagen.alt || nombre;
  fotoAmpliada.src = imagen.currentSrc || imagen.src;
  visor.showModal();
  ajustarZoom(100);
  areaFoto.scrollTo(0, 0);
}

fotoAmpliada.addEventListener('load', () => ajustarZoom(nivelZoom));
fotoAmpliada.addEventListener('error', () => {
  if (!visor.open) return;
  fotoAmpliada.hidden = true;
  porId('error-foto').hidden = false;
  ajustarZoom(100);
});
visor.addEventListener('close', () => {
  if (!visor.open) fotoAmpliada.removeAttribute('src');
});
for (const [id, paso] of [['zoom-menos', -50], ['zoom-mas', 50]]) {
  porId(id).addEventListener('click', () => {
    const x = (areaFoto.scrollLeft + areaFoto.clientWidth / 2) / areaFoto.scrollWidth;
    const y = (areaFoto.scrollTop + areaFoto.clientHeight / 2) / areaFoto.scrollHeight;
    ajustarZoom(nivelZoom + paso);
    areaFoto.scrollTo(x * areaFoto.scrollWidth - areaFoto.clientWidth / 2, y * areaFoto.scrollHeight - areaFoto.clientHeight / 2);
    if (porId(id).disabled) porId(paso > 0 ? 'zoom-menos' : 'zoom-mas').focus();
  });
}
for (const foto of document.querySelectorAll('.galeria .foto-ampliable')) {
  const imagen = foto.querySelector('img');
  foto.addEventListener('click', () => abrirFoto(imagen, imagen.alt));
}

const ubicacion = porId('ubicacion');
ubicacion.hidden = !negocio.videoUbicacion;
const video = ubicacion.querySelector('video');
porId('abrir-video').href = negocio.videoUbicacion;
video.addEventListener('error', () => { porId('error-video').hidden = false; });
video.addEventListener('loadedmetadata', () => { porId('error-video').hidden = true; });
porId('reintentar-video').addEventListener('click', () => {
  porId('error-video').hidden = true;
  video.load();
});
ubicacion.addEventListener('toggle', () => {
  if (ubicacion.open && negocio.videoUbicacion && !video.getAttribute('src')) video.src = negocio.videoUbicacion;
  if (!ubicacion.open) video.pause();
});
porId('buscar').addEventListener('input', () => {
  paginaCatalogo = 0;
  paginaBrother = 0;
  mostrarCatalogo();
});
for (const [id, paso] of [['pagina-anterior', -1], ['pagina-siguiente', 1]]) {
  porId(id).addEventListener('click', () => {
    paginaCatalogo += paso;
    mostrarCatalogo();
    if (porId(id).disabled) porId(paso > 0 ? 'pagina-anterior' : 'pagina-siguiente').focus({ preventScroll: true });
    porId('productos').scrollIntoView({ block: 'start' });
  });
}
porId('reintentar').addEventListener('click', () => actualizarCatalogo());
porId('abrir-cotizador').addEventListener('click', () => {
  mostrarCotizador();
  porId('cotizador').showModal();
});
porId('vaciar-cotizador').addEventListener('click', () => {
  revision++;
  enLimite.clear();
  avisar('');
  seleccion.clear();
  guardarSeleccion();
  mostrarCotizador();
  porId('cerrar-cotizador').focus();
});
function configurarInstalacion() {
  const boton = porId('instalar');
  const guia = porId('guia-instalar');
  const independiente = matchMedia('(display-mode: standalone)');
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(navigator.userAgent);
  let solicitud;
  let instalada = false;

  function actualizar() {
    boton.hidden = instalada || independiente.matches || navigator.standalone === true;
    if (boton.hidden && guia.open) guia.close();
  }

  function instrucciones() {
    porId('guia-iphone').hidden = android;
    porId('guia-android').hidden = ios;
    if (!ios && !android) {
      porId('aviso-instalacion').textContent = 'Si tu navegador ofrece instalar Colipi, busca el icono de instalación en la barra de direcciones. Para instalarla en tu celular, abre la página allí y sigue estos pasos.';
    }
    if (!boton.hidden) guia.showModal();
  }

  window.addEventListener('beforeinstallprompt', evento => {
    evento.preventDefault();
    solicitud = evento;
    actualizar();
  });
  window.addEventListener('appinstalled', () => {
    instalada = true;
    solicitud = null;
    actualizar();
  });
  independiente.addEventListener('change', actualizar);
  window.addEventListener('pageshow', actualizar);
  boton.addEventListener('click', async () => {
    if (!solicitud) return instrucciones();
    const evento = solicitud;
    solicitud = null;
    boton.disabled = true;
    try {
      await evento.prompt();
      if ((await evento.userChoice).outcome === 'accepted') {
        instalada = true;
        actualizar();
      }
    } catch {
      instrucciones();
    } finally {
      boton.disabled = false;
    }
  });
  actualizar();
}

configurarInstalacion();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
  .catch(error => console.warn('No se pudo activar el modo sin conexión', error));
const cabecera = document.querySelector('.cabecera');
function actualizarFondoCabecera() {
  cabecera.classList.toggle('cabecera-desplazada', window.scrollY > 16);
}
window.addEventListener('scroll', actualizarFondoCabecera, { passive: true });
window.addEventListener('pageshow', actualizarFondoCabecera);
actualizarFondoCabecera();

actualizarCatalogo();
