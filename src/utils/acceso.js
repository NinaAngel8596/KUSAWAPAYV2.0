// Los códigos reales (idoperacion, ej. "KUS-CTMD-2") llevan guiones, pero
// escribirlos a mano es más incómodo que sin ellos. Se quitan acá para que
// el cliente no tenga que tipearlos — login_codigo.php compara ignorando
// guiones de los dos lados (ver backend/login_codigo.php), así que da igual
// si el cliente los escribe o no: siempre matchea contra el idoperacion real.
export const normalizarCodigo = (v) => (v||"").toUpperCase().replace(/[\s-]/g,"");

export function validarCodigo(valor) {
  const limpio = normalizarCodigo(valor);
  if (!limpio) return { ok:false, mensaje:"Ingresa el código de tu crédito" };
  if (!/^[A-Z0-9-]{4,20}$/.test(limpio)) return { ok:false, mensaje:"El código no tiene un formato válido" };
  return { ok:true, valor:limpio };
}
