import { Red } from "./cerebro.js";
import { entrenar } from "./entrenar.js";
import { xor } from "./datos.js";

const salida = document.getElementById("salida");
const escribir = t => { salida.textContent += "\n" + t; };

let red = new Red([2, 8, 8, 1], { activacion: "tanh", tasa: 0.1 });

document.getElementById("btnEntrenar").onclick = () => {
  salida.textContent = "Entrenando...";
  setTimeout(() => {
    entrenar(red, xor, 5000, (e, err) =>
      escribir("Época " + e + " | error " + err.toFixed(5)));
    escribir("Listo.");
  }, 50);
};

document.getElementById("btnProbar").onclick = () => {
  const a = Number(document.getElementById("entradaA").value);
  const b = Number(document.getElementById("entradaB").value);
  const r = red.predecir([a, b])[0];
  escribir("[" + a + ", " + b + "] -> " + r.toFixed(3) + " (" + Math.round(r) + ")");
};

document.getElementById("btnGuardar").onclick = () => {
  localStorage.setItem("cerebro", red.guardar());
  escribir("Cerebro guardado en el navegador.");
};

const guardado = localStorage.getItem("cerebro");
if (guardado) {
  red = Red.cargar(guardado);
  escribir("Cerebro cargado.");
}
