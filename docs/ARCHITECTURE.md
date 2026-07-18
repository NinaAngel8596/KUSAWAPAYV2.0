# Arquitectura — KusawaPay V2.0

## Visión

KusawaPay deja de ser una app de consulta (historial + cronograma) para
convertirse en la plataforma financiera que el cliente usa para administrar
sus créditos: contratos, pagos, notificaciones, refinanciaciones,
desbloqueo de equipo, estado de cuenta y soporte.

Toda la aplicación gira alrededor del **contrato** (una venta/crédito),
no del cliente. Un mismo cliente (DNI) puede tener varios contratos, cada
uno con su propio código de acceso (`sales.idoperacion`), su propio estado
y su propio ciclo de vida — y su propia sesión: no hay selector de
contrato dentro de la app, cada contrato se accede con su propio código
(ver ROADMAP.md, "Descartado").

## Stack

- Frontend: React Native + Expo (SDK 54)
- Backend: PHP + PDO + MySQL, expuesto en `angel.jportales.com`
- Proxy: WordPress (`admin-ajax.php`), única capa que conoce la API Key
  del backend PHP. La app nunca conoce esa API Key.

```
App (React Native)
   │
   ▼
WordPress (Proxy, admin-ajax.php)
   │
   ▼
angel.jportales.com (PHP + PDO)
   │
   ▼
MySQL
```

## Estructura de carpetas (`src/`)

```
api/            Un módulo por dominio (auth, contratos, ...). Es la única
                capa que llama a client.ts.
components/     UI reutilizable, en .tsx (PrimaryButton, InputCodigo,
                EstadoCredito, CuotaCard, LoadingOverlay, ErrorState,
                EmptyState, Header, ErrorBoundary).
config/         Configuración centralizada (constants, api, storage).
context/        Contextos de React. Hoy: AuthContext.
features/       Reservado para agrupar por dominio si la app crece (Sprint 3+).
hooks/          Lógica de pantallas. Las pantallas solo consumen hooks.
models/         Reservado para entidades de dominio con lógica propia.
navigation/     AppNavigator.tsx (Stack.Navigator + RootStackParamList tipado).
screens/        Pantallas, en .tsx, tipadas contra RootStackParamList. No
                hacen fetch/axios directamente.
storage/        secureStorage.ts es el único módulo que conoce SecureStore.
theme/          Colores, spacing, tipografía.
types/          Interfaces compartidas (Cliente, Contrato, Dashboard...).
utils/          Funciones puras sin dependencias externas (incluye logger.ts).
```

`src/services/` ya no existe: `authService.js` y `clientesService.js` se
retiraron en el Sprint 1, y `pagosService.js` en el Sprint 2 (reemplazado
por `api/pagos.ts`).

## Regla de capas

```
Pantalla → Hook → api/*.ts → api/client.ts → WordPress → PHP → MySQL
                     │
                     └─→ storage/secureStorage.ts (sesión)
```

- Las pantallas **nunca** llaman `fetch`/`axios` ni `SecureStore` directamente.
- `api/client.ts` es el único archivo que conoce Axios, la BaseURL, el
  timeout y los interceptors (Bearer token, normalización de errores).
- `storage/secureStorage.ts` es el único archivo que conoce `expo-secure-store`.

## Autenticación (resumen — ver SECURITY.md para el detalle)

El login se hace con el código de acceso del contrato (`sales.idoperacion`),
nunca con el DNI. Ver `api/auth.ts` (`login`, `logout`, `me`) y
`context/AuthContext.tsx`. Ya está en producción, verificado de punta a
punta (`backend/login_codigo.php` + acción `kp_login_codigo` en WordPress).

## Observabilidad

- `utils/logger.ts`: único punto de logging de la app (`debug`/`info`/
  `warn`/`error`). Nada más debe llamar a `console.*` directamente — así,
  conectar un servicio externo (Sentry u otro) el día de mañana es tocar
  un solo archivo.
- `components/ErrorBoundary.tsx`: envuelve `<AppNavigator/>` en `App.js`.
  Captura errores de render (que si no, tiran la app a pantalla blanca),
  los loggea y muestra un estado de error con botón de reintentar.
- `api/client.ts`: sus interceptors loggean cada request (acción de
  WordPress, status, duración) — `debug` si sale bien, `error` si falla.
  Es el único punto por donde pasa toda la red de la app, así que es el
  lugar natural para esto.

Esto es la base interna, sin dependencias ni cuentas externas. No incluye
crash reporting real (Sentry o similar) — se decidió no sumarlo todavía;
si se agrega después, el único cambio es dentro de `logger.ts`.

## Modo demo

`src/demo/demoData.js` permite probar la app sin backend, con varios
escenarios seleccionables por código (`DEMO123`/`DEMO`, `DEMOVENCIDO`,
`DEMOFIN`, `DEMOMULTI`). `api/auth.ts`, `api/contratos.ts` y `api/pagos.ts`
detectan el modo demo antes de llamar a la red. Se desactiva con
`DEMO_ENABLED = false` — sin tocar pantallas, hooks ni la capa de red.

## Estado de la migración

Sprint 1 migró **Auth** y **Contratos**; Sprint 2 migró **Pagos**
(`api/pagos.ts` + `usePago`) y retiró todo el código legacy
(`wordpress.js`, `env.js`, `pagosService.js`, `usePagoStatus.js`,
`authService.js`, `clientesService.js`). Sprint 3 agregó observabilidad
(ver arriba) y migró **todas** las pantallas y componentes de `.js` a
`.tsx` — `tsc --noEmit` corre limpio sobre todo `src/`. Quedan en `.js`
solo `demo/demoData.js`, `utils/acceso.js`, `utils/fecha.js` y
`theme/index.js` (lógica/datos puros, sin JSX ni props que tipar).

Toda la app corre hoy sobre `api/client.ts` + `storage/secureStorage.ts` +
hooks. No queda deuda técnica de arquitectura conocida — los próximos
módulos (perfil, notificaciones, refinanciaciones) se construyen
directamente sobre este patrón.
