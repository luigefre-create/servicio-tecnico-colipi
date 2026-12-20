# Servicio Técnico Colipi

PWA estática con módulos nativos y catálogo publicado en Google Sheets. La interfaz y la configuración comercial se mantienen separadas del lector CSV. El cotizador conserva la selección en el dispositivo y envía la consulta únicamente al WhatsApp oficial que el cliente elija.

## Datos comerciales

Editar `config.js` para confirmar cada horario, los perfiles oficiales y la URL pública final. Mientras falten horarios se indica que deben confirmarse con el taller. Los perfiles pendientes quedan ocultos. Con la URL confirmada, ejecutar `node preparar-seo.mjs` desde la raíz. El script genera Open Graph, canonical y datos estructurados en el HTML que reciben los rastreadores, además del sitemap y su referencia en robots.txt. Hasta entonces el sitemap no declara páginas.

## Catálogo publicado

Google Sheets respondió con HTTP 200 y CORS abierto. La planilla contiene 27 filas con ID. La fila `COL-24` de Brother carece de nombre y se representa mediante la sección de consulta directa. Las otras 26 filas se importan. Actualmente 23 artículos tienen stock en cero y los tres servicios se cotizan a consultar. Las variantes de nombres de categorías y de rutas de fotos se resuelven al leer el CSV, sin modificar la planilla ni los archivos originales.

Los campos se agregan al DOM como texto. Las imágenes externas requieren HTTPS y las locales se restringen a nombres de archivo bajo `img/`. El cotizador codifica el mensaje para WhatsApp y limita la cantidad al stock conocido cuando corresponde.

## Caché

El service worker sirve el contenido local sin conexión y conserva hasta 40 imágenes visitadas además de los recursos iniciales. El CSV siempre se obtiene por red. El video se carga a demanda y no ocupa espacio en la caché de la PWA. Incrementar `VERSION` en `sw.js` al publicar cambios en los recursos iniciales.

## Verificación

Edge a 375 px, sin desbordamiento de página y con controles de filtros de al menos 44 px. Se verificaron la carga en vivo, los estados de stock, el filtro de servicios, el espacio reservado de Brother, el contenido del enlace de WhatsApp y la recarga sin conexión con reintento disponible. Las comprobaciones de Node cubrieron comillas y saltos de línea en CSV, imágenes inválidas, tamaños de iconos y la generación de SEO con una URL de prueba en una copia temporal.

## Ajustes de cotización y diseño

Los artículos agotados se pueden agregar como consulta y conservan su estado en el resumen y en WhatsApp. El contador cambia sin abrir el panel. El resumen usa el nombre completo del CSV, precio unitario, cantidad y subtotal. Las líneas con precio pendiente se indican por separado en el total. La selección sigue guardándose localmente por ID y cantidad; al volver a cargar se reconcilia con el catálogo vivo.

El catálogo presenta seis fichas por bloque y vuelve al primer bloque al cambiar de categoría o buscar. La cabecera fija mantiene visible Cotizar, la fachada se integra con el fondo azul y las 15 marcas usan insignias tipográficas propias. El PNG de cabecera se generó a partir del logo local. La caché `colipi-v2` incluye ese PNG y el icono de WhatsApp.

En Edge sobre HTTP se comprobó el paso de 6 a 12 fichas, la suma de dos clics sobre un artículo agotado real y su subtotal de $2.000 en ambos enlaces oficiales. También se verificaron el ajuste, la eliminación, la persistencia tras recargar y el total a consultar de un servicio. Se revisaron las capturas a 375 y 1440 px y la recarga sin conexión con la caché v2. Los enlaces se comprobaron sin enviar mensajes.

## Revisión visual por HTTP

El carrito integra el contador en un botón con nombre accesible. La fachada conserva su proporción original de 983 × 1280 px y lleva el tratamiento visual alrededor del marco. Las fotos del catálogo ocupan entre 96 y 160 px de alto según el ancho de pantalla y mantienen su proporción dentro de ese espacio. Las 15 marcas se identifican por su nombre en tarjetas uniformes. El pie agrupa ubicación, experiencia, garantías y WhatsApp, con las políticas y la firma de LGF Soluciones en una franja inferior.

Se revisaron portada, marcas y pie en Edge a 375 y 1440 px, sin desbordamiento horizontal. Sobre `http://localhost:5500/` se verificaron el CSV en vivo, los filtros, el paso de 6 a 12 fichas, la suma y el ajuste desde el carrito, ambos enlaces de WhatsApp y la recarga sin conexión con la caché `colipi-v3`. La lógica de catálogo y cotizador conserva los módulos existentes.

La portada incorpora `img/local-4.jpeg` bajo un degradado Azul Royal. El fondo fotográfico se desvanece hacia la zona de la fachada, en horizontal en escritorio y en vertical en móvil. Se revisaron ambas composiciones en Edge por HTTP a 1440 y 375 px. La caché `colipi-v4` incluye la foto del fondo.

La portada usa ahora una sola foto de fondo del taller con Azul Royal translúcido de borde a borde. La fachada se trasladó completa a «Nuestro local», junto a las fotos del taller. La galería y los paneles de contacto y preguntas frecuentes comparten un degradado de Gris Técnico a Gris Pizarra que continúa en el footer. Se comprobó el diseño por HTTP en Edge a 375 y 1440 px, la carga de seis fichas y la caché `colipi-v5`.

