import { respuestas } from "./datos.js";
import { contexto } from "./contexto.js";
import { normalizar, tokenizar } from "./tokenizador.js";
import { extraerPalabra, definir } from "./diccionario.js";
import { esConsultaInformativa, buscarEnWikipedia } from "./wikipedia.js";
import { observador } from "./observador.js";

const UMBRAL_MEMORIA = 0.2;
const UMBRAL_INTENCION = 0.7;

const elegir = (lista) => lista[Math.floor(Math.random() * lista.length)];
const cancelar = ["cancelar", "no", "olvidalo", "nada", "omitir"];
const salida = (texto, meta = {}) => ({ texto, meta });

export async function responder(texto, memoria) {
  const limpio = texto.trim();
  observador.evaluar(limpio);
  contexto.registrar("usuario", limpio);

  const { texto: respuesta, meta } = await decidir(limpio, memoria);

  contexto.registrar("ia", respuesta);
  observador.registrar(limpio, respuesta, meta);
  return respuesta;
}

async function decidir(texto, memoria) {
  const norm = normalizar(texto).trim();

  // 1. Está esperando que le enseñes una respuesta
  if (contexto.pendiente) {
    const pregunta = contexto.pendiente;
    contexto.pendiente = null;
    if (cancelar.includes(norm)) {
      return salida("Está bien, lo dejamos así.", { origen: "aprender" });
    }
    memoria.agregar({ pregunta, palabras: [], respuesta: texto });
    return salida("¡Gracias! Ya aprendí eso. Pregúntamelo otra vez para probar.", {
      origen: "aprender"
    });
  }

  // 2. Comandos
  if (norm.includes("olvida") && norm.includes("aprendido")) {
    memoria.olvidarAprendido();
    return salida("Listo, olvidé todo lo que me enseñaste.", { origen: "comando" });
  }
  if (norm.includes("olvida") && norm.includes("observado")) {
    observador.reiniciar();
    return salida("Listo, reinicié lo que había observado.", { origen: "comando" });
  }
  if (norm.includes("que has observado") || norm.includes("que has aprendido")) {
    return salida(observador.resumen(memoria.cantidadAprendida()), { origen: "comando" });
  }

  // 3. Nombre del usuario (solo durante esta sesión)
  const coincidencia = texto.match(/(?:me llamo|mi nombre es)\s+([\p{L}]+)/iu);
  if (coincidencia) {
    const palabra = coincidencia[1];
    contexto.nombre = palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase();
    return salida("Mucho gusto, " + contexto.nombre + ".", { origen: "nombre" });
  }
  if (norm.includes("como me llamo") || norm.includes("cual es mi nombre")) {
    return salida(
      contexto.nombre
        ? "Te llamas " + contexto.nombre + "."
        : "Todavía no me has dicho tu nombre. Dime: me llamo...",
      { origen: "nombre" }
    );
  }

  // 4. Diccionario
  const palabraBuscada = extraerPalabra(texto);
  if (palabraBuscada) {
    return salida(await definir(palabraBuscada), { origen: "diccionario", evaluable: true });
  }

  // 5. Conocimiento propio, ajustado por lo que ha observado
  const candidatos = observador.ajustar(memoria.buscar(texto, 3));
  const mejor = candidatos[0];
  if (mejor && mejor.ajustado >= UMBRAL_MEMORIA) {
    return salida(mejor.entrada.respuesta, {
      origen: "memoria",
      evaluable: true,
      clave: mejor.entrada.pregunta
    });
  }

  // 6. Intención con la red neuronal
  if (memoria.clasificador) {
    const { intencion, confianza } = memoria.clasificador.clasificar(texto);
    if (intencion && confianza >= UMBRAL_INTENCION) {
      const respuesta =
        intencion === "saludo" && contexto.nombre
          ? "¡Hola, " + contexto.nombre + "! ¿Cómo te va?"
          : elegir(respuestas[intencion]);
      return salida(respuesta, { origen: "intencion", evaluable: true, intencion, confianza });
    }
  }

  // 6.5 Wikipedia, y se guarda sola lo que encuentra
  if (esConsultaInformativa(texto)) {
    const wiki = await buscarEnWikipedia(texto);
    if (wiki) {
      if (wiki.startsWith("Según Wikipedia")) {
        memoria.agregar({ pregunta: texto, palabras: [], respuesta: wiki });
      }
      return salida(wiki, { origen: "wikipedia", evaluable: true, clave: texto });
    }
  }

  // 7. No sabe: pide que le enseñes
  if (tokenizar(texto).length === 0) {
    return salida("No te entendí bien. ¿Puedes escribirlo de otra forma?", {
      origen: "desconocido"
    });
  }

  contexto.pendiente = texto;
  return salida(
    "Todavía no sé responder eso. ¿Qué debería contestar? Escríbelo y lo aprendo (o escribe «cancelar»).",
    { origen: "desconocido" }
  );
      }
