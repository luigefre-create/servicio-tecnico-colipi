import { cargarCatalogo, categorias, presentarProducto, urlHttps } from './catalogo.js';
import { negocio } from './config.js';

const porId = id => document.getElementById(id);
const moneda = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' });
const formato = valor => moneda.format(valor);
const whatsapp = (telefono, mensaje) => 'https://wa.me/' + telefono + '?text=' + encodeURIComponent(mensaje);
const claveSeleccion = 'colipi-cotizacion';
const fichasPorBloque = 6;
const limiteCantidad = producto => Math.min(producto.disponibilidad === 'Agotado' ? 999 : producto.unidades ?? 999, 999);
const precioUnitario = producto => producto.precio === null ? 'A consultar' : formato(producto.precio);
const nombreConCodigo = producto => producto.nombre + (producto.codigoVisible ? ' · ' + producto.codigoVisible : '');
let productos = [];
let filtro = categorias[0];
let paginaCatalogo = 0;
let paginaBrother = 0;
let estadoCarga = 'Cargando catálogo…';
let seleccion = new Map();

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

function ajustar(producto, delta) {
  const cantidad = Math.min(limiteCantidad(producto), (seleccion.get(producto.id) || 0) + delta);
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
    lineas.push(nombreConCodigo(producto) + ' × ' + cantidad + ' · Precio unitario ' +
      precioUnitario(producto) + ' · Subtotal ' + importe + ' · ' + producto.disponibilidad);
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
    mas.disabled = cantidad >= limiteCantidad(producto);
    controles.append(menos, crear('span', String(cantidad)), mas, quitar);
    const detalle = crear('div', '', 'detalle-cotizador');
    const referencias = [producto.codigoVisible, producto.disponibilidad].filter(Boolean).join(' · ');
    detalle.append(crear('small', referencias), crear('strong', producto.nombre),
      crear('small', 'Precio unitario ' + precioUnitario(producto)));
    fila.append(detalle, controles, crear('strong', 'Subtotal ' + importe));
    lista.append(fila);
  }
  porId('cantidad').textContent = String(unidades);
  const resumen = pendientes === lineas.length ? 'Total estimado a consultar'
    : 'Total estimado ' + formato(total) + (pendientes ? ' + ítems a consultar' : '');
  porId('total').textContent = lineas.length ? resumen : 'Agrega productos o servicios desde el catálogo.';
  if (controlActivo) {
    const control = [...lista.querySelectorAll('button')].find(elemento => elemento.dataset.control === controlActivo && !elemento.disabled);
    (control || lista.querySelector('button') || porId('cotizador').querySelector('button')).focus();
  }
  if (!lineas.length) return;
  const mensaje = ['Hola, Servicio Técnico Colipi. Quiero cotizar:', '', ...lineas, '', resumen].join('\n');
  negocio.telefonos.forEach(telefono => {
    const etiqueta = telefono.replace(/^(56)(9)(\d{4})(\d{4})$/, '+$1 $2 $3 $4');
    const enlace = crear('a', etiqueta, 'boton boton-whatsapp');
    enlace.setAttribute('aria-label', 'Cotizar por WhatsApp al ' + etiqueta);
    enlace.href = whatsapp(telefono, mensaje);
    acciones.append(enlace);
  });
}

function botonAgregar(producto) {
  const agregar = boton('Agregar', 'boton-azul', () => {
    ajustar(producto, 1);
    const cantidad = seleccion.get(producto.id);
    porId('aviso-cotizador').textContent = producto.nombre + ' · ' + cantidad + ' en la cotización' +
      (cantidad >= limiteCantidad(producto) ? ' · Cantidad máxima' : '');
  });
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
    claveBusqueda([producto.codigoVisible, producto.nombre, producto.descripcion].join(' ')).includes(busqueda));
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
  if (esBrother) mostrarBrother(visibles);
  const sinResultados = !visibles.length && (!esBrother || porId('buscar').value.trim());
  const mensaje = estadoCarga || (sinResultados ? 'No encontramos ítems para esta selección.' : '');
  porId('estado-catalogo').textContent = mensaje;
  porId('estado-catalogo').hidden = !mensaje;
}

async function actualizarCatalogo() {
  porId('reintentar').hidden = true;
  estadoCarga = 'Cargando catálogo…';
  mostrarCatalogo();
  try {
    productos = (await cargarCatalogo()).map(producto => presentarProducto(producto));
    estadoCarga = '';
    seleccion = new Map(productos.filter(producto => seleccion.has(producto.id))
      .map(producto => [producto.id, Math.min(seleccion.get(producto.id), limiteCantidad(producto))]));
    guardarSeleccion();
    mostrarCotizador();
  } catch {
    estadoCarga = 'No pudimos cargar el catálogo. Revisa tu conexión y vuelve a intentarlo.';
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

for (const [nombre, valor] of Object.entries(negocio.redes)) {
  const url = urlHttps(valor);
  if (!url) continue;
  const enlace = crear('a', nombre);
  enlace.href = url;
  porId('redes').append(enlace);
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

function mostrarBrother(modelos) {
  const hayModelos = productos.some(producto => producto.grupo === categorias[5]);
  const demostracion = !hayModelos && !estadoCarga && !porId('buscar').value.trim();
  const total = 1 + (demostracion ? muestrasBrother.length : modelos.length);
  paginaBrother = Math.max(0, Math.min(paginaBrother, total - 1));
  const modelo = modelos[paginaBrother - 1];
  const hoja = crear('article', '', 'revista-hoja');
  const texto = crear('div', '', 'revista-texto');
  if (paginaBrother === 0) {
    hoja.classList.add('revista-portada');
    texto.append(crear('h4', 'Máquinas Brother industriales'),
      crear('p', 'Consulta modelos, disponibilidad y plazos de entrega con el taller.'));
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
    mostrarBrother(filtrarCatalogo());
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
ubicacion.addEventListener('toggle', () => {
  const video = ubicacion.querySelector('video');
  if (ubicacion.open && !video.getAttribute('src')) video.src = 'img/ubicacion-zoom.mp4';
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
porId('reintentar').addEventListener('click', actualizarCatalogo);
porId('abrir-cotizador').addEventListener('click', () => {
  mostrarCotizador();
  porId('cotizador').showModal();
});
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
