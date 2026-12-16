// src/cerebro.js
const VERSION = 1;

function aleatorio(limite) {
  return (Math.random() * 2 - 1) * limite;
}

function softmax(v) {
  const max = Math.max(...v);
  const exp = v.map((x) => Math.exp(x - max));
  const suma = exp.reduce((a, b) => a + b, 0);
  return exp.map((x) => x / suma);
}

function sigmoide(x) {
  return 1 / (1 + Math.exp(-x));
}

export class Cerebro {
  constructor(capas, opciones = {}) {
    this.capas = capas;
    this.tasa = opciones.tasa ?? 0.1;
    this.salida = opciones.salida ?? "sigmoide";
    this.pesos = [];
    this.sesgos = [];

    for (let l = 1; l < capas.length; l++) {
      const entradas = capas[l - 1];
      const neuronas = capas[l];
      const limite = Math.sqrt(6 / (entradas + neuronas));
      this.pesos.push(
        Array.from({ length: neuronas }, () =>
          Array.from({ length: entradas }, () => aleatorio(limite))
        )
      );
      this.sesgos.push(new Array(neuronas).fill(0));
    }
  }

  avanzar(entrada) {
    const activaciones = [entrada];
    let actual = entrada;
    const ultima = this.pesos.length - 1;

    for (let l = 0; l <= ultima; l++) {
      const z = this.pesos[l].map((fila, j) => {
        let suma = this.sesgos[l][j];
        for (let i = 0; i < fila.length; i++) suma += fila[i] * actual[i];
        return suma;
      });

      if (l < ultima) {
        actual = z.map(Math.tanh);
      } else {
        actual = this.salida === "softmax" ? softmax(z) : z.map(sigmoide);
      }
      activaciones.push(actual);
    }
    return activaciones;
  }

  predecir(entrada) {
    const activaciones = this.avanzar(entrada);
    return activaciones[activaciones.length - 1];
  }

  entrenarPaso(entrada, objetivo) {
    const activaciones = this.avanzar(entrada);
    const ultima = this.pesos.length - 1;
    const salida = activaciones[ultima + 1];

    let delta = salida.map((o, j) => o - objetivo[j]);
    let error = 0;
    for (let j = 0; j < salida.length; j++) {
      const p = Math.min(Math.max(salida[j], 1e-9), 1 - 1e-9);
      error -= objetivo[j] * Math.log(p) + (1 - objetivo[j]) * Math.log(1 - p);
    }

    for (let l = ultima; l >= 0; l--) {
      const previa = activaciones[l];
      let deltaPrevio = null;

      if (l > 0) {
        deltaPrevio = new Array(previa.length).fill(0);
        for (let j = 0; j < delta.length; j++) {
          for (let i = 0; i < previa.length; i++) {
            deltaPrevio[i] += this.pesos[l][j][i] * delta[j];
          }
        }
        for (let i = 0; i < previa.length; i++) {
          deltaPrevio[i] *= 1 - previa[i] * previa[i];
        }
      }

      for (let j = 0; j < delta.length; j++) {
        for (let i = 0; i < previa.length; i++) {
          this.pesos[l][j][i] -= this.tasa * delta[j] * previa[i];
        }
        this.sesgos[l][j] -= this.tasa * delta[j];
      }
      delta = deltaPrevio;
    }
    return error;
  }

  entrenar(datos, { epocas = 1000, alTerminarEpoca } = {}) {
    const orden = datos.map((_, i) => i);
    for (let e = 1; e <= epocas; e++) {
      for (let i = orden.length - 1; i > 0; i--) {
        const k = Math.floor(Math.random() * (i + 1));
        [orden[i], orden[k]] = [orden[k], orden[i]];
      }
      let total = 0;
      for (const i of orden) {
        total += this.entrenarPaso(datos[i].entrada, datos[i].salida);
      }
      if (alTerminarEpoca) alTerminarEpoca(e, total / datos.length);
    }
  }

  guardar() {
    return {
      version: VERSION,
      capas: this.capas,
      tasa: this.tasa,
      salida: this.salida,
      pesos: this.pesos,
      sesgos: this.sesgos
    };
  }

  static cargar(objeto) {
    if (objeto.version !== VERSION) {
      throw new Error("Versión de cerebro no compatible: " + objeto.version);
    }
    const cerebro = new Cerebro(objeto.capas, {
      tasa: objeto.tasa,
      salida: objeto.salida
    });
    cerebro.pesos = objeto.pesos;
    cerebro.sesgos = objeto.sesgos;
    return cerebro;
  }
}
