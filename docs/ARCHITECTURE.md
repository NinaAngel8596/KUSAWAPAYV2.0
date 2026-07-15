# Arquitectura — KusawaPay V2.0

## Visión

KusawaPay deja de ser una app de consulta (historial + cronograma) para
convertirse en la plataforma financiera que el cliente usa para administrar
sus créditos: contratos, pagos, notificaciones, refinanciaciones,
desbloqueo de equipo, estado de cuenta y soporte.

Toda la aplicación gira alrededor del **contrato** (una venta/crédito),
no del cliente. Un mismo cliente (DNI) puede tener varios contratos, cada
uno con su propio `codigo_acceso`, su propio estado y su propio ciclo de
vida.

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
components/     UI reutilizable (PrimaryButton, InputCodigo, EstadoCredito,
                CuotaCard, LoadingOverlay, ErrorState, EmptyState, Header).
config/         Configuración centralizada (constants, api, storage).
context/        Contextos de React. Hoy: AuthContext.
features/       Reservado para agrupar por dominio si la app crece (Sprint 3+).
hooks/          Lógica de pantallas. Las pantallas solo consumen hooks.
models/         Reservado para entidades de dominio con lógica propia.
navigation/     AppNavigator.tsx (Stack.Navigator + RootStackParamList tipado).
screens/        Pantallas. No hacen fetch/axios directamente.
storage/        secureStorage.ts es el único módulo que conoce SecureStore.
theme/          Colores, spacing, tipografía.
types/          Interfaces compartidas (Cliente, Contrato, Dashboard...).
utils/          Funciones puras sin dependencias externas.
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

El login se hace con el `codigo_acceso` del contrato, nunca con el DNI.
Ver `api/auth.ts` (`login`, `logout`, `me`) y `context/AuthContext.tsx`.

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
`authService.js`, `clientesService.js`). Toda la app corre hoy sobre
`api/client.ts` + `storage/secureStorage.ts` + hooks. No queda deuda
técnica de arquitectura conocida — los próximos módulos (perfil,
notificaciones, refinanciaciones) se construyen directamente sobre este
patrón.
