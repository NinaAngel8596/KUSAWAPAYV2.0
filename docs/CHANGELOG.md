# Changelog

## Sprint 1 — Arquitectura V2

### Agregado
- `src/config/constants.ts`, `src/config/storage.ts` y `src/config/api.ts`
  (BaseURL, timeout y acciones WordPress centralizadas).
- `src/api/client.ts`: instancia de Axios única, con interceptor de Bearer
  token y normalización de errores; helper `wpAction()`.
- `src/storage/secureStorage.ts`: `guardarToken`, `leerToken`,
  `guardarCliente`, `leerCliente`, `guardarContrato`, `leerContrato`,
  `eliminarSesion`.
- `src/api/auth.ts`: `login()`, `logout()`, `me()`.
- `src/api/contratos.ts`: `obtenerContrato()`, `obtenerCronograma()`,
  `obtenerHistorial()`.
- `src/hooks/useContrato.ts`, `useHistorial.ts`, `useCronograma.ts`.
- `src/types/index.ts`: modelos compartidos (Cliente, ContratoActivo,
  Dashboard, Cuota, HistorialItem, ApiResult, SesionLogin).
- `tsconfig.json`, `typescript` y `@types/react` como devDependencies.
- Carpetas `components/`, `features/`, `models/`, `navigation/` (esqueleto
  para próximos sprints).
- `docs/ARCHITECTURE.md`, `docs/API.md`, `docs/SECURITY.md`,
  `docs/ROADMAP.md`, `docs/CHANGELOG.md`.

### Cambiado
- `AuthContext` reescrito como `AuthContext.tsx`: ahora solo almacena
  `token`, `cliente`, `contratoActivo`, `loading`; expone `login()` y
  `logout()` (antes `iniciarSesion()`/`cerrarSesion()`).
- `LoginScreen`, `HomeClienteScreen`, `DetallesCuentaScreen`,
  `SplashScreen` migradas al nuevo `AuthContext` y a los hooks de
  `api/contratos.ts`.
- `.gitignore`: se agrega `node_modules/`.

### Eliminado
- `src/context/AuthContext.js` (legacy, JS) → reemplazado por `.tsx`.
- `src/services/authService.js` → reemplazado por `api/auth.ts`.
- `src/services/clientesService.js` → reemplazado por `api/contratos.ts`.
- `src/storage/secureStore.js` → reemplazado por `storage/secureStorage.ts`.
- `src/api/contrato.ts` (stub vacío) → reemplazado por `api/contratos.ts`.

## Post Sprint 1 — Data de prueba enriquecida

Para no bloquear el desarrollo frontend mientras se espera el backend de
Julio (`login_codigo.php` / `kp_login_codigo`), se amplió el modo demo con
varios escenarios seleccionables por código:

- `DEMO123` / `DEMO` → crédito al día.
- `DEMOVENCIDO` → cuota vencida.
- `DEMOFIN` → crédito completado.
- `DEMOMULTI` → crédito recién iniciado (base para probar selector de
  contratos en un sprint futuro).

`src/demo/demoData.js` ahora expone `demoClienteParaCodigo()`,
`demoDashboardParaEscenario()` y `demoHistorialParaEscenario()`.
`api/auth.ts` y `api/contratos.ts` se actualizaron para usar estas
funciones en vez de un único objeto fijo. Cuando el backend real esté
listo, basta con `DEMO_ENABLED = false` — no hay que tocar pantallas,
hooks ni la capa de red.

## Post Sprint 1 — Fixes

- `fix(screens)`: `HomeClienteScreen` tenía una referencia colgante a una
  función `cargar()` que ya no existía tras migrar al hook `useContrato`
  (rompía el botón "Pagar ahora"). Corregido usando `refresh` del hook.
- `fix(ui)`: `assets/kusawa-logo.png` tenía un fondo blanco opaco (no
  transparente), por lo que se veía como un parche blanco sobre el header
  azul. Se hizo transparente y se agregó `assets/kusawa-logo-light.png`
  (wordmark en blanco, ícono naranja intacto) para usar sobre fondos
  oscuros. `HomeClienteScreen` ahora usa la variante clara en su header.

## Sprint 2 — Cierre de deuda técnica + componentes reutilizables

### Agregado
- `src/api/pagos.ts`: `crearPagoQR()`, `consultarEstadoPago()`.
- `src/hooks/usePago.ts`: crea el QR y hace polling del estado (une lo que
  antes estaba repartido entre `RealizarPagoScreen` y `usePagoStatus.js`).
