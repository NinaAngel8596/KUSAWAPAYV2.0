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

Acción WordPress: `kp_login_codigo` (`{ codigo }`) — **pendiente de
implementación en backend**, a cargo de Julio (ver custom instructions del
proyecto: ALTER TABLE `sales` + `login_codigo.php` + endpoint
`kp_login_codigo`).

## `api/contratos.ts`

| Función | Descripción |
|---|---|
| `obtenerContrato(cliente)` | Dashboard completo: próximo pago, progreso, resumen, equipo, cronograma. |
| `obtenerCronograma(cliente)` | Solo el arreglo de cuotas. |
| `obtenerHistorial(cliente)` | Historial de pagos ya confirmados. |

Acción WordPress: `kp_historial` (`{ dni }`, GET) — ya existe (equivalente
a `historial_pagos.php`, sin modificar).

## Hooks

| Hook | Envuelve |
|---|---|
| `useContrato(cliente)` | `obtenerContrato` — expone `{ dashboard, loading, refreshing, error, refresh }`. |
| `useHistorial(cliente)` | `obtenerHistorial` — expone `{ historial, loading, error }`. |
| `useCronograma(cliente)` | `obtenerCronograma` — expone `{ cronograma, loading, error }`. |

## Pendiente (fuera de Sprint 1)

- `api/pagos.ts` — reemplazará a `services/pagosService.js` (`crearPagoQR`,
  `consultarEstadoPago`), que hoy sigue usando `api/wordpress.js` +
  `config/env.js`.
- `api/perfil.ts`, `api/notificaciones.ts` — no existen todavía.
