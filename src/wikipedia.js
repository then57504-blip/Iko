import { tokenizar, normalizar } from "./tokenizador.js";

const API = "https://es.wikipedia.org/w/api.php";
const RESUMEN = "https://es.wikipedia.org/api/rest_v1/page/summary/";
const cache = new Map();

export function esConsultaInformativa(texto) {
  return /^\s*¿?\s*(?:qu[eé]|qui[eé]n|qui[eé]nes|cu[aá]l|cu[aá]les|d[oó]nde|cu[aá]ndo|c[oó]mo|por\s+qu[eé])\b|cu[eé]ntame|h[aá]blame|dime\s+(?:algo\s+)?sobre|inf[oó]rmame|busca|investiga/i.test(
    texto
  );
}

export function limpiarConsulta(texto) {
  return texto
    .toLowerCase()
    .replace(/[¿?¡!.,;:"«»“”]/g, " ")
    .replace(
      /^\s*(?:(?:cu[eé]ntame|h[aá]blame|dime|expl[ií]came|inf[oó]rmame|busca|investiga)(?:\s+(?:algo|todo))?(?:\s+(?:sobre|de|acerca\s+de))?|qu[eé]\s+(?:es|son|fue|fueron)|qui[eé]nes?\s+(?:es|son|fue|fueron)|cu[aá]l\s+es|d[oó]nde\s+(?:est[aá]|queda)|cu[aá]ndo\s+(?:fue|naci[oó]|muri[oó]))\s+/,
      ""
    )
    .replace(/^(?:el|la|los|las|un|una)\s+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function recortar(texto, max = 600) {
  if (texto.length <= max) return texto;
  const corte = texto.lastIndexOf(". ", max);
  return corte > 200 ? texto.slice(0, corte + 1) : texto.slice(0, max) + "...";
}

export async function buscarEnWikipedia(texto) {
  const consulta = limpiarConsulta(texto);
  if (consulta.length < 2) return null;
  if (cache.has(consulta)) return cache.get(consulta);

  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), 8000);

  try {
    const urlBusqueda =
      API +
      "?action=query&list=search&srlimit=1&format=json&origin=*&srsearch=" +
      encodeURIComponent(consulta);
    const r1 = await fetch(urlBusqueda, { signal: control.signal });
    if (!r1.ok) return null;
    const d1 = await r1.json();
    const resultado = d1.query && d1.query.search && d1.query.search[0];
    if (!resultado) return null;

    const tokens = tokenizar(consulta).filter((t) => t.length > 3);
    const base = normalizar(resultado.title + " " + (resultado.snippet || ""));
    if (tokens.length > 0 && !tokens.some((t) => base.includes(t))) return null;

    const titulo = resultado.title.replace(/ /g, "_");
    const r2 = await fetch(RESUMEN + encodeURIComponent(titulo), {
      signal: control.signal
    });
    if (!r2.ok) return null;
    const resumen = await r2.json();

    let respuesta;
    if (resumen.type === "disambiguation") {
      respuesta =
        "«" + resumen.title + "» puede referirse a varias cosas. ¿Puedes ser más específico?";
    } else if (resumen.extract) {
      const enlace =
        resumen.content_urls && resumen.content_urls.desktop
          ? resumen.content_urls.desktop.page
          : "";
      respuesta =
        "Según Wikipedia, «" + resumen.title + "»:\n" +
        recortar(resumen.extract) +
        "\n\nFuente: Wikipedia (CC BY-SA)" +
        (enlace ? " - " + enlace : "");
    } else {
      return null;
    }

    cache.set(consulta, respuesta);
    return respuesta;
  } catch (error) {
    console.error(error);
    return null;
  } finally {
    clearTimeout(temporizador);
  }
    }