- `src/config/constants.ts`: `POLL_INTERVAL_MS`, `POLL_TIMEOUT_MS`
  (antes en `config/env.js`).
- `src/components/`: `PrimaryButton`, `InputCodigo`, `EstadoCredito`,
  `CuotaCard`, `LoadingOverlay`, `ErrorState`, `EmptyState`, `Header`.
- `src/navigation/AppNavigator.tsx`: `RootStackParamList` tipado + el
  `Stack.Navigator` que antes vivía en `App.js`.

### Cambiado
- `LoginScreen`, `HomeClienteScreen`, `DetallesCuentaScreen`,
  `RealizarPagoScreen`: reescritas para consumir los componentes nuevos y
  `usePago` en vez de estilos/lógica inline duplicados.
- `App.js`: queda mínimo (`AuthProvider` + `AppNavigator`).
- `src/config/api.ts`: nota de migración actualizada (ya no depende de
  `env.js`).

### Eliminado
- `src/services/pagosService.js` → reemplazado por `api/pagos.ts`.
- `src/api/wordpress.js` → reemplazado por `api/client.ts` (`wpAction`).
- `src/config/env.js` → reemplazado por `config/api.ts` + `config/constants.ts`.
- `src/hooks/usePagoStatus.js` → reemplazado por `hooks/usePago.ts`.
- `src/components/.gitkeep`, `src/navigation/.gitkeep` (carpetas ya con
  contenido real).

Con esto no queda ningún módulo usando el patrón anterior (fetch directo +
`env.js`): toda la app pasa por `api/client.ts`.

## Post Sprint 2 — Alineación con el backend real

Julio compartió el código real de `historial_pagos.php` y el esquema de
`sales`. Se corrigió `api/contratos.ts` para que coincida con el
contrato real en vez de un supuesto:

- La venta se busca por `sale_id === credito_id`, ya no por posición
  (`venta_idx`) en el arreglo `ventas`.
- `vencida` se lee directo del campo booleano de cada cuota — antes se
  derivaba (mal) de `estado_app === "overdue"`, que en la práctica nunca
  ocurre (`estado_app` solo vale `"pendiente"` o `"pagado"`), así que
  ninguna cuota se marcaba como vencida.
- Los montos se formatean con `.toFixed(2)` porque el backend los envía
  como número, no como string.
- Se usa `venta.resumen.proxima_cuota` (ya calculado por el backend) en
  vez de recorrer el cronograma para encontrarlo.
- `obtenerHistorial()` refleja que `historial_pagos` solo trae pagos
  confirmados (`estado_label: "Pagado"`) — las cuotas pendientes/vencidas
  se consultan con `obtenerCronograma()`. `CuotaCard` acepta `"Pagado"` y
  `"Confirmado"` (modo demo) como pagado.
- `docs/SECURITY.md` se actualizó con el esquema real de `sales`:
  `codigo_acceso` debe ser una columna nueva y aleatoria — **no**
  reutilizar `idoperacion` (es secuencial: `P_2`, `P_3`... y por lo tanto
  adivinable), y `credito_id` debe ser `sales.id` (coincide con `sale_id`
  de `historial_pagos.php`). Se agregó también el ejemplo de la acción de
  WordPress `kp_historial` con el header `X-API-Key` real.

## Login real en producción — idoperacion + codigo_verificado_at

Decisión final (documentada en `docs/SECURITY.md`): en vez de la columna
`codigo_acceso` propuesta arriba, se reutiliza `sales.idoperacion` tal cual
(riesgo aceptado, compensado con rate limiting). Se construyó y verificó de
punta a punta:

- `backend/login_codigo.php`: nuevo endpoint en `angel.jportales.com`,
  junto a `historial_pagos.php` (mismo esquema de `X-API-Key`, mismo
  `db()`). Busca por `idoperacion` ignorando guiones de los dos lados
  (`REPLACE(UPPER(idoperacion), '-', '')`), y marca
  `sales.codigo_verificado_at = NOW()` la primera vez, solamente.
  `ALTER TABLE sales ADD COLUMN codigo_verificado_at DATETIME NULL;` ya se
  corrió en producción.
- Acción `kp_login_codigo` agregada en el `functions.php` de WordPress,
  mismo patrón que `kp_proxy_historial` ya existente para
  `historial_pagos.php`.
