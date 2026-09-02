// Modelos de datos compartidos entre api/, hooks/ y pantallas.
// Todo gira alrededor del CONTRATO, no del cliente (ver docs/ARCHITECTURE.md).

export interface Cliente {
  id: string;
  credito_id: string;
  venta_idx: number;
  nombre: string;
  dni: string;
  demo?: boolean;
  /** Solo presente en modo demo: identifica el escenario simulado (ver demo/demoData.js). */
  escenario?: string;
}

export interface ContratoActivo {
  credito_id: string;
  venta_idx: number;
}

export interface ProximoPago {
  id: string;
  monto: string;
  fecha_vencimiento: string;
  numero: number;
  vencida: boolean;
}

export interface ProgresoPago {
  porcentaje: number;
  pagadas: number;
  total: number;
}

export type EstadoCuotaApp = "pendiente" | "pagado" | "overdue";

export interface Cuota {
  numero: number | string;
  vencimiento?: string;
  monto?: string;
  pendiente?: string;
  estado_app?: EstadoCuotaApp;
}

/**
 * Liquidación: monto para cancelar el crédito de una sola vez (capital
 * pendiente + una parte proporcional del interés pendiente). Solo aparece
 * cuando disponible=true — el backend ya decide cuándo tiene sentido
 * ofrecerla (ej. no se ofrece si falta una sola cuota). No confundir con
 * proximo_pago: son dos montos distintos, el cliente elige uno u otro.
 */
export interface Liquidacion {
  disponible: boolean;
  monto: string;
  montoLabel: string;
  vencimiento: string | null;
  vencimientoTexto: string | null;
  reciboNo: string | null;
  cuotasFaltantes: number;
}

export interface Dashboard {
  tiene_prestamo_activo: boolean;
  prestamo_completado: boolean;
  tiempo_restante_dias: number | null;
  proximo_pago: ProximoPago | null;
  progreso_pago: ProgresoPago;
  resumen: Record<string, string>;
  equipo: { marca?: string; modelo?: string };
  cronograma: Cuota[];
  liquidacion: Liquidacion | null;
  /** Identifica la empresa/tenant de la venta (default 1). Usado por PagoDirecto. */
  companyId: number;
}

export interface HistorialItem {
  numero_cuota: number;
  estado: string;
  monto: string;
  metodo_pago: string;
  fecha_pago_real: string | null;
  fecha_vencimiento?: string | null;
}

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  message?: string;
}

export interface SesionLogin {
  cliente: Cliente;
  contratoActivo: ContratoActivo;
  token: string | null;
}
