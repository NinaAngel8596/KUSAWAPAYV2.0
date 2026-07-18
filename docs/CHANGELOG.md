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