- `fix(auth)`: `utils/acceso.js` normalizaba el código quitándole los
  guiones para que sea más fácil de tipear, pero el backend comparaba
  exigiéndolos — se ajustó `login_codigo.php` para comparar ignorando
  guiones de ambos lados, así el cliente puede escribir el código con o sin
  guiones indistintamente.
- Probado end-to-end: curl directo a `login_codigo.php`, curl vía proxy
  WordPress, y login real desde la app con un `idoperacion` de producción.
  `codigo_verificado_at` confirmado en la base tras el primer login.

### Liquidación (cancelar el crédito de una sola vez)

`historial_pagos.php` expone `venta.resumen.opciones_pago.liquidacion`
(monto para cancelar todo el crédito de una vez, distinto de la próxima
cuota) — ya se mostraba en el portal web (`portal_pagos`) pero no existía
en la app. Se agregó:

- `types/index.ts`: nuevo tipo `Liquidacion` + campo `Dashboard.liquidacion`.
- `api/contratos.ts`: mapea `opciones_pago.liquidacion` (solo si
  `disponible: true`) a `Dashboard.liquidacion`. También se corrigió un
  desajuste de tipos preexistente: `cronograma` traía `monto`/`pendiente`
  como número directo desde la API sin formatear a string (roto contra el
  tipo compartido `Cuota`).
- `demo/demoData.js`: los 4 escenarios ahora incluyen `liquidacion` (con
  `completado` en `null`, ya que un crédito pagado no tiene nada que
  liquidar) para poder previsualizar la tarjeta sin depender del backend.

**Corrección posterior:** se probó primero como `components/LiquidacionCard.js`
mostrada en `HomeClienteScreen`, pero se decidió que solo tiene que
aparecer en `DetallesCuentaScreen` (historial de pagos) — se sacó de Home
y el componente se eliminó (quedaba sin uso). Además, `DetallesCuentaScreen`
ya tenía una tarjeta "Monto a liquidar" propia que usaba `resumen.saldo`
(saldo total, sin descuento); se corrigió para que use
`dashboard.liquidacion` (el monto real, con el descuento de interés).

## Sprint 3 — Observabilidad + TypeScript completo

### Observabilidad (base interna, sin dependencias externas)

- `utils/logger.ts` (nuevo): único punto de logging de la app —
  `logger.debug/info/warn/error`. Silencioso en producción salvo
  warn/error. Ningún otro archivo debe llamar a `console.*` directamente.
- `components/ErrorBoundary.tsx` (nuevo): envuelve `<AppNavigator/>` en
  `App.js`. Antes, un error de render tiraba toda la app a una pantalla
  blanca sin ningún registro; ahora se loguea (stack + componentStack) y
  se muestra `ErrorState` con botón "Reintentar".
- `api/client.ts`: los interceptors ahora miden duración y loggean cada
  request (acción de WordPress extraída del body/params, status,
  duración) — `debug` si sale bien, `error` si falla. Es el único punto
  por donde pasa toda la red de la app.

Queda listo para conectar un servicio externo (Sentry u otro) más
adelante tocando solo `logger.ts` — se decidió explícitamente no sumarlo
todavía.

### TypeScript completo en screens/ y components/

Se migraron **todas** las pantallas (`SplashScreen`, `LoginScreen`,
`HomeClienteScreen`, `DetallesCuentaScreen`, `RealizarPagoScreen`) y
**todos** los componentes reutilizables (`PrimaryButton`, `InputCodigo`,
`EstadoCredito`, `CuotaCard`, `LoadingOverlay`, `ErrorState`,
`EmptyState`, `Header`) de `.js` a `.tsx`. `tsc --noEmit` corre limpio
sobre todo `src/`.

- Cada pantalla usa `NativeStackScreenProps<RootStackParamList, "Nombre">`
  para tipar `route`/`navigation` — ya no hay props sin tipar en
  `route.params`.
- Fixes menores que salieron al tipar (sin cambio de comportamiento):
  `HomeClienteScreen` tenía una referencia muerta a `dashboard.mensaje`
  (nunca existió en el tipo `Dashboard`); `SplashScreen` separó en
  if/else una navegación condicional que React Navigation no tipaba bien
  con una sola llamada; `RealizarPagoScreen` ahora solo monta `<WebView/>`
  cuando `voucherUrl` ya existe (antes se le podía pasar `undefined` al
  `source.uri` sin que nadie lo notara).