## Navegación, paginación y marcas

La cabecera enlaza a Inicio, Catálogo, Nuestro local y Contacto. El catálogo reemplaza el bloque visible en páginas de seis fichas y vuelve a la primera al cambiar la búsqueda o categoría. Los ítems del carrito conservan sus cantidades al navegar entre páginas.

La barra lateral de marcas se convierte en una franja deslizable en móvil. Los archivos locales de Brother, Juki, Singer, Pfaff, Jack, Siruba, Typical, Yamato, Pegasus y Janome proceden de sus sitios corporativos o de la marca vinculada. El de Toyota procede de la ficha de máquinas de coser de Sewing Machines Plus y el de Bernina de Wikimedia Commons. Kansew Special, Zoje y Gemsy conservan su nombre en texto.

Edge por HTTP verificó la cabecera y los anclajes a 375 y 1440 px, las cinco páginas de la planilla actual, el reinicio por filtro y búsqueda, la persistencia del carrito al cambiar de página, los dos enlaces de WhatsApp, la carga de los logotipos y el registro de la caché `colipi-v6`.

## Galería y franja continua

«Conoce nuestro taller» presenta la dirección junto a un mosaico con separaciones uniformes y la fachada completa. La franja de marcas avanza hacia la izquierda con una segunda lista decorativa fuera del árbol de accesibilidad. El botón permite pausar y reanudar. Con la preferencia de movimiento reducido, queda una sola lista desplazable manualmente. La caché se actualizó a `colipi-v7`; no se modificaron los módulos del catálogo ni del cotizador.

## Títulos de sección

Catálogo, Conoce nuestro taller, Visítanos en Limache y Preguntas frecuentes comparten una escala tipográfica. El texto Gris Pizarra y el trazo Amarillo Dorado se inspiran en el cuerpo oscuro y los detalles del logotipo. Edge sobre HTTP confirmó 28 px a 375 px y 40 px a 1440 px para los cuatro títulos, con los colores previstos y sin desbordamiento del texto. La caché se actualizó a `colipi-v8`.

Para acercar el relleno a la máquina de coser, se tomaron el negro `#050505`, los dorados `#EBA521` y `#FFB00F`, y el reflejo blanco `#FEFEFE` directamente del logo. Las pinceladas se aplican dentro de las letras de los cuatro títulos mediante un degradado CSS. La línea inferior y la escala tipográfica siguen iguales. En modo de colores forzados se conserva el texto sólido. La caché se actualizó a `colipi-v10`.

## Revista Brother y ampliación de fotos

El filtro Brother (A Pedido) muestra una portada y una hoja por modelo publicado. Mientras el CSV no tenga modelos válidos de esa categoría, se ofrece una ficha de demostración con datos ficticios y una foto ilustrativa del taller. Esa ficha no se incorpora al cotizador. Su enlace genera una consulta general y las fichas reales usan su nombre e ID. El catálogo de ChileCostura en Publitas sirvió como referencia para la interacción de pasar de hoja; las fotos y los textos de la PWA son propios.

Solo se renderiza la hoja activa y su imagen se solicita cuando se abre. La transición CSS dura 240 ms y se omite con movimiento reducido. El visor de fotos reutiliza la URL disponible, permite zoom del 100 % al 300 % y libera la referencia al cerrar. Está disponible en la galería, en las fichas con foto y en la revista. Edge por HTTP comprobó la demostración, la navegación, el zoom y cierre con Escape, el reemplazo de la muestra con un CSV de prueba, el carrito y el registro de la caché `colipi-v11`. El CSV de prueba se interceptó solo dentro del navegador.

La demostración ahora tiene cinco páginas, una portada y cuatro fichas ficticias con la misma foto ilustrativa. Cada ficha conserva el enlace de consulta general. La galería, contacto y pie muestran la dirección completa en dos líneas, con «Limache, Valparaíso V Región, Chile» en la segunda. Edge verificó el avance y regreso entre las cinco páginas y la dirección a 375 y 1440 px. La vista pública sirve la caché `colipi-v12`.

La primera vista previa aprobada conserva la navegación vertical. La cabecera distribuye logo, menú, búsqueda y carrito en áreas de grilla y usa un fondo carbón azulado translúcido con remate degradado al desplazarse. El filtro visual del logo conserva el archivo original. El hero se funde con el fondo claro del catálogo y la galería agrupa las cuatro fotos con sus lupas. El pie retoma el tono de la cabecera y enlaza el crédito de LGF Soluciones.com.

La ampliación incorpora 26 fotos locales, de `col-28.jpeg` a `col-53.jpeg`, con los correlativos del CSV tras quitar el producto duplicado. La versión `colipi-v20` invalida la caché anterior para que los nombres renumerados carguen sus fotos actuales.

## Panel privado de edición

`panel/` contiene un servidor Node.js independiente de la PWA y la interfaz adaptable de Colipi. La demostración local usa 53 fichas ficticias y guarda cambios en memoria. El adaptador de Sheets exige la pestaña `Catalogo` con `gid=0` y los nueve encabezados. Valida los seis campos permitidos, conserva el resto de la fila y entrega los valores a Sheets en modo literal. La configuración privada valida tokens de Cloudflare Access y limita las cuentas autorizadas. La conexión al libro real y el despliegue quedan pendientes hasta probar las credenciales en una copia sin publicar.

