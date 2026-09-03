// MODO DEMO — permite construir y probar toda la app sin depender del
// backend real. El backend real (login_codigo.php / kp_login_codigo) ya
// está en producción (ver docs/SECURITY.md); esto queda como fallback para
// seguir probando sin tocar datos reales.
//
// Cada código simula un escenario distinto de cliente/contrato. Ingresa
// cualquiera de estos códigos en el login:
//
//   DEMO123 / DEMO   → crédito al día (60% pagado, próximo pago vigente)
//   DEMOVENCIDO      → crédito con una cuota vencida
//   DEMOFIN          → crédito completado (sin cuotas pendientes)
//   DEMOMULTI        → crédito recién iniciado
//
// Para desactivar el modo demo en producción: DEMO_ENABLED = false.

export const DEMO_ENABLED = true;

const DEMO_SCENARIOS = {
  DEMO123: "al_dia",
  DEMO: "al_dia",
  DEMOVENCIDO: "vencido",
  DEMOFIN: "completado",
  DEMOMULTI: "multi_credito",
};

export const DEMO_CODES = Object.keys(DEMO_SCENARIOS);

export const esCodigoDemo = (c) => DEMO_ENABLED && DEMO_CODES.includes((c || "").toUpperCase());
export const esSesionDemo = (c) => DEMO_ENABLED && c?.demo === true;

// ── Clientes por escenario ──────────────────────────────────────────────
const CLIENTES = {
  al_dia: {
    id: "demo-1", credito_id: "demo-789", venta_idx: 0,
    nombre: "Cliente Demo", dni: "00000000", demo: true, escenario: "al_dia",
  },
  vencido: {
    id: "demo-2", credito_id: "demo-321", venta_idx: 0,
    nombre: "Cliente Demo Vencido", dni: "00000001", demo: true, escenario: "vencido",
  },
  completado: {
    id: "demo-3", credito_id: "demo-654", venta_idx: 0,
    nombre: "Cliente Demo Completo", dni: "00000002", demo: true, escenario: "completado",
  },
  multi_credito: {
    id: "demo-4", credito_id: "demo-987", venta_idx: 0,
    nombre: "Cliente Demo Multi", dni: "00000003", demo: true, escenario: "multi_credito",
  },
};

/** Devuelve el cliente simulado correspondiente al código ingresado en el login. */
export function demoClienteParaCodigo(codigo) {
  const escenario = DEMO_SCENARIOS[(codigo || "").toUpperCase()] || "al_dia";
  return CLIENTES[escenario];
}

// Export de compatibilidad (algún consumidor futuro podría importar el
// escenario por defecto directamente).
export const demoCliente = CLIENTES.al_dia;

// ── Dashboards por escenario ─────────────────────────────────────────────
const DASHBOARDS = {
  al_dia: {
    tiene_prestamo_activo: true,
    prestamo_completado: false,
    tiempo_restante_dias: 15,
    proximo_pago: {
      id: "demo-cuota-7", monto: "150.00",
      fecha_vencimiento: "2026-07-30", numero: 7, vencida: false,
    },
    progreso_pago: { porcentaje: 60, pagadas: 6, total: 10 },
    resumen: { total_financiado: "1500.00", total_pagado: "900.00", saldo: "600.00" },
    equipo: { marca: "Samsung", modelo: "Galaxy A15" },
    cronograma: [],
    liquidacion: {
      disponible: true, monto: "540.00", montoLabel: "S/ 540.00",
      vencimiento: "2026-07-30", vencimientoTexto: "Jueves, 30 de julio del 2026",
      reciboNo: "DEMO-LIQ-7", cuotasFaltantes: 4,
    },
    companyId: 1,
  },
  vencido: {
    tiene_prestamo_activo: true,
    prestamo_completado: false,
    tiempo_restante_dias: -5,
    proximo_pago: {
      id: "demo-cuota-4", monto: "180.00",
      fecha_vencimiento: "2026-07-10", numero: 4, vencida: true,
    },
    progreso_pago: { porcentaje: 30, pagadas: 3, total: 10 },
    resumen: { total_financiado: "1800.00", total_pagado: "540.00", saldo: "1260.00" },
    equipo: { marca: "Xiaomi", modelo: "Redmi Note 13" },
    cronograma: [],
    liquidacion: {
      disponible: true, monto: "1150.00", montoLabel: "S/ 1150.00",
      vencimiento: "2026-07-10", vencimientoTexto: "Viernes, 10 de julio del 2026",
      reciboNo: "DEMO-LIQ-4", cuotasFaltantes: 7,
    },
    companyId: 1,
  },
  completado: {
    tiene_prestamo_activo: false,
    prestamo_completado: true,
    tiempo_restante_dias: null,
    proximo_pago: null,
    progreso_pago: { porcentaje: 100, pagadas: 12, total: 12 },
    resumen: { total_financiado: "1200.00", total_pagado: "1200.00", saldo: "0.00" },
    equipo: { marca: "Motorola", modelo: "Moto G54" },
    cronograma: [],
    liquidacion: null,
    companyId: 1,
  },
  multi_credito: {
    tiene_prestamo_activo: true,
    prestamo_completado: false,
    tiempo_restante_dias: 8,
    proximo_pago: {
      id: "demo-cuota-2", monto: "220.00",
      fecha_vencimiento: "2026-07-23", numero: 2, vencida: false,
    },
    progreso_pago: { porcentaje: 10, pagadas: 1, total: 10 },
    resumen: { total_financiado: "2200.00", total_pagado: "220.00", saldo: "1980.00" },
    equipo: { marca: "Samsung", modelo: "Galaxy A55" },
    cronograma: [],
    liquidacion: {
      disponible: true, monto: "1980.00", montoLabel: "S/ 1980.00",
      vencimiento: "2026-07-23", vencimientoTexto: "Jueves, 23 de julio del 2026",
      reciboNo: "DEMO-LIQ-2", cuotasFaltantes: 9,
    },
    companyId: 1,
  },
};

