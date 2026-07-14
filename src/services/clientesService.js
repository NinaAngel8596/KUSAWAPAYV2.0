import { wpGetHistorial } from "../api/wordpress";
import { esSesionDemo, demoDashboard, demoHistorial } from "../demo/demoData";

export async function getDashboard(cliente) {
  if (esSesionDemo(cliente)) return { ok: true, data: demoDashboard };

  const resp = await wpGetHistorial(cliente.dni);
  if (!resp.ok || !resp.found) return { ok: false, message: resp.message || "No se encontró información" };

  const idx   = cliente.venta_idx ?? 0;
  const venta = resp.ventas[idx];
  if (!venta) return { ok: false, message: "Crédito no encontrado" };

  const cronograma   = venta.cronograma || [];
  const proximaCuota = cronograma.find(c => c.estado_app === "pendiente" || c.estado_app === "overdue");
  const totalCuotas  = cronograma.length;
  const pagadas      = cronograma.filter(c => c.estado_app === "pagado").length;
  const porcentaje   = totalCuotas > 0 ? Math.round((pagadas / totalCuotas) * 100) : 0;

  let diasRestantes = null;
  if (proximaCuota?.vencimiento) {
    const [y,m,d] = proximaCuota.vencimiento.split("-").map(Number);
    diasRestantes = Math.ceil((new Date(y,m-1,d) - new Date()) / 86400000);
  }

  return {
    ok: true,
    data: {
      tiene_prestamo_activo: !!proximaCuota,
      prestamo_completado: !proximaCuota && pagadas === totalCuotas,
      tiempo_restante_dias: diasRestantes,
      proximo_pago: proximaCuota ? {
        id: proximaCuota.numero,
        monto: parseFloat(proximaCuota.pendiente || proximaCuota.monto || 0).toFixed(2),
        fecha_vencimiento: proximaCuota.vencimiento,
        numero: proximaCuota.numero,
        vencida: proximaCuota.estado_app === "overdue",
      } : null,
      progreso_pago: { porcentaje, pagadas, total: totalCuotas },
      resumen: venta.resumen || {},
      equipo:  venta.equipo  || {},
      cronograma,
    },
  };
}

export async function getHistorialPagos(cliente) {
  if (esSesionDemo(cliente)) return { ok: true, data: demoHistorial };

  const resp = await wpGetHistorial(cliente.dni);
  if (!resp.ok || !resp.found) return { ok: false, data: [] };

  const venta = resp.ventas[cliente.venta_idx ?? 0];
  if (!venta) return { ok: false, data: [] };

  return {
    ok: true,
    data: (venta.historial_pagos || []).map((p, i) => ({
      numero_cuota: i + 1,
      estado: p.estado_label || "Confirmado",
      monto: parseFloat(p.monto || 0).toFixed(2),
      metodo_pago: p.metodo_label || p.metodo || "—",
      fecha_pago_real: p.fecha ? p.fecha.split(" ")[0] : null,
      fecha_vencimiento: null,
    })),
  };
}
