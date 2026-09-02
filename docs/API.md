# API — Módulos frontend

Todas las funciones devuelven `ApiResult<T> = { ok, data?, message? }`,
salvo que se indique lo contrario. Ninguna pantalla llama a estas acciones
directamente: siempre a través de los hooks en `src/hooks/`.

## `api/client.ts`

- `apiClient` — instancia de Axios (`baseURL`, `timeout`, interceptors).
- `wpAction<T>(action, params?, method?)` — llama a una acción del proxy
  WordPress (`admin-ajax.php?action=...`). `method` es `"GET"` o `"POST"`
  (por defecto `"POST"`).

## `api/auth.ts`

| Función | Descripción |
|---|---|
| `login(codigoAcceso)` | Inicia sesión con el `codigo_acceso` del contrato. Detecta modo demo. Persiste token/cliente/contratoActivo en SecureStore. |
| `logout()` | Borra la sesión persistida. |
| `me()` | Restaura la sesión guardada (usado al abrir la app, en `AuthContext`). |

Acción WordPress: `kp_login_codigo` (`{ codigo }`) — **ya en producción**,
verificada de punta a punta (`login_codigo.php` en `angel.jportales.com` +
la acción en `functions.php` de WordPress). Busca por `sales.idoperacion`
ignorando guiones (`normalizarCodigo` en `utils/acceso.js` se los quita
antes de enviar; el backend hace lo mismo con `REPLACE(..., '-', '')` para
que de igual si el cliente los escribe o no). Marca
`sales.codigo_verificado_at` la primera vez que el código se usa con éxito.

## `api/contratos.ts`

| Función | Descripción |
|---|---|
| `obtenerContrato(cliente)` | Dashboard completo: próximo pago, progreso, resumen, equipo, cronograma. |
| `obtenerCronograma(cliente)` | Arreglo completo de cuotas (pagadas, pendientes y vencidas). |
| `obtenerHistorial(cliente)` | **Solo** pagos ya confirmados (recibos: fecha, monto, método). No incluye pendientes ni vencidas — para eso está `obtenerCronograma`. |

Acción WordPress: `kp_historial` (`{ dni }`, GET) — ya existe, reenvía a
`historial_pagos.php` (sin modificar).

Notas del mapeo, escritas contra la forma real de `historial_pagos.php`
(no un supuesto):
- La venta del cliente se busca por `sale_id === credito_id`, no por
  posición en el arreglo `ventas` (el orden lo decide el backend).
- `venta.resumen.proxima_cuota` ya viene calculado por el backend — no se
  recalcula recorriendo el cronograma.
- `vencida` es un booleano propio de cada cuota; `estado_app` solo vale
  `"pendiente"` o `"pagado"` (nunca `"overdue"`).
- Los montos llegan como número (`150.5`), no como string — se formatean
  con `.toFixed(2)` en `api/contratos.ts`.
- `historial_pagos[].estado_label` real es `"Pagado"` (no `"Confirmado"`);
  `CuotaCard` acepta ambos por compatibilidad con el modo demo.
- `venta.resumen.opciones_pago.liquidacion` (cuando `disponible: true`) es
  el monto para cancelar el crédito de una sola vez — distinto de
  `proxima_cuota`. Se mapea a `Dashboard.liquidacion` y se muestra
  únicamente en `DetallesCuentaScreen` (historial de pagos), no en el Home
  — decisión explícita para no duplicarla. El backend también manda un desglose interno
  (`capital_pendiente`, `interes_pendiente`, `alpha`, `cargo_administrativo`
  — este último ya marcado `cargo_administrativo_deprecated: true`) que el
  frontend no usa; solo se toman `monto_label`, `vencimiento`, `recibo_no` y
  `cuotas_faltantes`.

## `api/pagos.ts` — PagoDirecto (pago real, implementado pero no wireado a la UI)

**Implementado y probado en producción end-to-end**, pero deliberadamente
desconectado de la UI en la v1 de Play Store — `RealizarPagoScreen` usa
en su lugar datos estáticos de `config/constants.ts` → `PAGO_INFO`. Ver
`docs/ROADMAP.md`, "Sprint 4".

| Función | Descripción |
|---|---|
| `crearPagoQR(saleId, { demo, companyId, tipoPago })` | Crea el voucher/QR de pago. `tipoPago` es `"cuota"` (backend calcula sola cuál y el monto) o `"liquidacion"` (pago total pendiente). El monto **nunca** lo decide el frontend. |
| `consultarEstadoPago(paymentId, demo?)` | Consulta el estado de un pago ya creado (polling, ~5s). Solo lee la BD local — no vuelve a llamar a PagoDirecto. |

Acciones WordPress: `kp_pagodirecto_crear_pago` (POST) y
`kp_pagodirecto_consultar_pago` (GET) — proxies a
`pagodirecto_crear_pago.php` / `pagodirecto_consultar_pago.php` en
`angel.jportales.com`.