### Panel privado en Cloudflare y salida independiente para Pages

Workers Free prepara el panel para un subdominio exclusivo y para Cloudflare Access con Google y una lista de correos autorizados. El Worker verifica la identidad antes de servir el panel, limita sus activos y añade `X-Robots-Tag: noindex` y `private, no-store`. `workers.dev` y las vistas previas quedan desactivados. Un Durable Object serializa las escrituras en Sheets. `node preparar-pages.mjs` genera `.pages-public` con la PWA y sus metadatos públicos, excluyendo el panel. La activación del dominio y la prueba con Sheets requieren la política de Access y las credenciales privadas descritas en `panel/README.md`.

Wrangler validó el paquete y el simulador HTTP devolvió 403 sin sesión para la portada, la API y el logo. `robots.txt` devolvió 200 con `Disallow: /`. Las cuatro respuestas incluyeron `X-Robots-Tag: noindex`. Las ocho pruebas de Node aprobaron con datos sintéticos y la salida pública conservó intactos el HTML, `robots.txt` y el sitemap.

Se confirmó `Catalogo` con `gid=0` y los nueve encabezados en el libro operativo. Se creó en Mi unidad `Catalogo Colipi — copia privada de pruebas del panel`, con ID independiente y sin compartir. Se usará para comprobar el acceso y el guardado de ida y vuelta antes de conectar el libro operativo. Los correos autorizados deben configurarse en Access y como secreto del Worker.

La salida de Pages usa modo de prueba por defecto, con `noindex` en encabezados y HTML, `robots.txt` restrictivo y sin sitemap. La compilación indexable es explícita y exige el dominio canónico definitivo. En las compilaciones de Pages, solo se habilita desde `main`.

Wrangler publicó `colipi-panel-privado` en la cuenta de `lgfsoluciones.com`, versión `a239c8ac-4b53-4845-b176-4702c15c4175`, sin rutas, dominio ni URL de vista previa. El portal de Zero Trust ofreció el plan de $0 al mes, pero su activación exigía autorizar cobros por exceso de cuota. Se dejó la suscripción pendiente y el panel sin una URL pública. La conexión de Google y Sheets también está pendiente.

Se implementó el inicio de sesión directo con Google en Workers, con validación del token de identidad, PKCE y sesión HTTPS limitada a los correos habilitados. Pasaron ocho pruebas, incluidas las de rechazo de una cuenta ajena, verificación de firma, revocación mediante lista y guardado simulado. Wrangler subió el código de Google directo sin dirección pública. Se creó el proyecto separado `servicio-tecnico-colipi` en Google Cloud, se habilitó Sheets API y se registró el perfil de la aplicación OAuth tras la autorización del titular. Se creó `colipi-sheets` sin roles del proyecto. Falta completar las credenciales, activar el dominio y probar el guardado sobre la copia privada.

El subdominio `panel-colipi.lgfsoluciones.com` está activo para prueba privada en la versión `1b960e70-53f8-4b08-81bb-9f6855a7186e`. Las credenciales se cargaron en los secretos de Workers y la cuenta de servicio solo recibió acceso de edición a la copia de pruebas. Se verificó por HTTPS que la portada redirige a Google, la API y el logo bloquean solicitudes anónimas, y las respuestas incluyen `noindex`. Se validó en Edge el ingreso del propietario, la lectura de 52 fichas, un guardado en `COL-01` y su restitución a stock 0, confirmada también en Sheets. Quedan pendientes la revisión del propietario, el pase al libro operativo, el acceso de la clienta y el registro técnico final.

La PWA usa un umbral público de 4 unidades configurable en `config.js` para el aviso «Últimas unidades». Se amplió la foto del editor del panel. Para el código interno de la clienta se propone una tabla privada que se relacione por ID, porque `Catalogo` se publica por CSV. El registro operativo privado documenta accesos, secretos, despliegue y recuperación, y se excluye de Git y de las salidas web.

La caché de la PWA precarga la portada por la raíz de su ámbito. Cloudflare Pages redirige `index.html` hacia esa ruta y reutilizar la respuesta redirigida desde el service worker provocaba un error al navegar. El menú móvil asigna a cada enlace el espacio que requiere su texto.

### Panel conectado al catálogo maestro

El panel usa el maestro con 59 fichas y las fotos `col-54` a `col-60`. El Worker separa el Durable Object por ID de libro para evitar reutilizar la conexión de pruebas. Se ampliaron las excepciones a `B2:B61` y `D2:H61`. Siguen protegidos la estructura, el ID, las imágenes y el Dashboard. El acceso general permanece restringido, con la cuenta de servicio `colipi-sheets` como única editora adicional al propietario. Se verificó el guardado y la restitución del stock mínimo en `Catalogo!G61` antes de enviar la copia de pruebas a la papelera. La edición desde el panel sigue habilitada para la cuenta del propietario.

Para el informe técnico de entrega, usar la sección «Quién inicia sesión y quién escribe en Sheets» del registro operativo privado. Describe el acceso humano con Google, la edición automática del maestro mediante `colipi-sheets`, el alcance de cada identidad y dónde se administran sus credenciales.

