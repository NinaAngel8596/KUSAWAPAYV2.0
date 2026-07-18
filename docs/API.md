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

## `api/pagos.ts`

| Función | Descripción |
|---|---|
| `crearPagoQR(cuotaId, { demo, creditoId, monto })` | Genera el QR de pago de una cuota. Detecta modo demo. |
| `consultarEstadoPago(pagoId, demo?)` | Consulta el estado actual de un pago (`pendiente`, `confirmado`, `expirado`, `cancelado`). |

Acciones WordPress: `kp_crear_pago_qr` (POST) y `kp_estado_pago` (GET) — ya
existían en `api/wordpress.js` (retirado en Sprint 2), sin cambios de
contrato con el backend.

## Hooks

| Hook | Envuelve |
|---|---|
| `useContrato(cliente)` | `obtenerContrato` — expone `{ dashboard, loading, refreshing, error, refresh }`. |
| `useHistorial(cliente)` | `obtenerHistorial` — expone `{ historial, loading, error }`. |
| `useCronograma(cliente)` | `obtenerCronograma` — expone `{ cronograma, loading, error }`. |
| `usePago(cuotaId, { demo, creditoId, monto })` | Crea el QR y hace polling del estado — expone `{ creando, voucherUrl, pagoId, estado, error }`. Reemplaza a `usePagoStatus.js`. |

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
