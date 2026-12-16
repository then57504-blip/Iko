const palabrasVacias = new Set([
  "el","la","los","las","un","una","unos","unas","de","del","al","a","en","y","o",
  "que","es","son","se","me","te","mi","tu","su","por","para","con","lo","como",
  "qu","cual","quien","eres","soy","hay","esta","este"
]);

export function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ");
}

export function tokenizar(texto) {
  return normalizar(texto)
    .split(/\s+/)
    .filter((p) => p.length > 1 && !palabrasVacias.has(p))
    .map((p) => (p.length > 4 && p.endsWith("s") ? p.slice(0, -1) : p));
}
