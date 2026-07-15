# Seguridad

## Modelo de autenticación

- **No se autentica por DNI.** Cada crédito (venta) tiene un identificador
  único `codigo_acceso`, que pertenece al contrato, no al cliente.
- Un mismo DNI puede tener varios créditos activos, cada uno con su propio
  `codigo_acceso` (ej. `KUS8A2F91`, `KUS7D3K11`).
- El login se hace con ese código (`api/auth.ts` → `login(codigoAcceso)`).
- Tras un login exitoso, la app guarda un token de sesión y no vuelve a
  enviar el `codigo_acceso` en peticiones posteriores.

## Flujo

```
App → codigo_acceso → WordPress Proxy → login_codigo.php → angel.jportales.com
    → busca la venta → devuelve datos del contrato
    → WordPress emite/entrega token de sesión
    → App guarda el token (SecureStore) → siguientes peticiones usan el token
```

## Capa de proxy

- La API PHP (`angel.jportales.com`) **nunca se expone directamente** a la
  app.
- Toda comunicación pasa por WordPress (`admin-ajax.php`), que es el único
  punto que conoce la API Key del backend.
- La app **jamás** conoce esa API Key.

```
App → WordPress (Proxy) → angel.jportales.com → MySQL
```

## Almacenamiento local

- `expo-secure-store` (cifrado por el OS) para: `kusawa_token`,
  `kusawa_cliente`, `kusawa_contrato_activo`.
- Ningún componente accede a SecureStore directamente — solo
  `storage/secureStorage.ts`.
- `eliminarSesion()` borra las tres claves al hacer logout.

## Pendientes de backend (fuera del alcance frontend)

- `ALTER TABLE sales ADD COLUMN codigo_acceso`
- `login_codigo.php`
- Endpoint WordPress `kp_login_codigo`

Estos tres puntos son responsabilidad de Julio (backend). El frontend ya
está preparado para consumirlos en cuanto existan (`api/auth.ts`).