### Código de producto en J

`Catalogo!J1` contiene `Codigo_Interno`, con excepción de edición en `J2:J61`. Se migraron 27 códigos de Repuestos como `REP-…` conservando los ceros; se verificó el contenido original de A:I. El panel asigna el prefijo según la categoría, permite buscar por código, y rechaza duplicados. Se probó guardar `BRO-060` en `J61` desde el panel y restituir la celda a vacío. La PWA mantiene A como ID técnico y usa J como único código visible. En Edge se comprobaron los dos enlaces de WhatsApp con una ficha codificada y otra sin código, sin enviar mensajes. El Worker `952e8634-2f6e-4a39-98a4-d5f5df901e3c` autoriza al titular y a la clienta. El ingreso se verificó con la cuenta del titular. La reversión está documentada en `panel/README.md`. El cambio de la PWA se probó localmente.

Las siete pruebas automatizadas pasaron. Edge verificó el recorrido de búsqueda, filtros, paginación, edición, descarte, guardado y actualización tras un conflicto a 320, 390, 768 y 1440 px. Con CPU ralentizada 4×, la carga inicial transfirió aproximadamente 86 kB y la búsqueda tuvo medianas de 2 a 3 ms para actualizar los resultados. El servidor de demostración registró 52 MiB de memoria residente después de 24 lecturas locales. La PWA pública siguió leyendo 52 fichas de su CSV.

### Formato y capacidad del catálogo maestro

El filtro y los colores alternos cubren A1:J111. El formato del catálogo, los colores condicionales de Stock y Estado y el desplegable de Estado se aplican hasta la fila 111. Las filas 62 a 111 quedan disponibles para próximas altas. Las excepciones de edición son B2:B111, D2:H111 y J2:J111. Se compararon los valores y fórmulas antes y después y se verificó que la PWA sigue leyendo 59 fichas del mismo CSV, incluidas las 7 referencias Brother con sus imágenes.

### Preparación de la segunda vista previa

La portada Brother explica cómo recorrer los modelos y consultar las condiciones de compra en verde por WhatsApp. El avance y el retroceso giran la hoja desde bordes opuestos y respetan la preferencia de movimiento reducido. La caché se actualizó a `colipi-v26`.

El paquete de Pages incorpora el video real configurado en `negocio.videoUbicacion`. Se eligió la toma horizontal de 37 segundos para mostrar la fachada y el interior. La copia web conserva la imagen y omite el audio ambiente. Se incorporaron los horarios, Instagram y el enlace directo de Facebook. La portada Brother usa una guía general de consulta mientras el taller confirma sus condiciones de compra en verde. El fondo de la portada se editó a partir de la imagen facilitada por el titular, se optimizó en WebP y se incorporó a la caché `colipi-v27`.

La revisión de la clienta abarca la PWA y su primer ingreso al panel. Después de aprobar ambos, corresponde ejecutar las pruebas unitarias y verificar SEO, seguridad, accesibilidad y el tratamiento real de datos antes del lanzamiento. El dominio canónico sigue pendiente. La documentación de entrega debe registrar las verificaciones ejecutadas y complementar el informe interno ya preparado.

La portada Brother presenta la reseña de la marca y las condiciones informadas por el taller: pago de contado, plazo de entrega de 10 días y garantía de 1 año. El cotizador permite vaciar la selección y actualiza el estado guardado. En la vista previa se comprobó el vaciado y el paso de la portada a la primera ficha. La caché quedó en `colipi-v29`.

Al cotizar por WhatsApp se piden nombre y apellido. Los campos se mantienen en memoria durante la visita y el nombre completo se incorpora al borrador solo al elegir un número oficial. El almacenamiento local sigue guardando únicamente la selección. El borrador presenta cliente, detalle por artículo y total estimado. Los enlaces de WhatsApp usan texto precargado.

La ficha de cotización usa el logo existente y las fotos disponibles del catálogo. Se prepara en el navegador y se guarda como PDF desde el diálogo de impresión. El cliente puede adjuntarla al mensaje de WhatsApp. Incluye nombre, fecha, productos, cantidades, precios, subtotales y total estimado.

### Próximas mejoras o actualizaciones

- **Fase 2 cotizable.** Evaluar el catálogo interactivo de WhatsApp Business con tarjetas de producto y fotos. Levantar la configuración de la cuenta de Colipi, definir qué productos se sincronizan con el catálogo maestro, acordar la operación y cotizar el alcance por separado.
- **Tercera vista previa, solo si se requiere por una corrección.** Emitir un único aviso de primera visita por enlace, con la hora y sin guardar direcciones IP. Activarlo tras una interacción real en la página, como un clic, un toque o una acción de teclado, para que la vista previa automática de WhatsApp no lo dispare al solicitar la URL. El aviso indica actividad en la vista previa y no confirma la identidad de quien la abrió ni su ingreso al panel.

### Instalación y cierre de la segunda entrega

La PWA usa el logo de Colipi en PNG de 192 y 512 px, con una variante adaptable de 512 px que deja margen para los recortes del sistema y un icono de 180 px para la pantalla de inicio de iOS. El manifiesto mantiene `display: standalone` y el service worker precarga los iconos en `colipi-v40`. El paquete de Pages excluye el icono anterior en SVG.

