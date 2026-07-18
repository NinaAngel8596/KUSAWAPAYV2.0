<?php
declare(strict_types=1);

/**
 * API producción: login por código de operación (idoperacion) para KusawaPay.
 *
 * Endpoint:
 *   POST /api/login_codigo.php   Body (JSON o form-urlencoded): { "codigo": "KUS-ABCD-1506" }
 *
 * Seguridad: mismo esquema que historial_pagos.php — header X-API-Key o
 * Authorization: Bearer, validado contra /inc/historial_api_keys.php.
 * Este archivo va junto a historial_pagos.php (misma carpeta /api/) y sube
 * un nivel a /inc/ igual que ese archivo. No modifica historial_pagos.php.
 *
 * Busca la venta por sales.idoperacion — no hay columna nueva para el login
 * (decisión ya tomada, ver docs/SECURITY.md del frontend). Si es el primer
 * login exitoso, marca sales.codigo_verificado_at = NOW() una sola vez
 * (WHERE codigo_verificado_at IS NULL) para automatizar la confirmación
 * manual de que el cliente accedió correctamente a la app. Esto es
 * independiente del chequeo de MDM (NuovoPay/Trustonic), que ya está
 * automatizado por otro lado y no se toca acá.
 *
 * REQUISITO ANTES DE SUBIR ESTE ARCHIVO:
 *   ALTER TABLE sales ADD COLUMN codigo_verificado_at DATETIME NULL;
 * (sales todavía no tiene esta columna — confirmado contra el dump real).
 */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('X-Content-Type-Options: nosniff');

$historialApiConfig = api_load_auth_config();
api_send_cors($historialApiConfig);

