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

## Sprint 2 (propuesto)

- Migrar `pagosService.js` → `api/pagos.ts`, retirar `api/wordpress.js` y
  `config/env.js`.
- Extraer componentes reutilizables (`PrimaryButton`, `InputCodigo`,
  `CuotaCard`, `EstadoCredito`, `LoadingOverlay`, `ErrorState`,
  `EmptyState`) a `src/components/`.
- Extraer `navigation/AppNavigator.tsx` desde `App.js`, con tipos de
  params por pantalla.
- Backend: `ALTER TABLE sales ADD codigo_acceso`, `login_codigo.php`,
  endpoint `kp_login_codigo` (Julio).

## Sprints futuros (visión de producto)

- Consultar contratos (múltiples créditos por cliente).
- Pagar cuotas.
- Notificaciones push.
- Solicitar refinanciaciones.
- Descargar contratos (PDF).
- Solicitar desbloqueo del equipo.
- Ver estado de cuenta detallado.
- Integración de más servicios financieros.
