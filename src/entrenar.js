import { Cerebro } from "./cerebro.js";
import { tokenizar } from "./tokenizador.js";
import { ejemplos } from "./datos.js";

const pausa = () => new Promise((r) => setTimeout(r, 0));

export async function entrenarClasificador({ epocas = 400, alProgreso } = {}) {
  const vocabulario = [...new Set(ejemplos.flatMap((e) => tokenizar(e.texto)))];
  const intenciones = [...new Set(ejemplos.map((e) => e.intencion))];

  const vectorizar = (texto) => {
    const tokens = new Set(tokenizar(texto));
    return vocabulario.map((p) => (tokens.has(p) ? 1 : 0));
  };

  const datos = ejemplos.map((e) => ({
    entrada: vectorizar(e.texto),
    salida: intenciones.map((i) => (i === e.intencion ? 1 : 0))
  }));

  const cerebro = new Cerebro([vocabulario.length, 16, intenciones.length], {
    tasa: 0.1,
    salida: "softmax"
  });

  const lote = 20;
  for (let hecho = 0; hecho < epocas; hecho += lote) {
    cerebro.entrenar(datos, { epocas: lote });
    if (alProgreso) alProgreso(Math.min(hecho + lote, epocas) / epocas);
    await pausa();
  }

  return {
    cerebro,
    clasificar(texto) {
      const vector = vectorizar(texto);
      if (!vector.some((v) => v === 1)) return { intencion: null, confianza: 0 };
      const salida = cerebro.predecir(vector);
      let mejor = 0;
      for (let i = 1; i < salida.length; i++) if (salida[i] > salida[mejor]) mejor = i;
      return { intencion: intenciones[mejor], confianza: salida[mejor] };
    }
  };
}