**Autenticación (importante, causó un bug real en producción):** ambos
endpoints están protegidos por `pd_auth_external_api()`, que valida el
header `X-API-Key` contra `historial_api_keys.php` — el **mismo**
registro de clientes autorizados que ya usan `kp_historial` y
`kp_login_codigo`. WordPress debe enviar `KUSAWA_API_KEY`
(`kusawa_live_...`) para estas acciones también, **no** una key nueva de
PagoDirecto. El valor `pd_cfg('api_key')` (un UUID) es la credencial
propia de PagoDirecto con su banco — la usa `pd_call_payins_create()`
internamente, WordPress nunca la envía.

**Contrato de `crearPagoQR` → `pagodirecto_crear_pago.php`:**
```json
{
  "ok": true,
  "sale_id": 1964,
  "idoperacion": "KUS-NOWR-1964",
  "tipo_pago": "cuota",
  "cuota_no": 3,
  "monto": 1.57,
  "moneda": "PEN",
  "payment_reference_code": "...",
  "payment_id": 12345,
  "payment_token": "guid-...",
  "payment_url": "https://iframe.payins.pagodirecto.pe/payins/{token}",
  "iframe_url": "... (mismo valor que payment_url)",
  "estado": "pendiente_pago"
}
```

**Cómo mostrar el QR en el APK (hallazgo importante):** PagoDirecto
ofrece dos URLs con el mismo `{token}`: `iframe.payins.pagodirecto.pe/...`
(pensada para `<iframe>` embebido en web — sujeta a
X-Frame-Options/CSP, por eso se recortaba/bloqueaba dentro de un WebView
que la cargaba embebida) y `api.payins.pagodirecto.pe/...` ("HTML
directo", pensada explícitamente para apps móviles con WebView a
pantalla completa). **Para el APK hay que usar la segunda** cargada como
navegación completa del WebView (no como iframe dentro de otro layout
HTML) — un WebView que navega directo a una URL no está sujeto a esas
restricciones de framing. Pendiente: el backend hoy solo devuelve
`payment_url`/`iframe_url` (variante `iframe.payins...`); falta agregar
`html_url` con la variante `api.payins...` (mismo token, cambia el
subdominio).

`consultarEstadoPago` — la señal confiable de pago confirmado es
`processed_payment_id !== null` en la respuesta de
`pagodirecto_consultar_pago.php`, no `estado_pd` (ese es el estado crudo
que reporta PagoDirecto, `estado_interno` es el que ya procesó el
webhook).

Todos los pagos van por canal QR (`pd_pick_channel()` siempre devuelve
`qr`, se quitó CIP/Yape directo). El monto acreditado es el que
PagoDirecto confirma en el webhook (permite pagos parciales legítimos);
PagoDirecto/el banco ya extorna automáticamente cualquier pago con monto
distinto al del voucher.

## Hooks

| Hook | Envuelve |
|---|---|
| `useContrato(cliente)` | `obtenerContrato` — expone `{ dashboard, loading, refreshing, error, refresh }`. |
| `useHistorial(cliente)` | `obtenerHistorial` — expone `{ historial, loading, error }`. |
| `useCronograma(cliente)` | `obtenerCronograma` — expone `{ cronograma, loading, error }`. |
| `usePago({ demo, saleId, companyId, tipoPago })` | Crea el pago y hace polling del estado — expone `{ creando, voucherUrl, pagoId, monto, estado, error }`. No usado actualmente por ninguna pantalla (ver Sprint 4 en ROADMAP). |

## Componentes (`src/components/`)

| Componente | Uso |
|---|---|
| `PrimaryButton` | Botón único de la app: `variant="primary" \| "outline" \| "ghost"`, soporta `loading`/`disabled`. |
| `InputCodigo` | Input estilizado del código de acceso (login). |
| `EstadoCredito` | Tarjeta de "próximo pago" (chip + monto + fecha + botón pagar). |
| `CuotaCard` | Fila de una cuota en el historial. |
| `LoadingOverlay` | Estado de carga centrado a pantalla completa. |
| `ErrorState` | Estado de error con acción opcional. |
| `EmptyState` | Estado vacío (ej. sin historial). |
| `Header` | Barra superior con el logo (variante clara) sobre fondo azul. |
| `ErrorBoundary` | Envuelve `<AppNavigator/>` en `App.js`. Captura errores de render, los loggea (`utils/logger.ts`) y muestra `ErrorState` con botón "Reintentar". |

Todos, en `.tsx` — ver `docs/CHANGELOG.md`, "Sprint 3".

## Observabilidad

- `utils/logger.ts` — único punto de logging (`debug`/`info`/`warn`/
  `error`). Nada más en la app debe llamar a `console.*` directamente.
- `api/client.ts` loggea acción + status + duración de cada request
  (`debug` si ok, `error` si falla).
- Ver `docs/ARCHITECTURE.md`, sección "Observabilidad", para el detalle.

## Pendiente

- `api/perfil.ts`, `api/notificaciones.ts` — no existen todavía.
- `PagoCard` — se agrega cuando exista una vista de historial de pagos más
  detallada que `CuotaCard` (ver ROADMAP).
