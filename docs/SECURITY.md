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

Es el único punto que falta para dejar de depender del modo demo. Se
puede encargar a Julio o implementarlo directamente si ya tienes acceso
al sistema — el contrato exacto que espera el frontend (`api/auth.ts`) es
este:

### 1. Columna `codigo_acceso`

```sql
ALTER TABLE sales ADD COLUMN codigo_acceso VARCHAR(20) NOT NULL UNIQUE;
```

Único por **venta** (crédito), no por cliente. Un mismo DNI puede tener
varias filas en `sales`, cada una con su propio `codigo_acceso`.

### 2. `login_codigo.php` (en `angel.jportales.com`)

Recibe `codigo` por POST, busca la venta por `codigo_acceso` y responde:

Éxito:
```json
{
  "ok": true,
  "data": {
    "id": "123",
    "credito_id": "1501",
    "venta_idx": 0,
    "nombre": "Juan Pérez",
    "dni": "71234567"
  },
  "token": "cadena-opaca-de-sesion"
}
```

Error:
```json
{ "ok": false, "message": "Código inválido o crédito no encontrado" }
```

Notas sobre los campos:
- `credito_id`: el id de la venta (`idoperacion`). Se usa después para
  crear pagos (`kp_crear_pago_qr`).
- `venta_idx`: la posición de esta venta dentro del arreglo `ventas` que
  ya devuelve `kp_historial`/`historial_pagos.php` para ese DNI (0 si el
  cliente solo tiene un crédito). Es necesario porque ese endpoint no se
  modifica y sigue agrupando por DNI.
- `dni`: el frontend lo guarda en sesión y lo reenvía a `kp_historial`
  internamente — el login es por código, pero puertas adentro seguimos
  resolviendo el resto de las consultas por DNI porque ese contrato ya
  existe y no se toca.
- `token`: cualquier string opaco sirve como primera versión (ej.
  `bin2hex(random_bytes(24))`). El frontend solo lo guarda y lo reenvía
  como `Authorization: Bearer <token>` en cada request — no exige JWT ni
  ningún formato particular. Se puede endurecer más adelante sin tocar
  el frontend.

### 3. Endpoint WordPress `kp_login_codigo`

Igual que los demás endpoints (`kp_historial`, `kp_crear_pago_qr`,
`kp_estado_pago`): recibe la acción en `admin-ajax.php`, reenvía a
`login_codigo.php` con la API Key (que solo vive en WordPress) y
devuelve la respuesta tal cual al frontend.

```php
add_action('wp_ajax_kp_login_codigo', 'kp_login_codigo_handler');
add_action('wp_ajax_nopriv_kp_login_codigo', 'kp_login_codigo_handler');

function kp_login_codigo_handler() {
    $codigo = sanitize_text_field($_POST['codigo'] ?? '');
    $resp = wp_remote_post('https://angel.jportales.com/login_codigo.php', [
        'body'    => ['codigo' => $codigo],
        'headers' => ['Authorization' => 'Bearer ' . KUSAWA_API_KEY],
    ]);
    header('Content-Type: application/json');
    echo wp_remote_retrieve_body($resp);
    wp_die();
}
```

En cuanto este endpoint responda con esta forma, el modo demo se apaga
(`DEMO_ENABLED = false` en `demo/demoData.js`) y no hay que tocar nada
más — `api/auth.ts` ya está escrito contra este contrato.
