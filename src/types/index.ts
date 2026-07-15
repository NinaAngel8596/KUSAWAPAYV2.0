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

export interface Dashboard {
  tiene_prestamo_activo: boolean;
  prestamo_completado: boolean;
  tiempo_restante_dias: number | null;
  proximo_pago: ProximoPago | null;
  progreso_pago: ProgresoPago;
  resumen: Record<string, string>;
  equipo: { marca?: string; modelo?: string };
  cronograma: Cuota[];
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
