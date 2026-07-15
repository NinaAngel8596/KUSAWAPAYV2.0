# Roadmap

## Sprint 1 — Arquitectura V2 (este sprint)

Objetivo: **no agregar funcionalidades nuevas**, solo construir la
infraestructura.

- [x] KUS-001 Configuración global (`config/constants.ts`, `config/api.ts`, `config/storage.ts`)
- [x] KUS-002 Cliente HTTP (`api/client.ts`)
- [x] KUS-003 SecureStorage (`storage/secureStorage.ts`)
- [x] KUS-004 AuthContext (token, cliente, contratoActivo, loading)
- [x] KUS-005 API Auth (`api/auth.ts`)
- [x] KUS-006 API Contratos (`api/contratos.ts` + hooks)
- [x] KUS-007 Migrar Login y pantallas (Home, DetallesCuenta) a hooks
- [x] KUS-008 Documentación (este set de archivos) + tsconfig + skeleton de carpetas

## Sprint 2 — Cierre de deuda técnica + UI reutilizable

- [x] KUS-101 Migrar `pagosService.js` → `api/pagos.ts` + `hooks/usePago.ts`;
  retirar `api/wordpress.js`, `config/env.js`, `hooks/usePagoStatus.js`.
- [x] KUS-102 Extraer componentes reutilizables (`PrimaryButton`,
  `InputCodigo`, `EstadoCredito`, `CuotaCard`, `LoadingOverlay`,
  `ErrorState`, `EmptyState`, `Header`) a `src/components/` y usarlos en
  todas las pantallas.
- [x] KUS-103 Extraer `navigation/AppNavigator.tsx` desde `App.js`, con
  `RootStackParamList` tipado.

Pendiente (no depende del frontend):
- Backend: `ALTER TABLE sales ADD codigo_acceso`, `login_codigo.php`,
  endpoint `kp_login_codigo` (Julio). Mientras tanto, el modo demo
  (`demo/demoData.js`) desbloquea el desarrollo frontend — ver CHANGELOG.

## Sprint 3 (propuesto)

- `PagoCard` (si se agrega una vista de historial/lista de pagos con más
  detalle que `CuotaCard`).
- Selector de contrato activo cuando un cliente tiene varios créditos
  (base de datos demo `DEMOMULTI` ya preparada para esto).
- Tipar las pantallas (`.js` → `.tsx`) apoyándose en `RootStackParamList`.

## Sprints futuros (visión de producto)

- Consultar contratos (múltiples créditos por cliente).
- Pagar cuotas.
- Notificaciones push.
- Solicitar refinanciaciones.
- Descargar contratos (PDF).
- Solicitar desbloqueo del equipo.
- Ver estado de cuenta detallado.
- Integración de más servicios financieros.