if ((strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'))) === 'OPTIONS') {
  http_response_code(204);
  exit;
}

require_once __DIR__ . '/../inc/db.php';

// ---------------------------------------------------------------------
// Funciones compartidas con historial_pagos.php, copiadas a propósito:
// ese archivo no se modifica, y cada endpoint corre como script propio
// (no hay riesgo de colisión de nombres de función entre ambos).
// ---------------------------------------------------------------------

function api_json(array $data, int $code = 200): void {
  http_response_code($code);
  echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
  exit;
}

function api_load_auth_config(): array {
  $file = __DIR__ . '/../inc/historial_api_keys.php';
  if (!is_file($file)) {
    return ['enabled' => true, 'require_https' => true, 'cors_allowed_origins' => [], 'keys' => []];
  }
  $cfg = require $file;
  if (!is_array($cfg)) $cfg = [];
  if (!isset($cfg['keys']) || !is_array($cfg['keys'])) $cfg['keys'] = [];
  if (!isset($cfg['enabled'])) $cfg['enabled'] = true;
  if (!isset($cfg['require_https'])) $cfg['require_https'] = true;
  if (!isset($cfg['cors_allowed_origins']) || !is_array($cfg['cors_allowed_origins'])) $cfg['cors_allowed_origins'] = [];
  return $cfg;
}

function api_send_cors(array $authCfg): void {
  $origin = trim((string)($_SERVER['HTTP_ORIGIN'] ?? ''));
  $allowed = $authCfg['cors_allowed_origins'] ?? [];
  if ($origin !== '' && is_array($allowed) && in_array($origin, $allowed, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-API-Key, Authorization');
    header('Access-Control-Max-Age: 600');
  }
}

function api_is_https(): bool {
  if (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off') return true;
  if (strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https') return true;
  if ((int)($_SERVER['SERVER_PORT'] ?? 0) === 443) return true;
  return false;
}

function api_client_ip(): string {
  return (string)($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
}

function api_header_value(string $wanted): string {
  $wanted = strtolower($wanted);
  if ($wanted === 'x-api-key' && isset($_SERVER['HTTP_X_API_KEY'])) {
    return trim((string)$_SERVER['HTTP_X_API_KEY']);
  }
  if ($wanted === 'authorization') {
    $v = (string)($_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    return trim($v);
  }
  if (function_exists('getallheaders')) {
    $headers = getallheaders();
    if (is_array($headers)) {
      foreach ($headers as $k => $v) {
        if (strtolower((string)$k) === $wanted) return trim((string)$v);
      }
    }
  }
  return '';
}

function api_incoming_api_key(): string {
  $xKey = api_header_value('x-api-key');
  if ($xKey !== '') return $xKey;
  $auth = api_header_value('authorization');
  if ($auth !== '') {
    if (stripos($auth, 'Bearer ') === 0) return trim(substr($auth, 7));
    if (stripos($auth, 'Token ') === 0) return trim(substr($auth, 6));
  }
  return '';
}

function api_auth_fail(string $message = 'No autorizado.'): void {
  error_log('[api/login_codigo/auth] ' . $message . ' IP=' . api_client_ip());
  api_json([
    'ok' => false,
    'message' => 'No autorizado. Envía una API Key válida en el header X-API-Key o Authorization: Bearer.',
  ], 401);
}

function api_authenticate(array $authCfg): array {
  if (empty($authCfg['enabled'])) {
    api_auth_fail('API desactivada');
  }
  if (!empty($authCfg['require_https']) && !api_is_https()) {
    api_json(['ok' => false, 'message' => 'HTTPS requerido.'], 403);
  }
  $incoming = api_incoming_api_key();
  if ($incoming === '') {
    api_auth_fail('API key vacía');
  }
  $incomingHash = hash('sha256', $incoming);
  $ip = api_client_ip();
  foreach (($authCfg['keys'] ?? []) as $client) {
    if (!is_array($client)) continue;
    if (empty($client['active'])) continue;
    $storedHash = strtolower(trim((string)($client['sha256'] ?? $client['hash_sha256'] ?? '')));
    if ($storedHash === '') continue;
    if (hash_equals($storedHash, strtolower($incomingHash))) {
      $allowedIps = $client['allowed_ips'] ?? [];
      if (is_array($allowedIps) && count($allowedIps) > 0 && !in_array($ip, $allowedIps, true)) {
        error_log('[api/login_codigo/auth] IP no permitida para ' . (string)($client['name'] ?? 'cliente') . ' IP=' . $ip);
        api_json(['ok' => false, 'message' => 'IP no autorizada para esta API Key.'], 403);
      }
      return $client;
    }
  }
  api_auth_fail('API key incorrecta');
  return [];
}

// Rate limit propio, más estricto que el de historial_pagos.php: idoperacion
// no es un secreto generado solo para login (aparece en recibos/WhatsApp),
// así que hay que compensar limitando intentos con fuerza. Mismo mecanismo
// de archivo en /tmp que ya usa historial_pagos.php, en carpeta separada.
function api_rate_limit_login(string $codigo): void {
  $limit = 8; // intentos por minuto por combinación IP + código
  $ip = preg_replace('/[^a-zA-Z0-9_\.\-:]/', '_', api_client_ip()) ?: 'ip';
  $codigoKey = preg_replace('/[^a-zA-Z0-9_\-]/', '_', strtoupper($codigo)) ?: 'codigo';
  $minute = date('YmdHi');

  $dir = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'angel_login_codigo_rate';
  if (!is_dir($dir)) @mkdir($dir, 0700, true);
  if (!is_dir($dir) || !is_writable($dir)) return;

  $file = $dir . DIRECTORY_SEPARATOR . hash('sha256', $ip . '|' . $codigoKey . '|' . $minute) . '.txt';
  $count = 0;
  if (is_file($file)) $count = (int)trim((string)@file_get_contents($file));
  $count++;
  @file_put_contents($file, (string)$count, LOCK_EX);

  if ($count > $limit) {
    api_json(['ok' => false, 'message' => 'Demasiados intentos. Intenta de nuevo en un minuto.'], 429);
  }
}

function api_clean_codigo(string $codigo): string {
  $codigo = trim($codigo);
  $codigo = strtoupper($codigo);
  $codigo = preg_replace('/[^A-Z0-9\-]/', '', $codigo) ?? '';
  return $codigo;
}

try {
  $method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
  if (!in_array($method, ['GET', 'POST'], true)) {
    api_json(['ok' => false, 'message' => 'Método no permitido. Usa POST.'], 405);
  }

  $payload = [];
  if ($method === 'POST') {
    $raw = (string)file_get_contents('php://input');
    $ct = strtolower((string)($_SERVER['CONTENT_TYPE'] ?? ''));
    if ($raw !== '' && str_contains($ct, 'application/json')) {
      $decoded = json_decode($raw, true);
      if (is_array($decoded)) $payload = $decoded;
    }
    if (!$payload) $payload = $_POST;
  } else {
    $payload = $_GET;
  }

  $authClient = api_authenticate($historialApiConfig);

  $codigo = api_clean_codigo((string)($payload['codigo'] ?? ''));
  if ($codigo === '') {
    api_json(['ok' => false, 'message' => 'Código requerido.'], 400);
  }
  if (strlen($codigo) < 4 || strlen($codigo) > 32) {
    api_json(['ok' => false, 'message' => 'Código inválido.'], 400);
  }

  api_rate_limit_login($codigo);

  // Se compara ignorando guiones de los dos lados: el frontend le quita los
  // guiones al código antes de enviarlo (más fácil de tipear para el
  // cliente), así que "KUSCTMD2" tiene que matchear igual contra el
  // idoperacion real "KUS-CTMD-2" guardado en la base.
  $codigoSinGuiones = str_replace('-', '', $codigo);
  $st = db()->prepare("
    SELECT s.id, s.cliente_id, s.customer_name, s.customer_id, s.codigo_verificado_at
    FROM sales s
    WHERE REPLACE(UPPER(s.idoperacion), '-', '') = :codigo
      AND LOWER(COALESCE(s.status,'')) <> 'cancelled'
    LIMIT 1
  ");
  $st->execute(['codigo' => $codigoSinGuiones]);
  $sale = $st->fetch(PDO::FETCH_ASSOC);

  if (!$sale) {
    api_json(['ok' => false, 'message' => 'Código inválido o crédito no encontrado.'], 404);
  }

  $saleId = (int)$sale['id'];

  // Idempotente: solo la primera vez. Independiente del chequeo de MDM.
  if ($sale['codigo_verificado_at'] === null) {
    $upd = db()->prepare("UPDATE sales SET codigo_verificado_at = NOW() WHERE id = ? AND codigo_verificado_at IS NULL");
    $upd->execute([$saleId]);
  }

  $clienteId = $sale['cliente_id'] !== null ? (string)$sale['cliente_id'] : (string)$saleId;
  $token = bin2hex(random_bytes(24));

  api_json([
    'ok' => true,
    'data' => [
      'id' => $clienteId,
      'credito_id' => (string)$saleId,
      'nombre' => (string)($sale['customer_name'] ?? ''),
      'dni' => (string)($sale['customer_id'] ?? ''),
    ],
    'token' => $token,
  ]);

} catch (Throwable $e) {
  error_log('[api/login_codigo] ' . $e->getMessage());
  api_json(['ok' => false, 'message' => 'Error interno procesando el login.'], 500);
}
