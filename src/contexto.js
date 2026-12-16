import { leer, guardar } from "./almacen.js";

const CLAVE = "nana_contexto";
const guardado = leer(CLAVE, {});

export const contexto = {
  _nombre: guardado.nombre || null,
  historial: [],
  pendiente: null,

  get nombre() {
    return this._nombre;
  },
  set nombre(valor) {
    this._nombre = valor;
    guardar(CLAVE, { nombre: valor });
  },

  registrar(rol, texto) {
    this.historial.push({ rol, texto });
    if (this.historial.length > 20) this.historial.shift();
  }
};