- Quedan en `.js` (a propósito, no son pantallas ni componentes):
  `demo/demoData.js`, `utils/acceso.js`, `utils/fecha.js`,
  `theme/index.js` — lógica/datos puros, sin JSX ni props que tipar.

## Sprint 4 — Pago real con PagoDirecto

### Agregado
- `api/pagos.ts` reescrito contra el contrato real de
  `pagodirecto_crear_pago.php`/`pagodirecto_consultar_pago.php`:
  `crearPagoQR(saleId, {companyId, tipoPago})`,
  `consultarEstadoPago(paymentId, demo?)`. Nuevo shape de `Pago`:
  `{ paymentId, paymentUrl, referenceCode, monto }`.
- `hooks/usePago.ts` reescrito para el nuevo contrato:
  `usePago({demo, saleId, companyId, tipoPago})`.
- `config/api.ts`: `WP_ACTIONS.PAGODIRECTO_CREAR_PAGO` /
  `PAGODIRECTO_CONSULTAR_PAGO`.
- `api/contratos.ts` / `types/index.ts`: `Dashboard.companyId` (de
  `venta.company_id`, default 1) — lo necesita PagoDirecto para saber a
  qué empresa/tenant pertenece la venta.
- `demo/demoData.js`: los 4 escenarios incluyen `companyId: 1`;
  `crearPagoDemo()` devuelve el nuevo shape de `Pago`.

### Fix — autenticación real de las acciones de PagoDirecto
Al conectar el botón "Pagar" real por primera vez, la API devolvía
"API Key incorrecta" a pesar de que la key coincidía en varios tests de
diagnóstico. La causa real, encontrada solo al leer el código fuente de
`inc/pagodirecto.php`: `pagodirecto_crear_pago.php` /
`pagodirecto_consultar_pago.php` están protegidos por
`pd_auth_external_api()`, que valida contra `historial_api_keys.php` —
el mismo registro que ya usan `kp_historial`/`kp_login_codigo`. Se
había asumido (mal) que hacía falta una key nueva y distinta, propia de
PagoDirecto (el UUID de `pd_cfg('api_key')`) — ese UUID es la credencial
de PagoDirecto con su banco, la usa el backend internamente, WordPress
nunca la envía. Fix: la acción de WordPress para estos dos endpoints usa
`KUSAWA_API_KEY` (la misma key `kusawa_live_...` de siempre). Lección: en
integraciones de terceros, verificar el modelo de autenticación contra el
código fuente real antes de asumirlo por la documentación o el ejemplo.

### Fix — QR recortado dentro del WebView
El QR se veía recortado dentro del WebView. Causa: se estaba cargando
`iframe.payins.pagodirecto.pe/payins/{token}` (variante pensada para
`<iframe>` embebido en web, sujeta a X-Frame-Options/CSP). PagoDirecto
expone una segunda variante con el mismo token,
`api.payins.pagodirecto.pe/payins/{token}` ("HTML directo"), pensada
para apps móviles con WebView a pantalla completa. Fix: usar esa
variante, cargada como navegación completa del WebView (no embebida
dentro de otro layout HTML). Pendiente del lado backend: agregar
`html_url` (mismo token, subdominio `api.payins...`) a la respuesta de
`pagodirecto_crear_pago.php` para no reconstruir la URL a mano en el
frontend.

## Pago informativo para v1 de Play Store

Decisión: la primera versión publicada en Play Store mantiene el pago
**solo informativo** (como la primera versión de la app), aunque el
motor real de PagoDirecto ya esté implementado y probado. Se prioriza
publicar cuanto antes (la cuenta de desarrollador llevaba casi un año sin
ninguna app enviada a revisión, en riesgo de cierre por inactividad) por
sobre terminar de integrar el pago real.

- `RealizarPagoScreen.tsx` reescrita: sin `WebView` ni `usePago`, solo
  muestra el resumen de la cuota, los datos de Yape
  (`config/constants.ts` → `PAGO_INFO`) y un aviso para confirmar el
  pago por WhatsApp con el asesor.
- `config/constants.ts`: nuevo `PAGO_INFO` (`yapeNumero`, `titular`).
- `navigation/AppNavigator.tsx`: `RootStackParamList.RealizarPago` gana
  `companyId: number` (para cuando se reactive el pago real).
