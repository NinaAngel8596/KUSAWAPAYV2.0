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
  app — ni `login_codigo.php` ni `historial_pagos.php`.
- Toda comunicación pasa por WordPress (`admin-ajax.php`), que es el único
  punto que conoce la API Key del backend.
- La app **jamás** conoce esa API Key.

```
App → WordPress (Proxy) → angel.jportales.com → MySQL
```

**Por qué esto importa en concreto**: `historial_pagos.php` (ya
implementado por Julio) exige un header `X-API-Key` o
`Authorization: Bearer <api_key>` directo en la petición. Si la app le
pegara directo a ese endpoint, esa API Key tendría que vivir dentro del
bundle de la app — visible para cualquiera que descompile el APK/IPA. Por
eso la app solo llama a `admin-ajax.php?action=kp_historial` (sin key), y
es la acción de WordPress la que agrega el `X-API-Key` del lado del
servidor antes de reenviar a `historial_pagos.php`. La app nunca ve esa
key. `login_codigo.php` debe seguir exactamente el mismo patrón.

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

### 1. Columna `codigo_acceso` en `sales`

```sql
ALTER TABLE sales ADD COLUMN codigo_acceso VARCHAR(20) NULL UNIQUE AFTER idoperacion;
```

**Importante**: no reutilizar `idoperacion` como código de login.
`idoperacion` hoy es secuencial (`P_2`, `P_3`...) — cualquiera podría
probar códigos cercanos y entrar a créditos ajenos. `codigo_acceso` tiene
que ser un valor aleatorio y opaco (ej. `KUS8A2F91`), generado con algo
como `bin2hex(random_bytes(5))` y verificado único contra la tabla antes
de guardarlo. `idoperacion` sigue sirviendo igual de bien como
identificador interno visible en recibos, etc.

Cada fila de `sales` ya es un crédito individual (un cliente/DNI puede
tener varias filas), así que un `codigo_acceso` por fila ya cubre el caso
de un cliente con múltiples créditos sin nada adicional.

Migración para las filas existentes (backfill), una sola vez:
```sql
UPDATE sales SET codigo_acceso = CONCAT('KUS', UPPER(SUBSTRING(MD5(RAND()), 1, 8)))
WHERE codigo_acceso IS NULL;
```
(ejecutar y luego verificar que no haya colisiones antes de poner el
`UNIQUE`; con pocas filas es prácticamente imposible pero conviene
chequear).

### 2. Columna `codigo_verificado_at` en `sales` (confirmación de acceso — no de MDM)

**Importante — qué significa y qué NO significa esta columna.** El primer
login exitoso con un `codigo_acceso` solo confirma que el cliente recibió
su código y pudo entrar a KusawaPay. **No** confirma que el equipo quedó
correctamente bloqueado por NuovoPay/Trustonic — esa es una verificación
distinta, que ya está automatizada por separado (vía IMEI/QR) y no tiene
relación con que el cliente abra la app meses después. Son dos señales
independientes, de dos sistemas distintos:

- MDM (NuovoPay/Trustonic) → confirma que el equipo quedó bloqueado.
  Ya automatizado, fuera del alcance de este documento.
- `codigo_verificado_at` → confirma que el cliente accedió a KusawaPay.
  Es lo único que cubre este endpoint.

Por eso esta columna se guarda aparte y **no** se mezcla con `status`
(que ya se usa para el ciclo de vida del préstamo — `active`/`paid`/etc.
— y probablemente ya refleja el resultado del MDM). No declarar una venta
como "100% exitosa" basándose solo en `codigo_verificado_at`.

```sql
ALTER TABLE sales ADD COLUMN codigo_verificado_at DATETIME NULL;
```

`login_codigo.php` debe actualizarla, pero **solo la primera vez**
(el `WHERE codigo_verificado_at IS NULL` hace que sea idempotente — logins
posteriores con el mismo código no la vuelven a tocar):

```php
$pdo->prepare(
  'UPDATE sales SET codigo_verificado_at = NOW() WHERE id = ? AND codigo_verificado_at IS NULL'
)->execute([$saleId]);
```

`app.kusawa.com.pe` (la plataforma de ventas) comparte la misma base de
datos, así que puede leer esta columna directamente para saber si una
venta ya fue confirmada por el cliente — no hace falta un webhook para
esto. Si más adelante se necesita una notificación instantánea (ej.
avisar al asesor apenas se confirma), se agrega ahí, pero no es parte de
este alcance.

