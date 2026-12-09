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