La segunda vista previa ya se compartió con Lorena. La compilación que recibió queda congelada mientras revisa la PWA y confirma su primer ingreso al panel. Después de su aprobación quedan el commit en `dev`, las pruebas de cierre y de instalación en navegador, el push, la publicación con el dominio canónico confirmado y los informes completos de entrega.

### Correcciones locales para Preview 3

- En dev se conservaron los cambios de Preview 2. El CSV entregó 59 fichas, entre ellas siete combos Brother COL-54 a COL-60. Las máquinas individuales no estaban en el maestro. La búsqueda incluye la categoría y el selector abre cada modelo. Los combos se distinguen también en WhatsApp y en el PDF.
- Se cotejaron 14 fotos y 14 capturas del bloque Brother reenviado por Lorena. El archivo brother-preview.csv contiene resúmenes y precios para revisión, con IDs propuestos COL-61 a COL-74. Solo se incorporan a la configuración de preview. Antes de trasladarlos al maestro, volver a comprobar IDs libres, modelos, precios y fotos y retirar las altas de preview. Confirmar BP2150 (mensaje BP2150 CL, foto BP2150L), la asignación por secuencia de BP1530L y el precio de XB2500. El cotejo interno tmp/brother/cotejo.html y los originales no se publican.
- Video con portada, reintento y enlace directo. El servidor servir-preview.mjs sirve .pages-public por loopback con rangos HTTP, en 4193 para revisión. Con --aviso usa 4174 y registra solo la primera hora de interacción en memoria y consola. Usar una instancia nueva por enlace, sin interactuar en la validación pública. Caché v42.
- El primer ingreso de Lorena al panel sigue pendiente de su confirmación. No se abrió túnel ni se cambió el catálogo maestro. Tras aprobación del titular queda preparar el enlace de tres horas con cierre automático y validación HTTPS. Se mantienen los hitos de cierre separados.

### Altas Brother incorporadas al maestro

Se ampliaron las 14 descripciones con las características visibles de las capturas y se incorporaron COL-61 a COL-74 en Catalogo!A62:I75. La columna Imagen contiene rutas relativas a los JPEG originales, como en el resto de la tabla. Se verificaron los valores, la conservación de las filas previas y el CSV publicado. Se retiró la carga auxiliar de preview y se actualizó la caché a v43. No repetir la importación. Las discrepancias de denominación y precio indicadas arriba quedan para edición posterior.
El maestro entrega 73 fichas válidas. Hay 70 fotos distintas y tres servicios sin foto. COL-24 sigue sin nombre como antes. Las 21 imágenes Brother se decodificaron en Edge. La BP1530L tiene una fuente de 520 × 475 px. No se interpoló. El cotejo con el chat abarcó las 14 máquinas reenviadas y se contrastaron los siete combos locales. No se auditó el historial completo de archivos de WhatsApp. El túnel sigue pendiente de aprobación.

### Preview 3 temporal

El titular aprobó seis horas. Túnel activo desde el 16 de diciembre de 2026 a las 18:19:31 hasta el 17 a las 00:19:31 de Chile continental, con cierre programado del servidor y de cloudflared. El supervisor local tmp/preview3/iniciar.mjs registra en hora.txt solo la primera hora y lanza un aviso en Windows. La vista automática simulada y la carga HTTPS sin interacción no lo consumieron. No confundirlo con el ingreso al panel.
Se verificaron por HTTPS el encabezado y la meta noindex, el video parcial, las 73 fichas, las 21 imágenes Brother y los 404 de panel, registro y sitemap. Cloudflare antepone un Allow general al robots.txt del origen. Se añadieron y verificaron bloqueos específicos para los buscadores y la raíz. El panel separado redirige al acceso de Google. Pendiente la confirmación de Lorena.

### Preview 3 en el dominio de LGF (sustituye el túnel temporal anterior)

Se reutilizó lgf-preview-colipi con https://preview.lgfsoluciones.com/colipi/entrega-03/ y cierre automático programado desde el 16-12-2026 a las 18:28:31 hasta el 17-12-2026 a las 00:28:31 de Chile continental. El Quick Tunnel quedó cerrado. La configuración de entrega-02 se conservó sin cambios. La ruta anterior y la raíz responden 404. El servidor usa --entrega-03 --aviso, puerto local 5519 y el supervisor tmp/preview3/lgf.mjs. El aviso único guarda solo la hora en tmp/preview3/lgf-hora.txt. HTTPS verificado sin consumirlo, con noindex en encabezado y HTML, robots restrictivo, exclusiones, 73 fichas, 21 fotos Brother y MP4 por rangos. El primer ingreso al panel sigue pendiente de Lorena.

### Pendiente tras la aprobación de la Preview 3 — navegación del catálogo

Observación del titular. Cuando la portada aún ocupa gran parte de la pantalla y los filtros del catálogo quedan junto al borde inferior, al elegir una categoría los resultados cambian fuera de la vista. Al activar cualquiera de los seis filtros, incluido Todos, desplazar la página hasta el inicio de los resultados o la portada de Brother (A Pedido), dejando el destino visible bajo la cabecera fija. Verificar en móvil y escritorio. Mantener la Preview 3 sin cambios hasta su aprobación.

### Pendiente tras la aprobación de la Preview 3 — contacto y redes del pie de página

