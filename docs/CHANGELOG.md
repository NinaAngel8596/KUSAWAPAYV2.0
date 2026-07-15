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

### Sin cambios (fuera de alcance de este sprint)
- `src/services/pagosService.js`, `src/api/wordpress.js`,
  `src/config/env.js`, `src/hooks/usePagoStatus.js`,
  `src/screens/RealizarPagoScreen.js`: el módulo de pagos se migrará en un
  sprint futuro (`api/pagos.ts`).
