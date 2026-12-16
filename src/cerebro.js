const activaciones = {
  sigmoide: { f: x => 1 / (1 + Math.exp(-x)), d: y => y * (1 - y) },
  tanh:     { f: x => Math.tanh(x),           d: y => 1 - y * y },
  relu:     { f: x => Math.max(0, x),         d: y => (y > 0 ? 1 : 0) }
};

export class Red {
  constructor(tamanos, opciones = {}) {
    this.tamanos = tamanos;
    this.act = opciones.activacion || "tanh";
    this.tasa = opciones.tasa || 0.1;
    this.pesos = [];
    this.sesgos = [];
    for (let i = 1; i < tamanos.length; i++) {
      const escala = Math.sqrt(2 / tamanos[i - 1]);
      this.pesos.push(Array.from({ length: tamanos[i] }, () =>
        Array.from({ length: tamanos[i - 1] }, () => (Math.random() * 2 - 1) * escala)));
      this.sesgos.push(new Array(tamanos[i]).fill(0));
    }
  }

  _activar(capa) {
    return capa === this.pesos.length - 1 ? activaciones.sigmoide : activaciones[this.act];
  }

  adelante(entrada) {
    const salidas = [entrada];
    let actual = entrada;
    for (let c = 0; c < this.pesos.length; c++) {
      const a = this._activar(c);
      actual = this.pesos[c].map((fila, j) =>
        a.f(fila.reduce((s, w, k) => s + w * actual[k], this.sesgos[c][j])));
      salidas.push(actual);
    }
    return salidas;
  }

  predecir(entrada) {
    const s = this.adelante(entrada);
    return s[s.length - 1];
  }

  entrenarUno(entrada, objetivo) {
    const salidas = this.adelante(entrada);
    const ult = this.pesos.length - 1;
    let deltas = salidas[ult + 1].map((y, j) =>
      (y - objetivo[j]) * this._activar(ult).d(y));

    for (let c = ult; c >= 0; c--) {
      const previo = salidas[c];
      let deltasPrevios = null;
      if (c > 0) {
        const a = this._activar(c - 1);
        deltasPrevios = previo.map((y, k) =>
          this.pesos[c].reduce((s, fila, j) => s + fila[k] * deltas[j], 0) * a.d(y));
      }
      for (let j = 0; j < this.pesos[c].length; j++) {
        for (let k = 0; k < previo.length; k++) {
          this.pesos[c][j][k] -= this.tasa * deltas[j] * previo[k];
        }
        this.sesgos[c][j] -= this.tasa * deltas[j];
      }
      deltas = deltasPrevios;
    }
    return salidas[ult + 1].reduce((s, y, j) => s + (y - objetivo[j]) ** 2, 0);
  }

  guardar() {
    return JSON.stringify({ tamanos: this.tamanos, act: this.act,
      tasa: this.tasa, pesos: this.pesos, sesgos: this.sesgos });
  }

  static cargar(texto) {
    const d = JSON.parse(texto);
    const r = new Red(d.tamanos, { activacion: d.act, tasa: d.tasa });
    r.pesos = d.pesos;
    r.sesgos = d.sesgos;
    return r;
  }
  }