- `api/pagos.ts` y `hooks/usePago.ts` quedan implementados y sin usar por
  ninguna pantalla — listos para reactivar cuando se decida (ver
  `docs/ROADMAP.md`, "Sprints futuros").

## Preparación para Google Play Store

- `assets/icon.png` / `assets/adaptive-icon.png`: eran el wordmark
  completo (`kusawa-logo.png`, 1083×366, no cuadrado) usado directo como
  ícono — `expo doctor` lo rechazaba. Se recortó solo la marca (el
  ícono, sin el texto "KusawaPay") y se compuso en canvases cuadrados de
  1024×1024 (`icon.png` con fondo blanco opaco, `adaptive-icon.png` con
  fondo transparente).
- `app.json`: se quitó `ios.infoPlist.NSCameraUsageDescription` (no se
  usa, el pago es informativo); se agregó
  `autolinking.android.exclude: ["react-native-webview"]` — el paquete
  quedaba instalado (satisface el peer dependency de Expo) pero se
  excluye de la compilación nativa Android, evitando un bug de
  compilación Kotlin (`RNCWebViewManagerImpl.kt`, mismatch de
  null-safety) que aparece con el compilador Kotlin más nuevo que trae
  Expo SDK 54.
- `package.json`: `expo-secure-store` 14.0.1→15.0.8, `react-native-webview`
  13.12.5→13.15.0, `expo` 54.0.35→54.0.36 (versiones que `expo doctor`
  reportaba como esperadas para este SDK).
- `eas.json` (nuevo): perfiles `development`/`preview` (APK,
  distribución interna)/`production` (app-bundle, autoIncrement).
- Nombre de paquete `com.kusawa.app` registrado ante el nuevo sistema de
  verificación de desarrolladores de Android de Google (firma de un APK
  con `adi-registration.properties` conteniendo el snippet que asigna
  Play Console, vía un config plugin temporal
  `plugins/withAdiRegistration.js` que inyectaba el archivo en
  `android/app/src/main/assets/` durante el build — se puede borrar una
  vez confirmado el registro).
- Página `kusawa.com.pe/descarga/` (shortcode de WordPress
  `[descargar_app]`) para repartir el `.apk` por fuera de Play Store
  mientras se completa el proceso de publicación — con QR directo al
  archivo para instalación en un solo paso.

## Activación del pago real de PagoDirecto en el APK

`RealizarPagoScreen` se reconectó al motor real (`api/pagos.ts` +
`hooks/usePago.ts`), que hasta ahora existía pero no se usaba (ver
"Sprint 4 — Pago real con PagoDirecto" más abajo). Ahora la pantalla
genera el voucher/QR real al entrar, lo muestra en un `WebView` a
pantalla completa dedicada, hace polling del estado cada 5s, y mantiene
el pago manual por Yape siempre disponible como respaldo debajo
(colapsado, con un enlace "¿Prefieres pagar por Yape?") — mismo patrón
que ya tiene la web (`kusawa.com.pe/services/`).

Cambios de contrato aplicados a partir de la integración verificada en
producción (código fuente real de `kpVerificarPagoQR`, no solo
documentación):

- **Señal de pago confirmado corregida**: `estado_interno === "pagado"`
  es la única condición que usa el código real en producción.
  `processed_payment_id` existe en la respuesta pero el frontend en
  producción no lo usa como condición — se dejó de usar acá también
  para no divergir del comportamiento ya probado.
- **URL del WebView**: se construye a mano como
  `https://api.payins.pagodirecto.pe/payins/{payment_token}` (variante
  "HTML directo", pensada para WebView de apps móviles, sin las
  restricciones de framing de `iframe.payins...`). El backend todavía no
  devuelve un campo `html_url` propio — ofrecido, no confirmado.
- `Pago.paymentUrl` se renombró a `Pago.webViewUrl` (y se agregó
  `paymentToken`) para dejar explícito que es la URL de WebView, no la
  de iframe que devuelve el backend.

### Decisión de arquitectura — el APK NUNCA llama directo al backend con la API Key