Reemplazar los enlaces de texto amarillo subrayado de Facebook e Instagram por sus respectivos logotipos enlazados, conservando las URL actuales. Mantener los dos números de WhatsApp como acciones principales. Ajustar proporciones, alineación y espaciado del bloque para que los logos tengan un peso visual equivalente entre sí y secundario frente a WhatsApp. Verificar en móvil y escritorio el contraste, los nombres accesibles, el foco visible y el área táctil de cada enlace.

### Fase 1 — dos hitos locales de preproducción

El titular confirmó la aprobación de Preview 2 y el primer ingreso de la clienta mediante Google. Sigue vigente la Opción 2 con Cloudflare Pages sin dominio propio. Las referencias anteriores a un ingreso pendiente corresponden al historial de revisión.

El hito A, commit 7f284ea y etiqueta anotada preview-2-aprobada, reconstruye la entrega 02 (v40). Los 91 archivos generados coincidieron con el paquete recuperado y su copia independiente. El inventario SHA-256 identifica el paquete estático. El catálogo externo cambia con el tiempo y no forma parte de la etiqueta.

El hito B conserva la evolución posterior (v43), incluido el selector Brother, las mejoras de video y las 14 fotografías COL-61 a COL-74. Se contrastaron con sus originales y el CSV local de la revisión. De 74 filas de datos se interpretan 73 fichas, con 21 Brother, 70 fotos distintas y tres servicios sin foto. COL-24 sigue sin nombre. El hito B no implica una aprobación adicional. Se excluye tmp completo de Git.

Pausa antes de la Fase 2. Pendientes la privacidad de la fuente pública y la auditoría funcional. Para la Fase 3, el validador de preparar-pages.mjs rechaza pages.dev. Revisar esa restricción antes del build. Los dos ajustes visuales y de navegación siguen sin aplicarse.

### Fase 2 — auditoría de solo lectura sobre dev 3ae0a4d

La PWA descargó anónimamente el CSV de diez columnas, incluidas las dos cantidades y el código interno. Drive mostró un propietario y un editor individuales. En la configuración de publicación aparece Catalogo con republicación automática. El acceso al archivo y la publicación del CSV son mecanismos distintos. El panel lee A:J y permite editar B, D:H y J. El titular realiza altas y gestiona ID, nombre, imagen y carga de existencias. La clienta opera cantidades, precios, descripciones y estado desde el panel. No se han cambiado roles ni campos.

Catalogo tiene 999 filas físicas, 74 filas con ID, 73 fichas válidas y 27 códigos informados y distintos. La fila COL-24 sigue sin nombre. Protecciones verificadas en la interfaz de Sheets, con excepciones B2:B111, D2:H111 y J2:J111. El formato condicional de F y H y la validación de H llegan al 111. Hay 12 fórmulas de Dashboard con referencias que terminan en 54 y dejan fuera 21 fichas posteriores. Antes de ampliar, respaldar libro y permisos, comprobar rangos del filtro y bandas y extenderlos junto con formatos, validaciones, excepciones y fórmulas a 201 como mínimo. Conservar las protecciones de Dashboard y de las columnas A, C e I.

Pruebas realizadas en local. Pasaron las 10 pruebas de panel. Se verificaron lectura de CSV con comas, comillas, saltos, duplicados y código con ceros, las seis categorías, búsqueda, paginación, cuatro fotos de galería, zoom, cierre por teclado y retorno del foco, 21 fotos Brother y navegación, reproducción del video, topes, subtotal, decremento, persistencia sin nombre, vaciado, PDF con logo y foto y los dos borradores interceptados sin envío. El panel demo guardó y reactivó en memoria. Edge no informó impedimentos de instalación, activó v43, recuperó la interfaz sin conexión y recargó el catálogo al reintentar en línea. No se instaló en un dispositivo físico. En 360, 768 y 1366 px no hubo desbordamiento horizontal. Axe 4.10.3 señaló el enlace de crédito del pie y el área efectiva del selector Brother en 360 y 768. Revisar solapamiento de cabecera al desplazar. Sin hallazgos automáticos en las vistas probadas del panel demo. Las pruebas complementarias y PDF sintéticos quedan únicamente en tmp/fase2.

Propuesta pendiente de autorización. Conservar el maestro y el panel. Generar CSV anónimo mediante un servicio de solo lectura con lista permitida, sin exponer la hoja ni devolver columnas adicionales. Campos ID público estable, categoría, nombre, descripción, precio, disponibilidad derivada, últimas unidades, imagen y código comercial validado solo si está autorizado. Separar parser público de lector privado del panel. Verificar por servidor cada incremento, restauración y cierre de cotización mediante ID y cantidad, sin datos personales, sin devolver cantidades internas ni descontar inventario. Mantener agotados como consultas según el diseño, servicios y Brother según sus reglas. Stock desconocido requiere confirmación. La validación exacta permite inferir un límite por intentos, incluso si no se publica el número. Preservar umbral comercial y límite de 999. Antes del cambio probar equivalencia, caché, CORS y fallos en entorno aislado. Solo con permiso retirar publicación anterior y verificar acceso anónimo a ambas fuentes. Hasta entonces persiste la exposición.

Pausa sin cambios en Sheets, publicaciones, permisos, aplicación ni infraestructura. Fase 3 pendiente, incluido revisar el rechazo de pages.dev en preparar-pages.mjs.

