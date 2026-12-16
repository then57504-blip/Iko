import { Cerebro } from "./cerebro.js";
import { tokenizar } from "./tokenizador.js";
import { ejemplos } from "./datos.js";
import { leer, guardar } from "./almacen.js";

const CLAVE = "nana_cerebro";
const pausa = () => new Promise((r) => setTimeout(r, 0));

function firmaDe(texto) {
  let h = 0;
  for (let i = 0; i < texto.length; i++) h = (h * 31 + texto.charCodeAt(i)) | 0;
  return String(h);
}

export async function entrenarClasificador({ epocas = 400, alProgreso } = {}) {
  const vocabulario = [...new Set(ejemplos.flatMap((e) => tokenizar(e.texto)))];
  const intenciones = [...new Set(ejemplos.map((e) => e.intencion))];
  const firma = firmaDe(JSON.stringify(ejemplos) + "|" + epocas);

  const vectorizar = (texto) => {
    const tokens = new Set(tokenizar(texto));
    return vocabulario.map((p) => (tokens.has(p) ? 1 : 0));
  };

  let cerebro = null;
  const guardado = leer(CLAVE, null);
  if (guardado && guardado.firma === firma) {
    try {
      cerebro = Cerebro.cargar(guardado.cerebro);
    } catch {
      cerebro = null;
    }
  }

  if (!cerebro) {
    const datos = ejemplos.map((e) => ({
      entrada: vectorizar(e.texto),
      salida: intenciones.map((i) => (i === e.intencion ? 1 : 0))
    }));

    cerebro = new Cerebro([vocabulario.length, 16, intenciones.length], {
      tasa: 0.1,
      salida: "softmax"
    });

    const lote = 20;
    for (let hecho = 0; hecho < epocas; hecho += lote) {
      cerebro.entrenar(datos, { epocas: lote });
      if (alProgreso) alProgreso(Math.min(hecho + lote, epocas) / epocas);
      await pausa();
    }
    guardar(CLAVE, { firma, cerebro: cerebro.guardar() });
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
