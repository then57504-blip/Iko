import { observador } from "./observador.js";

function descargar(nombre, contenido) {
  const blob = new Blob([JSON.stringify(contenido, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportarAprendizaje(memoria) {
  const entradas = memoria.todas();
  descargar("conocimiento.json", entradas);
  await new Promise((r) => setTimeout(r, 500));
  descargar("observacion.json", observador.datos());
  return { entradas: entradas.length };
}
