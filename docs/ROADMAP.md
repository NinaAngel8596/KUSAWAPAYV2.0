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

Backend — ✅ hecho (ver `docs/SECURITY.md` y `docs/CHANGELOG.md`):
- `sales.idoperacion` reutilizado como código de login (no se agregó
  `codigo_acceso`), `sales.codigo_verificado_at`, `backend/login_codigo.php`
  y la acción `kp_login_codigo` en WordPress — probado de punta a punta en
  producción. El modo demo (`demo/demoData.js`) sigue disponible como
  fallback, ya no es el único camino.

## Sprint 3 (en curso)

- [x] Liquidación (`opciones_pago.liquidacion`) mostrada en el historial
  de pagos (`DetallesCuentaScreen`).
- [x] Tipar pantallas y componentes (`.js` → `.tsx`) apoyándose en
  `RootStackParamList`. `tsc --noEmit` corre limpio sobre todo `src/`.
- [x] Observabilidad — base interna: `utils/logger.ts` (único punto de
  logging), `components/ErrorBoundary.tsx` (envuelve `AppNavigator`,
  evita pantalla blanca en errores de render) y logging de fallos/duración
  de red en `api/client.ts`. Sin dependencias externas — ver
  `docs/ARCHITECTURE.md`, sección "Observabilidad".
- `PagoCard` (si se agrega una vista de historial/lista de pagos con más
  detalle que `CuotaCard`).

**Descartado:** selector de contrato activo dentro de una misma sesión.
La autenticación es por contrato (un `idoperacion` = un crédito), no por
cliente — si alguien tiene varios créditos, entra con el código de cada
uno por separado. Un selector adentro de la app iría en contra de esa
decisión de arquitectura (ver `docs/SECURITY.md`, "Modelo de
autenticación"), así que no se construye.

## Sprints futuros (visión de producto)

- Pagar cuotas.
- Notificaciones push.
- Solicitar refinanciaciones.
- Descargar contratos (PDF).
- Solicitar desbloqueo del equipo.
- Ver estado de cuenta detallado.
- Integración de más servicios financieros.
