import { wpLoginCodigo } from "../api/wordpress";
import { esCodigoDemo, demoCliente } from "../demo/demoData";

export async function loginConCodigo(codigo) {
  if (esCodigoDemo(codigo)) {
    return { ok: true, data: demoCliente, token: "demo-token" };
  }
  const resp = await wpLoginCodigo(codigo);
  if (!resp.ok) return { ok: false, message: resp.message || "Código inválido o crédito no encontrado" };
  return resp;
}