### Fase 2 — respaldo, ampliación y validación local autorizados

Se creó en Mi unidad la copia privada «Colipi respaldo Fase 2 — antes de ampliar a 200 productos». Se comprobó que solo tiene propietario y que los datos de las dos pestañas coincidían en valores, fórmulas, formatos de celda y validaciones de los rangos leídos. La copia no hereda la compartición del maestro. El maestro mantiene propietario y editor. No se modificaron datos operativos, permisos de archivo ni la publicación del CSV.

En Catalogo se verificaron el filtro y las bandas hasta J201, las cuatro reglas de formato condicional hasta la fila 201, 200 validaciones en H y las excepciones B2:B201, D2:H201 y J2:J201. Se conservaron los editores de las protecciones. El Dashboard cuenta registros con ID y nombre, mantiene el indicador de stock físico positivo, calcula categorías activas y evita división por cero. Totales verificados de 30 repuestos, 16 accesorios, 3 máquinas, 3 servicios y 21 Brother. Hay 200 posiciones, una ocupada por COL-24 incompleta. Completarla o ampliar una fila más si se decide reservarla al llegar a 200 fichas válidas.

La PWA v44 usa catalogo-publico.js y las rutas relativas GET api/catalogo.csv y POST api/cantidades. El servidor local usa fuente-catalogo.mjs. El CSV proyecta solo nueve campos y conserva los códigos comerciales válidos según la categoría y la configuración vigente. No publica los campos de inventario. La versión se calcula solo sobre los datos públicos. Los POST de validación llevan pares de ID y cantidad. Un cambio público invalida la cotización y requiere revisión. Si una selección restaurada supera el stock, se reduce la línea afectada a una unidad con aviso, sin devolver el stock al navegador. Los agotados siguen admitiendo consultas, los valores desconocidos quedan por confirmar. No hay reservas ni descuentos. Un tope observable aún se puede inferir por intentos.

Para reproducir en PowerShell desde la raíz con la instantánea local ignorada por Git
1. node preparar-pages.mjs --preview
2. $env:COLIPI_CSV_LOCAL = (Resolve-Path 'tmp/brother/actual.csv').Path
3. node servir-preview.mjs
4. Abrir http://127.0.0.1:4193/ y detener el servidor local al terminar.

Pruebas con node --test fuente-catalogo.test.mjs panel/panel.test.mjs, 14/14. Edge local con instantánea y datos sintéticos, paridad en 73 fichas, 27 códigos y 70 fotos, tope, revalidación de precio y disponibilidad, restauración, fallo de conexión, PDF y dos WhatsApps interceptados en 360, 768 y 1366. Los archivos privados respondieron 404. Persisten observaciones de accesibilidad del crédito y del selector Brother. No se ha probado el nuevo lector con credenciales reales. El paquete estático solo no sirve las dos rutas. Se requiere homologar el adaptador de servidor, limitar solicitudes y probar la integración antes del cambio de fuente. Pausa antes de desplegar o revocar la publicación anterior, que continúa exponiendo el CSV original. No iniciar Fase 3 ni cambiar el validador de pages.dev sin autorización.
## Fase 2 · Worker local después de 168566a

El tercer commit en dev consolida la fuente derivada y los topes. Los cambios posteriores del Worker quedan sin commit. catalogo-servidor.mjs comparte la lógica con el adaptador local. catalogo-worker/wrangler.toml no habilita URL pública. Mantener GET /api/catalogo.csv y POST /api/cantidades en el mismo origen de la PWA. Sin caché de inventario. Límites aproximados por dirección y ubicación de Cloudflare de 10 lecturas y 20 validaciones por minuto. El Worker no registra direcciones. El tope puede inferirse con consultas repetidas.

Configurar en el servidor COLIPI_CLIENT_EMAIL, COLIPI_PRIVATE_KEY y COLIPI_SPREADSHEET_ID mediante secretos con una cuenta exclusiva de lectura del maestro. Nunca pasar la clave del panel al navegador. Confirmar permisos, cuotas y conexión antes del corte. No se han configurado credenciales ni rutas externas.

Pruebas con node --test catalogo-worker/worker.test.mjs fuente-catalogo.test.mjs panel/panel.test.mjs (16/16), compilación Wrangler en seco y emulación con 20 respuestas 400 para listas vacías y 429 en la consulta 21. Lectura autenticada mediante conector Google y prueba local sobre instantánea privada temporal, 73 fichas del panel y 73 públicas. Cambios con catalogService.save solo en memoria, cantidad, precio, pausa y reactivación. Falta validar OAuth de lectura del Worker y una modificación reversible desde el panel real con permiso. CSV antiguo activo y exposición pendiente. Solicitar autorizaciones independientes para despliegue de prueba, revocación con verificación anónima posterior y Fase 3.

## Fase 3 · Preparación local en dev

Se desplegó el Worker privado de lectura con cuenta lectora exclusiva. La primera clave se retiró antes de compartir el maestro. Renovar el certificado antes del 19 de diciembre de 2027. La prueba en el panel real cambió y restauró una descripción, con igualdad de los valores del maestro y recuperación de la versión original del catálogo.

