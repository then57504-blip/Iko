try {
  localStorage.removeItem("nana_contexto");
} catch {}

export const contexto = {
  nombre: null,
  historial: [],
  pendiente: null,

  registrar(rol, texto) {
    this.historial.push({ rol, texto });
    if (this.historial.length > 20) this.historial.shift();
  }
};
