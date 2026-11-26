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

## `api/pagos.ts` — PagoDirecto (pago real, activo en la UI)

**Implementado, probado en producción end-to-end, y wireado a
`RealizarPagoScreen`** desde la activación descrita en
`docs/CHANGELOG.md` ("Activación del pago real de PagoDirecto en el
APK"). El pago manual por Yape (`config/constants.ts` → `PAGO_INFO`)
sigue disponible como respaldo, colapsado debajo del WebView. Ver
`docs/ROADMAP.md`, "Sprint 4".

| Función | Descripción |
|---|---|
| `crearPagoQR(saleId, { demo, companyId, tipoPago })` | Crea el voucher/QR de pago. `tipoPago` es `"cuota"` (backend calcula sola cuál y el monto) o `"liquidacion"` (pago total pendiente). El monto **nunca** lo decide el frontend. |
| `consultarEstadoPago(paymentId, demo?)` | Consulta el estado de un pago ya creado (polling, ~5s). Solo lee la BD local — no vuelve a llamar a PagoDirecto. |

**Ruta obligatoria — nunca directo al backend:** el APK llama a los
proxies AJAX de WordPress `kp_pagodirecto_crear_pago` (POST) y
`kp_pagodirecto_consultar_pago` (GET) — los **mismos** que usa la web
pública (`kusawa.com.pe/services/`) — que reenvían la petición a
`pagodirecto_crear_pago.php` / `pagodirecto_consultar_pago.php` en
`angel.jportales.com` sin exponer la key. **El APK nunca debe llamar
directo a `angel.jportales.com`**, aunque el backend lo permita con
`X-API-Key`: esa key es la misma que usan `kp_historial`/
`kp_login_codigo`, y un APK se puede decompilar — incrustarla ahí
filtraría también login e historial. Ver la decisión completa en
`docs/CHANGELOG.md`.

**Autenticación (solo relevante del lado de WordPress):** el proxy debe
enviar el header `X-API-Key` con `KUSAWA_API_KEY` (`kusawa_live_...`),
la misma key que usan los demás proxies — **no** una key nueva de
PagoDirecto. El valor `pd_cfg('api_key')` (un UUID) es la credencial
propia de PagoDirecto con su banco, usada solo internamente por
`pd_call_payins_create()` — WordPress nunca la envía ni la conoce el
APK.

**Contrato de `crearPagoQR` (VERIFICADO 03/09/2026 con una llamada real
en producción — la respuesta del proxy WP es la misma, tal cual):**
```json
{
  "ok": true,
  "message": "Voucher PagoDirecto creado correctamente.",
  "sale_id": 1964,
  "idoperacion": "KUS-NOWR-1964",
  "company_id": 1,
  "tipo_pago": "cuota",
  "cuota_no": 4,
  "monto": 1.57,
  "moneda": "PEN",
  "payment_reference_code": "ANGEL-1-1964-CUOTA-4-...",
  "payment_id": 23490393,
  "payment_token": "237f03ed-4fa7-f111-93b2-cafa2fd34e5f",
  "payment_url": "https://iframe.payins.pagodirecto.pe/payins/{token}",
  "iframe_url": "https://iframe.payins.pagodirecto.pe/payins/{token}",
  "estado": "pendiente_pago",
  "detalle_monto": { "ok": true, "amount": 1.57, "installment_no": 4, "due_date": "2026-09-09" }
}
```
`html_url` (variante `api.payins.pagodirecto.pe/...`) **confirmado
ausente** — sigue pendiente que el backend lo agregue.

**Cómo se muestra el QR en el APK (corregido tras probar en un teléfono
real):** la guía de PagoDirecto describe dos URLs con el mismo
`{token}`: `iframe.payins.pagodirecto.pe/...` (pensada para `<iframe>`
embebido en web) y `api.payins.pagodirecto.pe/...` ("HTML directo",
pensada según la guía para apps móviles con WebView). Se intentó
construir esta segunda a mano con `payment_token`, pero **le devuelve
"Bad Request" al APK** — nunca se vio un ejemplo real de esa URL
funcionando, solo se dedujo de la documentación. `api/pagos.ts` ahora
usa `payment_url`/`iframe_url` (la variante `iframe.payins...`, la
misma que ya está probada en producción en la web) cargada como
navegación completa del `WebView` en `RealizarPagoScreen` — no embebida
como iframe. Un WebView que navega directo a una URL no debería
toparse con X-Frame-Options (ese header solo bloquea ser embebido en un
`<iframe>` de otro origen), pero queda pendiente confirmar que la
página se vea bien completa fuera de su contexto de iframe habitual. Si
no, la siguiente opción es pedirle a PagoDirecto un ejemplo real de la
URL "HTML directo" en vez de seguir adivinando el formato.

**Contrato de `consultarEstadoPago` (VERIFICADO 03/09/2026):**
```json
{
  "ok": true,
  "found": true,
  "pago": {
    "id": 81, "company_id": 1, "sale_id": 1964, "idoperacion": "KUS-NOWR-1964",
    "payment_id": 23490393, "payment_reference_code": "...",
    "payment_url": "https://iframe.payins.pagodirecto.pe/payins/{token}",
    "monto": 1.57, "deposit_channel": "qr", "tipo_pago": "cuota",
    "estado_pd": 1, "estado_interno": "creado",
    "processed_payment_id": null, "processed_at": null, "last_error": null
  }
}
```

**Señal de pago confirmado (corregida — verificada leyendo el código
real de `kpVerificarPagoQR` en producción, no solo documentación):** el
frontend en producción solo revisa `pago.estado_interno === "pagado"`.
**No** usa `processed_payment_id !== null` como condición aunque el
campo exista en la respuesta — `api/pagos.ts` sigue el mismo criterio
para no divergir del comportamiento ya probado en la web. Estados
`"expirado"`/`"cancelado"`/`"error"` terminan el flujo sin éxito;
`"creado"`/`"pendiente"` significan seguir el polling.

Todos los pagos van por canal QR (`pd_pick_channel()` siempre devuelve
`qr`, se quitó CIP/Yape directo). El monto acreditado es el que
PagoDirecto confirma en el webhook (permite pagos parciales legítimos);
PagoDirecto/el banco ya extorna automáticamente cualquier pago con monto
distinto al del voucher.

## `api/notificaciones.ts` — push token

`registrarPushToken(cliente, pushToken, plataforma)` y
`eliminarPushToken(cliente, pushToken)` llaman a los proxies WordPress
`kp_push_token_registrar` / `kp_push_token_eliminar` con
`sale_id`, `push_token`, `plataforma`. Nunca lanzan: devuelven `ok:false`.

Proxy WordPress a crear (functions.php, mismo patrón que
`kp_pagodirecto_crear_pago`; la API Key vive solo ahí):

```php
foreach (['registrar','eliminar'] as $accion) {
  $cb = function() use ($accion) {
    $r = wp_remote_post('https://angel.jportales.com/api/push_token.php', [
      'timeout' => 15,
      'headers' => ['X-API-Key' => KUSAWA_API_KEY],
      'body'    => [
        'accion'     => $accion,
        'sale_id'    => (int)($_POST['sale_id'] ?? 0),
        'push_token' => sanitize_text_field($_POST['push_token'] ?? ''),
        'plataforma' => sanitize_text_field($_POST['plataforma'] ?? 'android'),
      ],
    ]);
    wp_send_json(is_wp_error($r) ? ['ok'=>false] : json_decode(wp_remote_retrieve_body($r), true));
  };
  add_action("wp_ajax_kp_push_token_$accion", $cb);
  add_action("wp_ajax_nopriv_kp_push_token_$accion", $cb);
}
```

Envío de push desde el servidor: `POST https://exp.host/--/api/v2/push/send`
con `{ "to": "<push_token>", "title": "...", "body": "...", "channelId": "promociones" }`.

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
