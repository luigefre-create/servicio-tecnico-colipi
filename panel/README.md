# Panel privado de catálogo de Colipi

El panel usa HTML, CSS y JavaScript nativos y un servidor Node.js, sin dependencias de instalación. Se ejecuta aparte de la PWA y comparte su interpretación de categorías, precios y disponibilidad. La PWA conserva su URL CSV y sus archivos.

## Vista previa local

Con Node.js 24, ejecuta estos comandos desde la raíz del repositorio.

```powershell
node panel/servidor.mjs --demo
node --test panel/panel.test.mjs
```

La [vista previa](http://127.0.0.1:5512/) sirve 53 fichas de ejemplo. Los cambios de demostración viven en memoria hasta reiniciar el proceso. La demostración solo acepta el host local y carece de conexión con el libro.

## Activación en Cloudflare Workers Free con Google

1. En el proyecto `servicio-tecnico-colipi` de Google Cloud, registra una [aplicación web OAuth](https://developers.google.com/identity/openid-connect/openid-connect#set-up-oauth-20) para cuentas externas y usa `https://panel-colipi.lgfsoluciones.com/auth/google` como URI de retorno autorizada. Prueba primero con el correo del propietario en la lista de usuarios de prueba de Google. El Worker pide `openid email` y aplica su propia lista de cuentas Gmail autorizadas.
2. Habilita Sheets API. Comparte una copia privada de prueba del libro con una cuenta de servicio dedicada como editora, con permiso para las celdas habilitadas. Guarda el JSON de esa cuenta fuera del repositorio.
3. Para la primera instalación, sube el Worker sin `[[routes]]` hasta terminar la configuración privada. Con Wrangler autenticado, ejecuta `node panel/preparar-activos.mjs` y `npx wrangler deploy --config panel/wrangler.toml --dry-run` para validar el paquete. Publica con `npx wrangler deploy --config panel/wrangler.toml`. Las URL `workers.dev` y de vista previa permanecen desactivadas.
4. Añade las variables y secretos de esta tabla al Worker. El origen y la ruta exacta del subdominio ya están definidos en la configuración actual. En una nueva instalación, añade la ruta solo después de cargar los secretos.
5. Prueba el acceso permitido, el rechazo de cuentas ajenas, los encabezados de indexación y una edición de ida y vuelta en la copia. Tras validar, activa el libro operativo, incorpora el correo de la clienta a la lista del Worker y comprueba que el CSV público continúa disponible. Completa la publicación de la aplicación OAuth en Google para evitar depender de una lista de usuarios de prueba y retira de la cuenta de servicio el permiso sobre la copia cuando corresponda.

| Nombre | Configuración del Worker |
| --- | --- |
| `COLIPI_OAUTH_CLIENT_ID` | Identificador del cliente OAuth web de Google |
| `COLIPI_OAUTH_CLIENT_SECRET` | Secreto del cliente OAuth web |
| `COLIPI_SESSION_SECRET` | Secreto aleatorio de 32 bytes en base64url, exclusivo del panel |
| `COLIPI_PANEL_EMAILS` | Secreto con los correos Gmail habilitados, separados por coma |
| `COLIPI_SPREADSHEET_ID` | ID de la copia privada para pruebas o del libro operativo al activarlo |
| `COLIPI_GOOGLE_CREDENTIALS` | Secreto con el JSON de la cuenta de servicio de Sheets |

El panel verifica el token de identidad en el servidor y emite una cookie de sesión HTTPS de 12 horas. Cada solicitud comprueba que el correo sigue autorizado. Quitar su correo de `COLIPI_PANEL_EMAILS` revoca el acceso en el siguiente despliegue. Rotar `COLIPI_SESSION_SECRET` invalida todas las sesiones.

Un Durable Object por libro serializa las escrituras aunque lleguen a distintas instancias del Worker. Sheets conserva el catálogo. Durante inserciones o reordenamientos manuales de filas, coordina los guardados porque Sheets escribe por posición. El maestro permite edición en `B2:B111`, `D2:H111` y `J2:J111`. Para incorporar productos después de la fila 111, extiende las excepciones de `B`, `D:H` y `J` en la protección de `Catalogo`.

## Código de producto

`J1` contiene `Codigo_Interno`. En el panel, se ingresa el número y se conserva como texto. Los prefijos fijos son `SER`, `REP`, `ACC`, `EQU` y `BRO`. Si cambia la categoría, el mismo número pasa al nuevo prefijo cuando el código está libre. Los códigos duplicados se rechazan. Las búsquedas del panel aceptan el código y el ID técnico. Las fichas públicas y los mensajes de WhatsApp muestran el código de J si existe y omiten `COL-…`. El ID técnico sigue en la columna A y en el CSV público para identificar los artículos de las cotizaciones guardadas.

Para revertir la vista pública, cambia `negocio.usarCodigoProducto` a `false` en `config.js`, incrementa la versión de `sw.js` y vuelve a generar el paquete de la PWA. Para revertir el panel, selecciona en **Deployments** la versión anterior al campo `e0208610-f48d-4ea2-826c-a07ce04c7e01`. Ese despliegue usaba el maestro y autorizaba solo al titular. Si se requiere conservar el acceso de la clienta, reinstala la lista actual `COLIPI_PANEL_EMAILS` tras la reversión. La columna J conserva los datos en ambos casos.

## Separación del SEO en Cloudflare Pages

El subdominio del panel aplica `X-Robots-Tag: noindex` y un `robots.txt` restrictivo. `node preparar-pages.mjs` genera una vista de prueba de la PWA en `.pages-public`, con `noindex` y sin sitemap. La salida excluye el panel. Para la publicación definitiva, configura `negocio.urlPublica` en `config.js`, ejecuta `node preparar-seo.mjs` y genera `.pages-public` con `node preparar-pages.mjs --production`. En una compilación de Cloudflare, `--production` solo habilita indexación desde la rama `main`.

## Activación privada con el servidor Node.js

Se necesita una aplicación de Cloudflare Access para el origen HTTPS del panel y una cuenta de servicio con permiso de escritura en los campos habilitados de una hoja de pruebas. Usa una copia sin publicar para la primera prueba con credenciales. El panel valida la firma del JWT, el emisor, la audiencia y los correos autorizados en el servidor.

| Variable de entorno | Valor |
| --- | --- |
| `COLIPI_PANEL_ORIGIN` | Origen HTTPS exacto del panel, sin barra final |
| `COLIPI_ACCESS_ISSUER` | Dominio del equipo de Cloudflare Access con `https://` |
| `COLIPI_ACCESS_AUD` | Identificador de audiencia de la aplicación |
| `COLIPI_PANEL_EMAILS` | Correos autorizados, separados por coma |
| `COLIPI_SPREADSHEET_ID` | ID del libro de pruebas o del libro operativo al activar |
| `COLIPI_GOOGLE_CREDENTIALS` | Ruta del JSON de cuenta de servicio, fuera del repositorio |
| `COLIPI_PANEL_PORT` | Puerto local opcional, 5512 por defecto |

Con esas variables, inicia `node panel/servidor.mjs` sin `--demo`. El servidor escucha en `127.0.0.1`. La aplicación de Access debe proteger todo el origen, incluidas las rutas `/api/`. Mantén la credencial con acceso restringido en el servidor.

El panel escribe como valores literales Categoría, Descripción, Precio, Stock, Stock mínimo, Estado y Código interno si `Codigo_Interno` está en J. La cuenta de servicio necesita permiso sobre esas celdas en Sheets. Al incorporar productos fuera de las excepciones actuales, amplía los rangos editables del libro si corresponde. El panel exige que `Catalogo` conserve el `gid=0` y el orden de los nueve encabezados base.

Una sola instancia serializa guardados y rechaza una versión obsoleta del mismo producto. Google Sheets no ofrece una escritura condicional por ID de producto en esta integración. Si el propietario inserta o reordena filas desde Sheets, coordina esa operación con los guardados del panel. Antes de activar el libro real, comprueba la sesión de la clienta, una escritura de ida y vuelta en la copia y la continuidad del CSV publicado.