export function demoDashboardParaEscenario(escenario) {
  return DASHBOARDS[escenario] || DASHBOARDS.al_dia;
}

export const demoDashboard = DASHBOARDS.al_dia;

// ── Historiales por escenario ────────────────────────────────────────────
const HISTORIALES = {
  al_dia: [
    { numero_cuota:1, estado:"Confirmado", monto:"150.00", metodo_pago:"QR PagoDirecto", fecha_pago_real:"2026-01-05" },
    { numero_cuota:2, estado:"Confirmado", monto:"150.00", metodo_pago:"QR PagoDirecto", fecha_pago_real:"2026-02-05" },
    { numero_cuota:3, estado:"Confirmado", monto:"150.00", metodo_pago:"QR PagoDirecto", fecha_pago_real:"2026-03-05" },
    { numero_cuota:4, estado:"Confirmado", monto:"150.00", metodo_pago:"QR PagoDirecto", fecha_pago_real:"2026-04-05" },
    { numero_cuota:5, estado:"Confirmado", monto:"150.00", metodo_pago:"QR PagoDirecto", fecha_pago_real:"2026-05-05" },
    { numero_cuota:6, estado:"Confirmado", monto:"150.00", metodo_pago:"QR PagoDirecto", fecha_pago_real:"2026-06-05" },
    { numero_cuota:7, estado:"Pendiente",  monto:"150.00", metodo_pago:"—", fecha_vencimiento:"2026-07-30" },
  ],
  vencido: [
    { numero_cuota:1, estado:"Confirmado", monto:"180.00", metodo_pago:"QR PagoDirecto", fecha_pago_real:"2026-04-10" },
    { numero_cuota:2, estado:"Confirmado", monto:"180.00", metodo_pago:"QR PagoDirecto", fecha_pago_real:"2026-05-10" },
    { numero_cuota:3, estado:"Confirmado", monto:"180.00", metodo_pago:"QR PagoDirecto", fecha_pago_real:"2026-06-10" },
    { numero_cuota:4, estado:"Vencida",    monto:"180.00", metodo_pago:"—", fecha_vencimiento:"2026-07-10" },
  ],
  completado: Array.from({ length: 12 }, (_, i) => ({
    numero_cuota: i + 1,
    estado: "Confirmado",
    monto: "100.00",
    metodo_pago: "QR PagoDirecto",
    fecha_pago_real: `2026-${String((i % 12) + 1).padStart(2, "0")}-05`,
  })),
  multi_credito: [
    { numero_cuota:1, estado:"Confirmado", monto:"220.00", metodo_pago:"QR PagoDirecto", fecha_pago_real:"2026-06-23" },
  ],
};

export function demoHistorialParaEscenario(escenario) {
  return HISTORIALES[escenario] || HISTORIALES.al_dia;
}

export const demoHistorial = HISTORIALES.al_dia;

// ── Simulación de pago (usada por api/pagos.ts) ──────────────────────────
let _ts = null;
export const crearPagoDemo  = () => {
  _ts = Date.now();
  return { paymentId: -1, paymentToken: null, webViewUrl: null, referenceCode: "DEMO-REF", monto: null, demo: true };
};
export const estadoPagoDemo = () => (!_ts || Date.now()-_ts < 5000) ? "pendiente" : "confirmado";
