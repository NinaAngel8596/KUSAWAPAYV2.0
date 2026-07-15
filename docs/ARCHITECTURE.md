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
components/     UI reutilizable (Sprint 2+).
config/         Configuración centralizada (constants, api, storage).
context/        Contextos de React. Hoy: AuthContext.
features/       Reservado para agrupar por dominio si la app crece (Sprint 3+).
hooks/          Lógica de pantallas. Las pantallas solo consumen hooks.
models/         Reservado para entidades de dominio con lógica propia.
navigation/     Reservado para extraer el Stack.Navigator de App.js.
screens/        Pantallas. No hacen fetch/axios directamente.
services/       Legacy (solo pagosService.js, pendiente de migrar — ver ROADMAP).
storage/        secureStorage.ts es el único módulo que conoce SecureStore.
theme/          Colores, spacing, tipografía.
types/          Interfaces compartidas (Cliente, Contrato, Dashboard...).
utils/          Funciones puras sin dependencias externas.
```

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

`src/demo/demoData.js` permite probar la app sin backend (código `DEMO123`
o `DEMO`). `api/auth.ts` y `api/contratos.ts` detectan el modo demo antes de
llamar a la red. Se desactiva con `DEMO_ENABLED = false`.

## Deuda técnica conocida (transicional)

Sprint 1 migró **Auth** y **Contratos** a la arquitectura V2. El módulo de
**Pagos** (`pagosService.js`, `api/wordpress.js`, `config/env.js`) todavía
usa el patrón anterior (fetch + `env.js`) y convive con `config/api.ts` de
forma temporal. Se resuelve migrando `api/pagos.ts` en un sprint futuro
(ver ROADMAP.md) — momento en el que `wordpress.js` y `env.js` deben
desaparecer.
