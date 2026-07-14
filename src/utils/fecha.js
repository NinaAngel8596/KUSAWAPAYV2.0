const MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const DIAS  = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];

export function fechaLarga(fecha) {
  if (!fecha) return "—";
  const [y,m,d] = fecha.split("-").map(Number);
  const dt = new Date(y, m-1, d);
  return `${DIAS[dt.getDay()]}, ${d} de ${MESES[m-1]} de ${y}`;
}

export function fechaCorta(fecha) {
  if (!fecha) return "—";
  const [y,m,d] = fecha.split("-").map(Number);
  return `${String(d).padStart(2,"0")}/${String(m).padStart(2,"0")}/${y}`;
}
