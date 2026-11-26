# Roadmap

## Sprint 1 — Arquitectura V2 (este sprint)

Objetivo: **no agregar funcionalidades nuevas**, solo construir la
infraestructura.

- [x] KUS-001 Configuración global (`config/constants.ts`, `config/api.ts`, `config/storage.ts`)
- [x] KUS-002 Cliente HTTP (`api/client.ts`)
- [x] KUS-003 SecureStorage (`storage/secureStorage.ts`)
- [x] KUS-004 AuthContext (token, cliente, contratoActivo, loading)
- [x] KUS-005 API Auth (`api/auth.ts`)
- [x] KUS-006 API Contratos (`api/contratos.ts` + hooks)
- [x] KUS-007 Migrar Login y pantallas (Home, DetallesCuenta) a hooks
- [x] KUS-008 Documentación (este set de archivos) + tsconfig + skeleton de carpetas

## Sprint 2 — Cierre de deuda técnica + UI reutilizable

- [x] KUS-101 Migrar `pagosService.js` → `api/pagos.ts` + `hooks/usePago.ts`;
  retirar `api/wordpress.js`, `config/env.js`, `hooks/usePagoStatus.js`.
- [x] KUS-102 Extraer componentes reutilizables (`PrimaryButton`,
  `InputCodigo`, `EstadoCredito`, `CuotaCard`, `LoadingOverlay`,
  `ErrorState`, `EmptyState`, `Header`) a `src/components/` y usarlos en
  todas las pantallas.
- [x] KUS-103 Extraer `navigation/AppNavigator.tsx` desde `App.js`, con
  `RootStackParamList` tipado.

Backend — ✅ hecho (ver `docs/SECURITY.md` y `docs/CHANGELOG.md`):
- `sales.idoperacion` reutilizado como código de login (no se agregó
  `codigo_acceso`), `sales.codigo_verificado_at`, `backend/login_codigo.php`
  y la acción `kp_login_codigo` en WordPress — probado de punta a punta en
  producción. El modo demo (`demo/demoData.js`) sigue disponible como
  fallback, ya no es el único camino.

## Sprint 3 (en curso)

- [x] Liquidación (`opciones_pago.liquidacion`) mostrada en el historial
  de pagos (`DetallesCuentaScreen`).
- [x] Tipar pantallas y componentes (`.js` → `.tsx`) apoyándose en
  `RootStackParamList`. `tsc --noEmit` corre limpio sobre todo `src/`.
- [x] Observabilidad — base interna: `utils/logger.ts` (único punto de
  logging), `components/ErrorBoundary.tsx` (envuelve `AppNavigator`,
  evita pantalla blanca en errores de render) y logging de fallos/duración
  de red en `api/client.ts`. Sin dependencias externas — ver
  `docs/ARCHITECTURE.md`, sección "Observabilidad".
- `PagoCard` (si se agrega una vista de historial/lista de pagos con más
  detalle que `CuotaCard`).

