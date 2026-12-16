const BASE = "https://es.wiktionary.org/api/rest_v1/page/definition/";
const cache = new Map();

export function extraerPalabra(texto) {
  const m = texto.match(
    /(?:qu[eé]\s+significa(?:n)?|qu[eé]\s+quiere\s+decir|defin(?:e|ir)|definici[oó]n\s+de|significado\s+de)\s+(?:la\s+palabra\s+|el\s+t[eé]rmino\s+)?(?:(?:el|la|los|las|un|una)\s+)?["«“]?([\p{L}-]+)/iu
  );
  return m ? m[1].toLowerCase() : null;
}

function limpiarHtml(html) {
  const doc = new DOMParser().parseFromString(html || "", "text/html");
  const texto = doc.body.textContent.replace(/\s+/g, " ").trim();
  return texto.length > 220 ? texto.slice(0, 217) + "..." : texto;
}

export async function definir(palabra) {
  if (cache.has(palabra)) return cache.get(palabra);

  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), 8000);

  try {
    const respuesta = await fetch(BASE + encodeURIComponent(palabra), {
      signal: control.signal
    });
    if (respuesta.status === 404) {
      return "No encontré «" + palabra + "» en el diccionario.";
    }
    if (!respuesta.ok) throw new Error("HTTP " + respuesta.status);

    const datos = await respuesta.json();
    const grupos = datos.es || [];
    if (grupos.length === 0) {
      return "No encontré «" + palabra + "» como palabra en español.";
    }

    const bloques = [];
    for (const grupo of grupos.slice(0, 2)) {
      const defs = (grupo.definitions || [])
        .map((d) => limpiarHtml(d.definition))
        .filter((d) => d.length > 0)
        .slice(0, 3);
      if (defs.length === 0) continue;
      const lineas = defs.map((d, i) => (i + 1) + ". " + d);
      bloques.push("(" + grupo.partOfSpeech + ")\n" + lineas.join("\n"));
    }

    if (bloques.length === 0) {
      return "Encontré «" + palabra + "», pero sin definiciones disponibles.";
    }

    const resultado =
      "«" + palabra + "»\n" + bloques.join("\n\n") + "\n\nFuente: Wiktionary (CC BY-SA)";
    cache.set(palabra, resultado);
    return resultado;
  } catch (error) {
    console.error(error);
    return "No pude consultar el diccionario ahora. Revisa tu conexión e inténtalo de nuevo.";
  } finally {
    clearTimeout(temporizador);
  }
      }
