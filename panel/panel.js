const byId = id => document.getElementById(id);
const catalog = byId('listado');
const search = byId('buscar');
const category = byId('filtrar-categoria');
const status = byId('filtrar-estado');
const dialog = byId('editor');
const form = byId('formulario');
const save = byId('guardar');
const photo = byId('producto-foto');
const numeroCodigo = form.elements.namedItem('codigoProducto');
const money = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' });
const pageSize = 12;
const fields = ['categoria', 'descripcion', 'precio', 'stock', 'stockMinimo', 'estado'];
const integers = new Set(['precio', 'stock', 'stockMinimo']);
const colors = { Disponible: 'available', Agotado: 'out', 'A pedido': 'order' };
const fallback = '/img/logo.png';
let products = [];
let categories = [];
let prefixes = {};
let page = 0;
let selected = null;
let baseline = null;
let saving = false;
let conflicted = false;
let noticeTimer;

function make(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}

const fold = value => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();
const price = product => product.precio ? money.format(product.precio) : 'A consultar';
const stock = product => product.stock ?? '—';
const badge = product => make('span', product.disponibilidad, 'status ' + (colors[product.disponibilidad] ?? ''));
const prefix = () => (prefixes[form.elements.namedItem('categoria').value] ?? '') + '-';

function identity(product) {
  const title = make('span', product.nombre, 'item-name');
  const detail = make('span', (product.codigoProducto || product.id) + ' · ' + product.categoria, 'code');
  return [title, detail];
}

function editButton(product) {
  const button = make('button', 'Editar', 'button secondary');
  button.type = 'button';
  button.dataset.id = product.id;
  button.setAttribute('aria-label', 'Editar ' + product.nombre);
  return button;
}

function tableRow(product) {
  const row = make('tr');
  row.dataset.id = product.id;
  const name = make('th');
  name.scope = 'row';
  name.append(...identity(product));
  const state = make('td');
  state.append(badge(product));
  const actions = make('td');
  actions.append(editButton(product));
  row.append(name, make('td', price(product)), make('td', stock(product)), state, actions);
  return row;
}

function card(product) {
  const item = make('li', undefined, 'card');
  const details = make('dl');
  for (const [label, value] of [['Precio', price(product)], ['Stock', stock(product)], ['Estado', badge(product)]]) {
    const pair = make('div');
    const dd = make('dd');
    dd.append(value instanceof Node ? value : String(value));
    pair.append(make('dt', label), dd);
    details.append(pair);
  }
  item.append(...identity(product), details, editButton(product));
  return item;
}

function render() {
  const query = fold(search.value);
  const filtered = products.filter(product =>
    (!category.value || product.categoria === category.value) &&
    (!status.value || product.disponibilidad === status.value) &&
    (!query || fold([product.nombre, product.id, product.codigoProducto].join(' ')).includes(query)));
  const count = filtered.length;
  const pages = Math.max(1, Math.ceil(count / pageSize));
  page = Math.min(page, pages - 1);
  const offset = page * pageSize;
  const items = filtered.slice(offset, offset + pageSize);
  byId('resultado').textContent = count
    ? offset + 1 + '–' + (offset + items.length) + ' de ' + count + (count === 1 ? ' producto' : ' productos')
    : 'No encontramos productos con esos filtros.';
  byId('limpiar').hidden = !(query || category.value || status.value);
  catalog.hidden = !count;
  const mobile = matchMedia('(max-width: 720px)').matches;
  byId('filas').replaceChildren(...(mobile ? [] : items.map(tableRow)));
  byId('fichas').replaceChildren(...(mobile ? items.map(card) : []));
  byId('paginacion').hidden = pages < 2;
  byId('pagina').textContent = 'Página ' + (page + 1) + ' de ' + pages;
  byId('anterior').disabled = page === 0;
  byId('siguiente').disabled = page + 1 >= pages;
}

function setCatalog(data) {
  categories = data.categorias;
  prefixes = data.prefijos ?? {};
  const previous = category.value;
  category.replaceChildren(new Option('Todas las categorías', ''), ...categories.map(name => new Option(name)));
  category.value = categories.includes(previous) ? previous : '';
  products = data.productos;
  byId('entorno').hidden = !data.demo;
  render();
}

async function api(path, options) {
  const response = await fetch(path, { signal: AbortSignal.timeout(20000), ...options });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const error = new Error(body.error || 'No pudimos completar la solicitud.');
    error.status = response.status;
    throw error;
  }
  return response.json();
}

async function load() {
  byId('carga-error').hidden = true;
  byId('resultado').textContent = 'Cargando catálogo…';
  catalog.setAttribute('aria-busy', 'true');
  byId('reintentar').disabled = true;
  try {
    setCatalog(await api('/api/catalogo'));
  } catch (error) {
    byId('resultado').textContent = '';
    byId('carga-mensaje').textContent = error.message;
    byId('carga-error').hidden = false;
  } finally {
    catalog.setAttribute('aria-busy', 'false');
    byId('reintentar').disabled = false;
  }
}

function snapshotForm() {
  const values = Object.fromEntries(fields.map(key => {
    const field = form.elements.namedItem(key);
    return [key, integers.has(key) ? (field.value === '' ? null : field.valueAsNumber) : field.value.trim()];
  }));
  if (selected?.codigoProducto != null) values.codigoProducto = numeroCodigo.value ? prefix() + numeroCodigo.value : '';
  return values;
}

