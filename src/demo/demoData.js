// MODO DEMO — ingresa DEMO123 en el login para probarlo sin backend.
// Para desactivar en producción: pon DEMO_ENABLED = false

export const DEMO_ENABLED = true;
export const DEMO_CODES   = ["DEMO123", "DEMO"];

export const esCodigoDemo  = (c) => DEMO_ENABLED && DEMO_CODES.includes((c||"").toUpperCase());
export const esSesionDemo  = (c) => DEMO_ENABLED && c?.demo === true;

export const demoCliente = {
  id: "demo-1", credito_id: "demo-789", venta_idx: 0,
  nombre: "Cliente Demo", dni: "00000000", demo: true,
};

export const demoDashboard = {
  tiene_prestamo_activo: true,
  prestamo_completado: false,
  tiempo_restante_dias: 15,
  proximo_pago: {
    id: "demo-cuota-7", monto: "150.00",
    fecha_vencimiento: "2026-07-15", numero: 7, vencida: false,
  },
  progreso_pago: { porcentaje: 60, pagadas: 6, total: 10 },
  resumen: { total_financiado: "1500.00", total_pagado: "900.00", saldo: "600.00" },
  equipo: { marca: "Samsung", modelo: "Galaxy A15" },
  cronograma: [],
};

export const demoHistorial = [
  { numero_cuota:1, estado:"Confirmado", monto:"150.00", metodo_pago:"QR PagoDirecto", fecha_pago_real:"2026-01-05" },
  { numero_cuota:2, estado:"Confirmado", monto:"150.00", metodo_pago:"QR PagoDirecto", fecha_pago_real:"2026-02-05" },
  { numero_cuota:3, estado:"Confirmado", monto:"150.00", metodo_pago:"QR PagoDirecto", fecha_pago_real:"2026-03-05" },
  { numero_cuota:4, estado:"Confirmado", monto:"150.00", metodo_pago:"QR PagoDirecto", fecha_pago_real:"2026-04-05" },
  { numero_cuota:5, estado:"Confirmado", monto:"150.00", metodo_pago:"QR PagoDirecto", fecha_pago_real:"2026-05-05" },
  { numero_cuota:6, estado:"Confirmado", monto:"150.00", metodo_pago:"QR PagoDirecto", fecha_pago_real:"2026-06-05" },
  { numero_cuota:7, estado:"Pendiente",  monto:"150.00", metodo_pago:"—", fecha_vencimiento:"2026-07-15" },
];

let _ts = null;
export const crearPagoDemo  = () => { _ts = Date.now(); return { pago_id:"demo-pago", voucher_url:null, demo:true }; };
export const estadoPagoDemo = () => (!_ts || Date.now()-_ts < 5000) ? "pendiente" : "confirmado";
