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