function changes() {
  return Object.fromEntries(Object.entries(snapshotForm()).filter(([key, value]) => value !== baseline[key]));
}

function refreshSave() {
  save.disabled = saving || conflicted || !Object.keys(changes()).length || !form.checkValidity();
}

function showNotice(text) {
  clearTimeout(noticeTimer);
  const notice = byId('aviso');
  notice.hidden = false;
  notice.textContent = text;
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 5000);
}

function showEditorError(message) {
  const output = byId('error-editor');
  output.textContent = message;
  output.hidden = !message;
}

function openProduct(product) {
  selected = product;
  conflicted = false;
  byId('producto-nombre').textContent = product.nombre;
  byId('producto-id').textContent = product.id;
  photo.src = product.imagen || fallback;
  const categoryField = form.elements.namedItem('categoria');
  categoryField.replaceChildren(...categories.map(name => new Option(name)));
  const stateField = form.elements.namedItem('estado');
  stateField.querySelector('[data-original]')?.remove();
  if (product.estado && ![...stateField.options].some(option => option.value === product.estado)) {
    const option = new Option(product.estado);
    option.dataset.original = 'true';
    stateField.append(option);
  }
  for (const field of fields) form.elements.namedItem(field).value = product[field] ?? '';
  byId('campo-codigo').hidden = product.codigoProducto == null;
  byId('prefijo-codigo').textContent = prefix();
  numeroCodigo.disabled = saving || product.codigoProducto == null;
  numeroCodigo.value = /^\w{3}-\d{1,28}$/.test(product.codigoProducto ?? '') ? product.codigoProducto.slice(4) : '';
  baseline = snapshotForm();
  showEditorError('');
  byId('descartar').hidden = true;
  byId('conflicto').hidden = true;
  byId('tabla').querySelector('[data-activo="true"]')?.removeAttribute('data-activo');
  [...byId('filas').rows].find(row => row.dataset.id === product.id)?.setAttribute('data-activo', 'true');
  if (!dialog.open) dialog.showModal();
  byId('cerrar').focus();
  byId('editor').querySelector('.editor-body').scrollTop = 0;
  refreshSave();
}

function requestClose() {
  if (saving) return;
  if (!Object.keys(changes()).length) return dialog.close();
  byId('descartar').hidden = false;
  byId('descartar-confirmar').focus();
}

function setSaving(value) {
  saving = value;
  for (const key of fields) form.elements.namedItem(key).disabled = value;
  numeroCodigo.disabled = value || selected?.codigoProducto == null;
  for (const id of ['cancelar', 'cerrar', 'actualizar', 'descartar-confirmar']) byId(id).disabled = value;
  save.textContent = value ? 'Guardando…' : 'Guardar cambios';
  refreshSave();
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (save.disabled) return;
  const payload = { version: selected.version, cambios: changes() };
  showEditorError('');
  byId('descartar').hidden = true;
  setSaving(true);
  try {
    const { producto } = await api('/api/productos/' + encodeURIComponent(selected.id), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    products = products.map(item => item.id === producto.id ? producto : item);
    render();
    showNotice('Cambios guardados en ' + producto.nombre + '.');
    dialog.close();
  } catch (error) {
    conflicted = error.status === 409;
    byId('conflicto').hidden = !conflicted;
    if (conflicted) {
      byId('conflicto').scrollIntoView({ block: 'nearest' });
    } else {
      showEditorError(error.message);
      byId('error-editor').scrollIntoView({ block: 'nearest' });
    }
  } finally {
    setSaving(false);
  }
});

byId('actualizar').addEventListener('click', async () => {
  setSaving(true);
  try {
    const data = await api('/api/catalogo');
    setCatalog(data);
    const current = products.find(item => item.id === selected.id);
    if (current) openProduct(current);
    else {
      dialog.close();
      showNotice('El producto ya no está en el catálogo.');
    }
  } catch (error) {
    showEditorError(error.message);
  } finally {
    setSaving(false);
  }
});

photo.addEventListener('error', () => {
  if (photo.getAttribute('src') !== fallback) photo.src = fallback;
});
form.addEventListener('input', () => {
  byId('descartar').hidden = true;
  byId('prefijo-codigo').textContent = prefix();
  refreshSave();
});
catalog.addEventListener('click', event => {
  const button = event.target.closest('button[data-id]');
  if (button) openProduct(products.find(product => product.id === button.dataset.id));
});
dialog.addEventListener('cancel', event => { event.preventDefault(); requestClose(); });
dialog.addEventListener('close', () => {
  photo.removeAttribute('src');
  const target = [...catalog.querySelectorAll('button[data-id]')].find(button => button.dataset.id === selected?.id);
  byId('tabla').querySelector('[data-activo="true"]')?.removeAttribute('data-activo');
  (target || search).focus();
});
for (const id of ['cerrar', 'cancelar']) byId(id).addEventListener('click', requestClose);
byId('descartar-confirmar').addEventListener('click', () => dialog.close());
byId('reintentar').addEventListener('click', load);
function filterChanged() { page = 0; render(); }
search.addEventListener('input', filterChanged);
for (const field of [category, status]) field.addEventListener('change', filterChanged);
byId('limpiar').addEventListener('click', () => {
  search.value = category.value = status.value = '';
  filterChanged();
  search.focus();
});
byId('anterior').addEventListener('click', () => { page--; render(); });
byId('siguiente').addEventListener('click', () => { page++; render(); });
matchMedia('(max-width: 720px)').addEventListener('change', () => { if (products.length) render(); });
load();
