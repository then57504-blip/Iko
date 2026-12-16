import { tokenizar } from "./tokenizador.js";
import { leer, guardar, borrar } from "./almacen.js";

const CLAVE = "nana_aprendido";

function indexar(entradas) {
  const documentos = entradas.map((e) =>
    tokenizar([e.pregunta, ...(e.palabras || [])].join(" "))
  );

  const df = new Map();
  for (const tokens of documentos) {
    for (const t of new Set(tokens)) df.set(t, (df.get(t) || 0) + 1);
  }

  const N = documentos.length;
  const idf = new Map();
  for (const [t, n] of df) idf.set(t, Math.log((N + 1) / (n + 1)) + 1);

  function vectorizar(tokens) {
    const v = new Map();
    for (const t of tokens) {
      if (!idf.has(t)) continue;
      v.set(t, (v.get(t) || 0) + 1);
    }
    let norma = 0;
    for (const [t, tf] of v) {
      const peso = tf * idf.get(t);
      v.set(t, peso);
      norma += peso * peso;
    }
    return { v, norma: Math.sqrt(norma) };
  }

  const vectores = documentos.map(vectorizar);

  function similitud(a, b) {
    if (a.norma === 0 || b.norma === 0) return 0;
    let punto = 0;
    for (const [t, peso] of a.v) {
      if (b.v.has(t)) punto += peso * b.v.get(t);
    }
    return punto / (a.norma * b.norma);
  }

  return {
    buscar(texto, k = 3) {
      const consulta = vectorizar(tokenizar(texto));
      return vectores
        .map((vec, i) => ({ entrada: entradas[i], puntaje: similitud(consulta, vec) }))
        .filter((r) => r.puntaje > 0)
        .sort((x, y) => y.puntaje - x.puntaje)
        .slice(0, k);
    }
  };
}

export async function iniciarMemoria(ruta) {
  const respuesta = await fetch(ruta);
  if (!respuesta.ok) throw new Error("No se pudo leer " + ruta);
  const base = await respuesta.json();

  let aprendido = leer(CLAVE, []);
  let indice = indexar([...base, ...aprendido]);

  return {
    buscar: (texto, k) => indice.buscar(texto, k),

    agregar(entrada) {
      aprendido.push(entrada);
      guardar(CLAVE, aprendido);
      indice = indexar([...base, ...aprendido]);
    },

    olvidarAprendido() {
      aprendido = [];
      borrar(CLAVE);
      indice = indexar(base);
    },

    cantidadAprendida: () => aprendido.length
  };
}
