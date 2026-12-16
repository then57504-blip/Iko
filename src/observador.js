import { leer, guardar, borrar } from "./almacen.js";
import { normalizar, tokenizar } from "./tokenizador.js";

const CLAVE = "nana_observacion";

const NEGATIVO =
  /^(no|mal|incorrecto|error)$|\b(eso no es|no es asi|no me sirve|no entendiste|no era eso|te equivocas|no es correcto|no es eso|no respondiste|no tiene sentido)\b/;
const POSITIVO =
  /\b(gracias|perfecto|genial|excelente|correcto|exacto|asi es|muy bien|buena respuesta|me sirvio)\b/;

function nuevoEstado() {
  return { puntos: {}, fallos: [], ejemplos: [], totales: { aciertos: 0, fallos: 0 } };
}

const guardado = leer(CLAVE, null);
let estado = guardado ? { ...nuevoEstado(), ...guardado } : nuevoEstado();
let previo = null;

const limitar = (valor, min, max) => Math.max(min, Math.min(max, valor));
const guardarEstado = () => guardar(CLAVE, estado);

function similitud(a, b) {
  const A = new Set(tokenizar(a));
  const B = new Set(tokenizar(b));
  if (A.size === 0 || B.size === 0) return 0;
  let comunes = 0;
  for (const t of A) if (B.has(t)) comunes++;
  return comunes / (A.size + B.size - comunes);
}

function aplicar(tipo, p) {
  const campo = tipo === "acierto" ? "aciertos" : "fallos";
  estado.totales[campo]++;

  const clave = p.meta.clave;
  if (clave) {
    const delta = tipo === "acierto" ? 1 : -1;
    estado.puntos[clave] = limitar((estado.puntos[clave] || 0) + delta, -8, 8);
  }

  if (tipo === "fallo") {
    estado.fallos.push({
      texto: p.usuario,
      origen: p.meta.origen,
      fecha: new Date().toISOString().slice(0, 10)
    });
    estado.fallos = estado.fallos.slice(-100);
  } else if (p.meta.intencion && !estado.ejemplos.some((e) => e.texto === p.usuario)) {
    estado.ejemplos.push({ texto: p.usuario, intencion: p.meta.intencion });
    estado.ejemplos = estado.ejemplos.slice(-200);
  }

  guardarEstado();
}

export const observador = {
  evaluar(texto) {
    if (!previo || !previo.meta.evaluable) return;
    const norm = normalizar(texto).trim();
    let tipo = null;
    if (NEGATIVO.test(norm)) tipo = "fallo";
    else if (POSITIVO.test(norm)) tipo = "acierto";
    else if (similitud(texto, previo.usuario) >= 0.6) tipo = "fallo";
    if (tipo) aplicar(tipo, previo);
  },

  registrar(usuario, respuesta, meta) {
    previo = { usuario, respuesta, meta: meta || {} };
  },

  ajustar(resultados) {
    return resultados
      .map((r) => {
        const puntos = limitar(estado.puntos[r.entrada.pregunta] || 0, -4, 4);
        return { ...r, ajustado: r.puntaje + 0.05 * puntos };
      })
      .sort((a, b) => b.ajustado - a.ajustado);
  },

  resumen(cantidadAprendida) {
    const t = estado.totales;
    const ultimos = estado.fallos.slice(-3).map((f) => "«" + f.texto + "»");
    return (
      "Esto es lo que he observado:\n" +
      "- Respuestas que te sirvieron: " + t.aciertos + "\n" +
      "- Respuestas que fallaron: " + t.fallos + "\n" +
      "- Cosas que he guardado: " + cantidadAprendida + "\n" +
      "- Ejemplos confirmados para entrenarme: " + estado.ejemplos.length +
      (ultimos.length ? "\n- Últimos fallos: " + ultimos.join(", ") : "")
    );
  },

  datos() {
    return JSON.parse(JSON.stringify(estado));
  },

  reiniciar() {
    estado = nuevoEstado();
    previo = null;
    borrar(CLAVE);
  }
};
