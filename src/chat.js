// src/chat.js
import { respuestas } from "./datos.js";
import { contexto } from "./contexto.js";
import { normalizar, tokenizar } from "./tokenizador.js";
import { extraerPalabra, definir } from "./diccionario.js";
import { esConsultaInformativa, buscarEnWikipedia } from "./wikipedia.js";

const UMBRAL_MEMORIA = 0.2;
const UMBRAL_INTENCION = 0.7;

const elegir = (lista) => lista[Math.floor(Math.random() * lista.length)];
const cancelar = ["cancelar", "no", "olvidalo", "nada", "omitir"];

export async function responder(texto, memoria) {
  const limpio = texto.trim();
  contexto.registrar("usuario", limpio);
  const respuesta = await decidir(limpio, memoria);
  contexto.registrar("ia", respuesta);
  return respuesta;
}

async function decidir(texto, memoria) {
  const norm = normalizar(texto).trim();

  // 1. Está esperando que le enseñes una respuesta
  if (contexto.pendiente) {
    const pregunta = contexto.pendiente;
    contexto.pendiente = null;
    if (cancelar.includes(norm)) return "Está bien, lo dejamos así.";
    memoria.agregar({ pregunta, palabras: [], respuesta: texto });
    return "¡Gracias! Ya aprendí eso. Pregúntamelo otra vez para probar.";
  }

  // 2. Comando para borrar lo aprendido
  if (norm.includes("olvida") && norm.includes("aprendido")) {
    memoria.olvidarAprendido();
    return "Listo, olvidé todo lo que me enseñaste.";
  }

  // 3. Recordar el nombre del usuario
  const coincidencia = texto.match(/(?:me llamo|mi nombre es)\s+([\p{L}]+)/iu);
  if (coincidencia) {
    const palabra = coincidencia[1];
    contexto.nombre = palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase();
    return "Mucho gusto, " + contexto.nombre + ". Lo voy a recordar.";
  }

  if (norm.includes("como me llamo") || norm.includes("cual es mi nombre")) {
    return contexto.nombre
      ? "Te llamas " + contexto.nombre + "."
      : "Todavía no me has dicho tu nombre. Dime: me llamo...";
  }

  // 4. Preguntas de diccionario
  const palabraBuscada = extraerPalabra(texto);
  if (palabraBuscada) return await definir(palabraBuscada);

  // 5. Buscar en el conocimiento
  const resultados = memoria.buscar(texto, 1);
  if (resultados.length > 0 && resultados[0].puntaje >= UMBRAL_MEMORIA) {
    return resultados[0].entrada.respuesta;
  }

  // 6. Clasificar la intención con la red neuronal
  if (memoria.clasificador) {
    const { intencion, confianza } = memoria.clasificador.clasificar(texto);
    if (intencion && confianza >= UMBRAL_INTENCION) {
      if (intencion === "saludo" && contexto.nombre) {
        return "¡Hola, " + contexto.nombre + "! ¿Cómo te va?";
      }
      return elegir(respuestas[intencion]);
    }
  }

  // 6.5 Buscar en Wikipedia si parece una pregunta de información
  if (esConsultaInformativa(texto)) {
    const wiki = await buscarEnWikipedia(texto);
    if (wiki) return wiki;
  }

  // 7. No sabe: pide que le enseñes
  if (tokenizar(texto).length === 0) {
    return "No te entendí bien. ¿Puedes escribirlo de otra forma?";
  }

  contexto.pendiente = texto;
  return "Todavía no sé responder eso. ¿Qué debería contestar? Escríbelo y lo aprendo (o escribe «cancelar»).";
}