Publicación web de Catalogo detenida en Google Sheets. Dos rondas anónimas devolvieron 401 para el CSV histórico, HTML publicado, exportación directa, editor y consulta gviz del maestro, sin datos internos. Los clientes antiguos que dependan de ese CSV ya no podrán descargarlo.

Opción 2 con https://servicio-tecnico-colipi.pages.dev/ como URL canónica. HTTPS ya responde con una página de Colipi en construcción. Confirmar el proyecto en la cuenta correcta antes de sustituirla, pues Wrangler devolvió 10000 al listar Pages. Si cambia el nombre, actualizar config.js y wrangler.toml y regenerar. La función de Pages se compila desde functions/ en la raíz y usa el vínculo privado LECTOR del wrangler.toml raíz. El paquete estático por sí solo no incluye la API. Usar configuración explícita catalogo-worker/wrangler.toml para el Worker y la propia del panel para el panel.

Ejecutar node preparar-seo.mjs, node preparar-pages.mjs --production y node auditar-pages.mjs. Resultado local de 106 archivos y 12 790 627 bytes. PWA v45, 16 pruebas superadas. Función de Pages compilada en local, enlazada temporalmente al Worker real tras revocar el CSV. Lectura de 73 fichas con 70 referencias de imagen y validación HTTP 200, no-store y ruta no permitida 404. Sin despliegue de Pages. Pausa antes de commit, merge, push o publicación. Verificar en producción HTTPS, rutas, SEO y aislamiento del panel después de la autorización.

## Fase 3 · Acceso a Pages confirmado

Tras renovar la sesión de Wrangler, las consultas del proyecto servicio-tecnico-colipi y de sus despliegues de producción finalizaron correctamente. Se confirmó servicio-tecnico-colipi.pages.dev y la rama main en producción. Queda resuelto el error 10000. Auditoría local repetida con 106 archivos y 16/16 pruebas correctas. El cuarto commit en dev agrupa el lector, la integración con Pages, el SEO y la auditoría. La publicación existente no se modificó. Esperar autorización para integrar en main, enviar cambios y desplegar.

## Fase 3 · Producción verificada

main avanzó sin conflictos hasta cde4447 y origin/main y Cloudflare Pages confirmaron ese mismo commit. Antes del push se cambió la salida de Pages de la raíz a .pages-public y se configuró node preparar-seo.mjs && node preparar-pages.mjs --production && node auditar-pages.mjs. Los pushes a main activan la publicación automática.

HTTPS 200 y SEO coincidente con el paquete. 73 fichas, 21 Brother, 70/70 imágenes. Validación 200, 409 y 400 según entrada. Edge 360 y 1366, filtros, carrito, PDF y dos destinos WhatsApp interceptados. Sin errores de instalabilidad en perfil normal, interfaz offline y recuperación del catálogo en línea. Diez rutas internas 404 en Pages, cinco accesos anónimos a Sheets 401. Panel con acceso autenticado y búsqueda verificados sin guardar cambios, API anónima 403. Pausa antes de Fase 4.

## Controles adicionales para el cierre de Fase 4

Se verificaron manifiesto, iconos, SEO y restricciones de acceso en producción. Quedan pendientes pruebas físicas en Android e iOS y revisar la marca gris incrustada en los cuatro iconos. El maskable cumple la zona segura. Los cuatro alias de despliegue de Pages respondieron con noindex, sin previews de rama exitosas. El túnel antiguo respondió 530. Panel anónimo con noindex y API bloqueada. La compilación preview local fue restrictiva. La auditoría de producción espera sitemap y no sirve para validar una futura rama preview. Guía LGF conservada fuera del repositorio y del paquete público. No se solicitó indexación en este control.

## Fase 4 · Entrega preparada al 20-12-2026

Google verificó la propiedad de prefijo HTTPS mediante una ruta dedicada publicada en f9a4b50. Conservarla al integrar nuevas versiones desde dev. Portada, mapa y catálogo respondieron 200. Sitemap enviado y accesible según la prueba en vivo, pero el informe de Google aún indicó «No se ha podido obtener». El intento de solicitar indexación de la portada fue rechazado por cuota diaria. Reintentar al restablecerse la cuota y verificar por separado el estado real del índice.

Entrega externa al repositorio con 106 archivos del sitio, siete PDF, instrucciones y sumas de integridad. ZIP validado y guía de LGF separada. Acta sin firma, garantía de 30 días corridos desde conformidad propuesta. Pendientes la revisión visual de la marca gris, instalación en Android e iPhone físicos, carga hasta 150–200 productos, conciliación de pagos y boleta. Sin cambios en PNG.

## Instalación de la PWA · dev · 20-12-2026

Botón en el pie, bajo los números de WhatsApp y junto a los iconos SVG de Facebook e Instagram (Simple Icons v13), con solicitud del navegador cuando está disponible y guía por plataforma en los demás casos. Se oculta en modo independiente o al instalarse. Caché local v47. Pruebas en Edge a 320, 360, 390, 768 y 1366 px, eventos de aceptación y cancelación simulados y guía de Safari. Pendiente comprobar instalación real en Android e iPhone. Publicado en Pages con las funciones de main, incluida la verificación de Google. Los 106 archivos coincidieron con producción y el ZIP privado se actualizó en el mismo enlace. Conservar la ruta de Google en futuras integraciones.