**Descartado:** selector de contrato activo dentro de una misma sesión.
La autenticación es por contrato (un `idoperacion` = un crédito), no por
cliente — si alguien tiene varios créditos, entra con el código de cada
uno por separado. Un selector adentro de la app iría en contra de esa
decisión de arquitectura (ver `docs/SECURITY.md`, "Modelo de
autenticación"), así que no se construye.

## Sprint 4 — Pago real con PagoDirecto (activo en la UI)

- [x] `api/pagos.ts` reescrito contra el contrato real, verificado en
  producción, de `pagodirecto_crear_pago.php` /
  `pagodirecto_consultar_pago.php` (`crearPagoQR(saleId, {companyId,
  tipoPago})`, `consultarEstadoPago`). Señal de pago confirmado
  corregida a `estado_interno === "pagado"` (`processed_payment_id` no
  se usa, aunque exista en la respuesta — así funciona el código real en
  producción).
- [x] `hooks/usePago.ts` reescrito para el nuevo shape de `Pago`
  (`paymentId`, `paymentToken`, `webViewUrl`, `referenceCode`, `monto`).
- [x] Decisión de arquitectura: el APK llama a los proxies de WordPress
  (`kp_pagodirecto_crear_pago`/`kp_pagodirecto_consultar_pago`), nunca
  directo a `angel.jportales.com` con la API Key incrustada — esa key es
  compartida con login/historial y un APK se puede decompilar. Ver
  `docs/CHANGELOG.md` para el detalle completo de esta decisión.
- [x] Fix del QR recortado en WebView: usar la variante
  `api.payins.pagodirecto.pe/payins/{token}` (pensada para WebView a
  pantalla completa), no `iframe.payins...` (pensada para `<iframe>`
  embebido — sujeta a X-Frame-Options/CSP). Se construye a mano con
  `payment_token` mientras el backend no exponga `html_url`.
- [x] `RealizarPagoScreen` reconectada a `usePago`: WebView de pantalla
  completa con polling de estado, éxito/expirado/cancelado/error, y el
  pago manual por Yape como respaldo colapsable debajo — mismo patrón
  que ya tiene la web.
- [ ] Falta que el backend agregue `html_url` (`api.payins...`) a la
  respuesta de `pagodirecto_crear_pago.php` — hoy solo devuelve
  `payment_url`/`iframe_url` (variante `iframe.payins...`).
- [x] Whitelist de `kusawa.com.pe` (sin "app.") ante PagoDirecto para el
  iframe embebido en la web — confirmado habilitado por PagoDirecto el
  02/09/2026.
- [ ] **Pendiente:** este cambio de código no está en ningún build
  subido a Play Console todavía. Antes de incluirlo en un build para
  Prueba cerrada/producción, hay que actualizar la declaración
  "Funciones financieras" en Play Console — ya no aplica la respuesta de
  "app solo informativa" dada durante la preparación de la ficha.

## Sprint 5 — Notificaciones y protección antirrobo (en curso)

- [x] Recordatorios locales de cuota (3 días, 1 día, día de vencimiento).
- [x] Cliente de push remoto (token) + `backend/push_token.php` para Julio.
- [ ] Firebase/FCM (`google-services.json`) + proxies WP + panel de envío.
- [ ] GPS antirrobo con consentimiento explícito (diseño pendiente de
      decisión: ver riesgos de Play Store en la conversación).
- [ ] Actualizar política de privacidad, Data Safety y declaraciones de
      permisos en Play Console antes de publicar.

## Publicación en Play Store (en curso)

- [x] Ícono (`assets/icon.png`) y adaptive icon regenerados como
  cuadrados 1024×1024 (antes eran el wordmark completo, no cuadrado —
  `expo doctor` lo rechazaba).
- [x] `eas.json` con perfiles `development`/`preview`/`production`.
- [x] `app.json`: quitado el permiso de cámara (no se usa, el pago es
  informativo), agregado `autolinking.android.exclude` para
  `react-native-webview` (bug de compilación Kotlin en SDK 54 —
  ver `docs/CHANGELOG.md`).
- [x] Nombre de paquete `com.kusawa.app` registrado ante la verificación
  de desarrolladores de Android (Play Console → Verificación de
  desarrolladores de Android).
- [x] Build de producción (`.aab`) generado y subido a Internal Testing.
- [x] Página de descarga directa del `.apk` (`kusawa.com.pe/descarga/`,
  shortcode `[descargar_app]`) para repartir por WhatsApp mientras se
  completa el proceso de Play Store.
- [ ] Política de privacidad — borrador redactado, falta confirmar
  publicación final y completar datos de contacto.
- [ ] Ficha de Play Store: descripciones, ícono 512×512, capturas de
  pantalla, categoría.
- [ ] Cuestionario de clasificación de contenido.
- [ ] Formulario Data safety.
- [ ] Prueba cerrada con 12 verificadores durante 14 días (obligatoria
  antes de solicitar acceso a producción).
- [ ] Solicitar acceso a producción.

## Sprints futuros (visión de producto)

- Notificaciones push.
- Solicitar refinanciaciones.
- Descargar contratos (PDF).
- Solicitar desbloqueo del equipo.
- Ver estado de cuenta detallado.
- Integración de más servicios financieros.
