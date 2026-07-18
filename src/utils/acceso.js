// Los códigos reales (idoperacion, ej. "KUS-CTMD-2") llevan guiones — solo
// se quita el espacio en blanco, nunca el guion, para que coincida
// exactamente con lo que busca login_codigo.php en la base de datos.
export const normalizarCodigo = (v) => (v||"").toUpperCase().replace(/\s/g,"");

export function validarCodigo(valor) {
  const limpio = normalizarCodigo(valor);
  if (!limpio) return { ok:false, mensaje:"Ingresa el código de tu crédito" };
  if (!/^[A-Z0-9-]{4,20}$/.test(limpio)) return { ok:false, mensaje:"El código no tiene un formato válido" };
  return { ok:true, valor:limpio };
}
