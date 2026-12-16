import { personalidad } from "./personalidad.js";
import { respuestas } from "./datos.js";

const UMBRAL_MEMORIA = 0.2;
const UMBRAL_INTENCION = 0.7;

export async function responder(texto, memoria) {
  const resultados = memoria.buscar(texto, 1);
  if (resultados.length > 0 && resultados[0].puntaje >= UMBRAL_MEMORIA) {
    return resultados[0].entrada.respuesta;
  }

  if (memoria.clasificador) {
    const { intencion, confianza } = memoria.clasificador.clasificar(texto);
    if (intencion && confianza >= UMBRAL_INTENCION) {
      const opciones = respuestas[intencion];
      return opciones[Math.floor(Math.random() * opciones.length)];
    }
  }

  return personalidad.noSabe;
}