Las notas de integración recibidas sugerían que el APK llamara directo a
`angel.jportales.com/api/pagodirecto_*.php` con el header `X-API-Key`
incrustado en la app. Se descartó esa ruta: esa key es la **misma** que
protege `historial_pagos.php`/`login_codigo.php`, y un APK se puede
decompilar (`jadx`) en minutos — filtrarla por el flujo de pago
comprometería también login e historial. El APK sigue llamando a los
mismos proxies AJAX de WordPress que ya usa la web
(`kp_pagodirecto_crear_pago`/`kp_pagodirecto_consultar_pago`), que
reenvían la respuesta del backend tal cual sin exponer la key —
consistente con el principio de seguridad original del proyecto ("la
app jamás conoce la API Key", ver `docs/SECURITY.md`).

### Pendiente — impacto en la publicación de Play Store

Este cambio de código **todavía no está en ningún build subido a Play
Console** (la Prueba cerrada v1.0.0 se generó antes de este cambio). Si
se decide incluirlo en un build futuro, hay que actualizar antes la
declaración "Funciones financieras" en Play Console: ya no aplica la
respuesta "no se procesa nada en la app, es informativo" que se dio en
la sección de Contenido de la app — el APK pasaría a generar/mostrar un
QR de pago real de un procesador externo (PagoDirecto) dentro de la
propia app.

## Fix — el pago no debería expirar por un límite inventado de la app

Probando en un teléfono real: el QR se mostraba bien, pero pasados 5
minutos desaparecía y la pantalla mostraba "no se detectó el pago",
aunque el cliente quisiera pagar el mismo voucher más tarde (ej. horas
después). Causa: `usePago` tenía un `POLL_TIMEOUT_MS` de 5 minutos
propio de la app — al vencer, forzaba un estado `"timeout"` sin
consultarle nada al backend, y `RealizarPagoScreen` ocultaba el WebView.
Ese límite no existe en la web (`kpVerificarPagoQR` hace polling
indefinido hasta que `estado_interno` deja de ser `creado`/`pendiente`)
y no tiene ninguna relación con cuánto dura realmente válido el voucher
en PagoDirecto.

Fix: se quitó `POLL_TIMEOUT_MS` y el estado `"timeout"` por completo.
`usePago` ahora sigue el polling sin límite de tiempo propio mientras la
pantalla esté abierta — se detiene solo cuando `estado_interno` pasa a
`pagado`/`expirado`/`cancelado`/`error` (lo decide PagoDirecto, no la
app) o cuando el usuario navega fuera de la pantalla (cleanup del
efecto). Mismo criterio que ya usa la web, probado en producción.

## Fix — "Bad Request" al abrir el QR (URL de WebView incorrecta)

Al probar el `.apk` real en un teléfono, el botón "Pagar" generaba el
voucher correctamente pero el WebView mostraba **"Bad Request"** en vez
del QR. Causa: `webViewUrl` se armaba a mano con la variante
`api.payins.pagodirecto.pe/payins/{token}` ("HTML directo" según la guía
de PagoDirecto) — una URL que nunca se vio funcionar con un ejemplo
real, solo se dedujo de la documentación. Esa URL le devuelve 400 al
teléfono.

Fix: `webViewUrl` ahora usa `payment_url`/`iframe_url` (variante
`iframe.payins.pagodirecto.pe`) — la **misma** URL que ya está probada
en producción en la web (ahí se carga dentro de un `<iframe>`). En el
APK se carga como navegación directa del WebView (no como iframe
embebido), lo cual no debería toparse con el bloqueo de
X-Frame-Options: ese header solo bloquea que una página sea *embebida*
en un `<iframe>` de otro origen, no que un WebView navegue directo a
ella como documento principal. **Pendiente de confirmar visualmente**
que la página se vea bien así (sin el contexto de iframe, por si algún
script de esa página asume que tiene un padre) — si se ve rara o con
elementos de más, la solución sería pedirle a PagoDirecto (Ana Bautista)
un ejemplo real de la URL "HTML directo" en vez de seguir adivinando.

## Fix — WebView otra vez incluido en la compilación nativa Android

Al activar el pago real (ver arriba) se detectó que `app.json` seguía
teniendo `autolinking.android.exclude: ["react-native-webview"]` —
agregado cuando el pago era solo informativo y la app no usaba ningún
`WebView`, para esquivar un bug de compilación Kotlin
(`RNCWebViewManagerImpl.kt`, Kotlin 2.x rechaza por null-safety código
que Kotlin 1.9 aceptaba). Con esa exclusión, `RealizarPagoScreen` habría
compilado sin errores pero el `<WebView>` no habría funcionado en
Android (módulo nativo no enlazado).

Fix aplicado:
- Se quitó la exclusión de `autolinking.android.exclude`.
- Se agregó `expo-build-properties` (`~0.14.8`) con
  `android.kotlinVersion: "1.9.24"` — fija el compilador Kotlin del
  proyecto a una versión anterior a donde se endureció la regla de
  null-safety que rompía `RNCWebViewManagerImpl.kt`, sin tocar el código
  de la librería.
- `react-native-webview` actualizado 13.15.0 → 13.16.1 (parches
  posteriores, por si acaso).
- **Corrección tras el primer intento real de build (03/09/2026):** fijar
  `kotlinVersion: "1.9.24"` fue un error — el build ni siquiera llegó a
  compilar el WebView, falló antes al configurar el proyecto: *"Can't
  find KSP version for Kotlin version '1.9.24'. Supported versions are:
  2.2.20, 2.2.10, 2.2.0, 2.1.21, 2.1.20, 2.1.10, 2.1.0, 2.0.21, 2.0.20,
  2.0.10, 2.0.0"*. KSP (usado por el propio Expo Modules) no soporta
  Kotlin por debajo de 2.0. Se quitó el override de `kotlinVersion` (y
  el plugin `expo-build-properties` del `app.json`, aunque queda
  instalado en `package.json` por si se necesita para otra cosa) —
  el proyecto vuelve a compilar con el Kotlin por defecto de Expo SDK
  54. La apuesta ahora es que el bug original de null-safety en
  `RNCWebViewManagerImpl.kt` ya esté arreglado en `react-native-webview`
  13.16.1 (no existía cuando se detectó el bug con 13.12.5). **Pendiente
  de confirmar con un build real.** Si vuelve a fallar por null-safety
  en ese archivo, el plan B es probar `kotlinVersion: "2.0.0"` (la
  versión soportada más baja) en vez de quitar el override del todo.

## Incidente — pérdida de la carpeta local del proyecto

La carpeta local del proyecto se borró del todo por fuera de git (sin
backup completo). Se recuperó desde el remoto de GitHub
(`sprint-1-arquitectura`, que tenía todo hasta el final del Sprint 3) y
se reconstruyó encima todo lo del Sprint 4 y la preparación de Play
Store descritas arriba, usando lo que quedaba documentado en esta
conversación. **Lección:** faltaba `git push` regular durante el Sprint 4
y la preparación de Play Store — todo ese trabajo vivía solo en la
carpeta local. A partir de ahora, commitear y pushear con cada cambio
significativo, no solo al final de un sprint.

## Notificaciones: recordatorios locales + push remoto (cliente)

- **Recordatorios locales de cuota** (`src/notifications/notificaciones.ts`,
  `src/hooks/useNotificaciones.ts`): al cargar el Home se programan en el
  teléfono avisos 3 días antes, 1 día antes y el día del vencimiento
  (09:00 hora local) para las próximas 3 cuotas no pagadas. No requieren
  servidor, Firebase ni conexión. Se reprograman en cada carga del
  dashboard (idempotente) y se cancelan al cerrar sesión o al terminar el
  crédito.
- **Permiso**: primero una explicación propia ("¿Quieres que te avisemos
  antes de que venza tu cuota y de nuestras promociones?") y recién si el
  cliente acepta se lanza el diálogo del sistema (Android 13+). Si lo
  deniega, no se insiste.
- **Push remoto (promociones)**: la app obtiene el Expo push token y lo
  registra vía proxy WordPress (`kp_push_token_registrar` /
  `kp_push_token_eliminar`) en `angel.jportales.com/api/push_token.php`
  (nuevo: `backend/push_token.php` + `backend/push_token.sql`, para Julio).
  Es best-effort: si falta Firebase o el backend, la app sigue igual.
- **Pendiente para que el push remoto funcione de verdad**: (1) proyecto
  Firebase + `google-services.json` + credenciales FCM subidas a EAS,
  (2) Julio sube la tabla y el endpoint, (3) crear los dos proxies en
  WordPress (ver docs/API.md), (4) un script/panel que envíe a la Expo
  Push API. Hasta entonces solo funcionan los recordatorios locales.
- **Seguridad**: el `token` de login hoy es aleatorio y el backend no lo
  valida, así que `push_token.php` identifica el contrato solo por
  `sale_id`. Riesgo bajo (solo permitiría recibir avisos de otro
  contrato), pero conviene validar sesión en el backend más adelante.
- Dependencias nuevas: `expo-notifications ~0.32.17`, `expo-constants
  ~18.0.14`. **Requiere un build nuevo** (cambia código nativo).