### 3. `login_codigo.php` (en `angel.jportales.com`, junto a `historial_pagos.php`)

Recibe `codigo` por POST (mismo esquema de autenticación por `X-API-Key`
que ya usa `historial_pagos.php` — ver `inc/historial_api_keys.php`),
busca en `sales` por `codigo_acceso`, actualiza `codigo_verificado_at`
(paso 2) y responde:

Éxito:
```json
{
  "ok": true,
  "data": {
    "id": "9",
    "credito_id": "2",
    "nombre": "JORGE GUZMAN PEINADO",
    "dni": "42828949"
  },
  "token": "cadena-opaca-de-sesion"
}
```

Error:
```json
{ "ok": false, "message": "Código inválido o crédito no encontrado" }
```

Notas sobre los campos (basadas en el esquema real de `sales`):
- `credito_id`: el **`id`** de la fila en `sales` (no `idoperacion`).
  Es el mismo valor que `historial_pagos.php` ya devuelve como `sale_id`
  en cada venta — así el frontend encuentra la venta correcta buscando
  `sale_id === credito_id`, sin depender de en qué posición del arreglo
  `ventas` venga.
- `id` (el de `data`): identificador del cliente. Puede ser `cliente_id`
  si existe, o el mismo `id` de `sales` si no hay tabla de clientes
  separada consolidada todavía.
- `dni`: viene de `sales.customer_id` (así se llama la columna con el
  documento, según `historial_pagos.php`). El frontend lo guarda en
  sesión y lo reenvía a `kp_historial` — el login es por código, pero
  puertas adentro seguimos resolviendo el resto de las consultas por DNI
  porque `historial_pagos.php` no se modifica.
- `nombre`: `sales.customer_name`.
- `token`: cualquier string opaco sirve como primera versión (ej.
  `bin2hex(random_bytes(24))`). El frontend solo lo guarda y lo reenvía
  como `Authorization: Bearer <token>` en cada request — no exige JWT ni
  ningún formato particular. Se puede endurecer más adelante sin tocar
  el frontend.

Ya **no hace falta** un `venta_idx` — se eliminó esa dependencia en el
frontend (`api/contratos.ts` ahora busca por `sale_id`).

### 4. Endpoint WordPress `kp_login_codigo`

Mismo patrón que la acción que reenvía a `historial_pagos.php`: recibe la
petición en `admin-ajax.php` (sin key), agrega el `X-API-Key` del lado
del servidor y reenvía a `login_codigo.php`. La app nunca ve esa key.

```php
add_action('wp_ajax_kp_login_codigo', 'kp_login_codigo_handler');
add_action('wp_ajax_nopriv_kp_login_codigo', 'kp_login_codigo_handler');

function kp_login_codigo_handler() {
    $codigo = sanitize_text_field($_POST['codigo'] ?? '');
    $resp = wp_remote_post('https://angel.jportales.com/login_codigo.php', [
        'headers' => ['X-API-Key' => KUSAWA_API_KEY], // la key real, solo vive aquí
        'body'    => ['codigo' => $codigo],
    ]);
    header('Content-Type: application/json');
    echo wp_remote_retrieve_body($resp);
    wp_die();
}
```

El endpoint `kp_historial` (ya existente) tiene que seguir exactamente el
mismo patrón para llamar a `historial_pagos.php`:

```php
add_action('wp_ajax_kp_historial', 'kp_historial_handler');
add_action('wp_ajax_nopriv_kp_historial', 'kp_historial_handler');

function kp_historial_handler() {
    $dni = sanitize_text_field($_GET['dni'] ?? '');
    $resp = wp_remote_get('https://angel.jportales.com/api/historial_pagos.php?dni=' . urlencode($dni), [
        'headers' => ['X-API-Key' => KUSAWA_API_KEY],
    ]);
    header('Content-Type: application/json');
    echo wp_remote_retrieve_body($resp);
    wp_die();
}
```

`KUSAWA_API_KEY` es la misma clave que ya está registrada (con su hash
SHA-256) en `inc/historial_api_keys.php` del lado de
`angel.jportales.com`. Debe guardarse como constante/config de WordPress
(nunca en el repo del frontend).

En cuanto `kp_login_codigo` responda con esta forma, el modo demo se
apaga (`DEMO_ENABLED = false` en `demo/demoData.js`) y no hay que tocar
nada más — `api/auth.ts` y `api/contratos.ts` ya están escritos contra
este contrato exacto.
