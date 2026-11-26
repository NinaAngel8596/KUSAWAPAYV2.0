<?php
declare(strict_types=1);

/**
 * API producción: registro/baja del push token de KusawaPay.
 *
 * Endpoint:
 *   POST /api/push_token.php
 *     accion=registrar  sale_id=123  push_token=ExponentPushToken[...]  plataforma=android
 *     accion=eliminar   sale_id=123  push_token=ExponentPushToken[...]
 *
 * Seguridad: mismo esquema que login_codigo.php / historial_pagos.php
 * (X-API-Key validada contra /inc/historial_api_keys.php). El APK NUNCA
 * llama a este archivo directo: lo hace el proxy WordPress
 * (kp_push_token_registrar / kp_push_token_eliminar).
 *
 * Para mantenerlo corto, reutiliza las funciones de auth copiándolas de
 * login_codigo.php: Julio debe pegar aquí api_json, api_load_auth_config,
 * api_send_cors, api_is_https, api_client_ip, api_header_value,
 * api_incoming_api_key, api_auth_fail y api_authenticate (idénticas).
 *
 * REQUISITO: ejecutar backend/push_token.sql antes de subir este archivo.
 */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

// --- pegar aquí las funciones de auth de login_codigo.php ---

$historialApiConfig = api_load_auth_config();
api_send_cors($historialApiConfig);
require_once __DIR__ . '/../inc/db.php';

try {
  if (strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? '')) !== 'POST') {
    api_json(['ok' => false, 'message' => 'Usa POST.'], 405);
  }
  api_authenticate($historialApiConfig);

  $accion = (string)($_POST['accion'] ?? '');
  $saleId = (int)($_POST['sale_id'] ?? 0);
  $token  = trim((string)($_POST['push_token'] ?? ''));
  $plat   = substr(preg_replace('/[^a-z]/', '', strtolower((string)($_POST['plataforma'] ?? 'android'))) ?? 'android', 0, 16);

  // Formato de Expo: ExponentPushToken[xxxxxxxx] o ExpoPushToken[xxxxxxxx]
  if ($saleId <= 0 || !preg_match('/^Expo(nent)?PushToken\[[A-Za-z0-9_\-]{10,}\]$/', $token)) {
    api_json(['ok' => false, 'message' => 'Datos inválidos.'], 400);
  }

  // El contrato debe existir y no estar cancelado.
  $chk = db()->prepare("SELECT id FROM sales WHERE id = ? AND LOWER(COALESCE(status,'')) <> 'cancelled' LIMIT 1");
  $chk->execute([$saleId]);
  if (!$chk->fetch()) {
    api_json(['ok' => false, 'message' => 'Contrato no encontrado.'], 404);
  }

  if ($accion === 'registrar') {
    // Si el token ya existía (otro contrato en el mismo teléfono), se reasigna.
    $st = db()->prepare("
      INSERT INTO app_push_tokens (sale_id, push_token, plataforma)
      VALUES (:sale, :tok, :plat)
      ON DUPLICATE KEY UPDATE sale_id = VALUES(sale_id), plataforma = VALUES(plataforma)
    ");
    $st->execute(['sale' => $saleId, 'tok' => $token, 'plat' => $plat ?: 'android']);
    api_json(['ok' => true]);
  }

  if ($accion === 'eliminar') {
    $st = db()->prepare("DELETE FROM app_push_tokens WHERE sale_id = ? AND push_token = ?");
    $st->execute([$saleId, $token]);
    api_json(['ok' => true]);
  }

  api_json(['ok' => false, 'message' => 'Acción inválida.'], 400);

} catch (Throwable $e) {
  error_log('[api/push_token] ' . $e->getMessage());
  api_json(['ok' => false, 'message' => 'Error interno.'], 500);
}
