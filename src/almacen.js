export function leer(clave, defecto) {
  try {
    const valor = localStorage.getItem(clave);
    return valor === null ? defecto : JSON.parse(valor);
  } catch {
    return defecto;
  }
}

export function guardar(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

export function borrar(clave) {
  try {
    localStorage.removeItem(clave);
  } catch {}
}
