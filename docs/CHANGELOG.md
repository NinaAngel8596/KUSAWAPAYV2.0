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

### Sin cambios (fuera de alcance de este sprint)
- `src/services/pagosService.js`, `src/api/wordpress.js`,
  `src/config/env.js`, `src/hooks/usePagoStatus.js`,
  `src/screens/RealizarPagoScreen.js`: el módulo de pagos se migrará en un
  sprint futuro (`api/pagos.ts`).
