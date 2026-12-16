// src/main.js
import { personalidad } from "./personalidad.js";
import { iniciarMemoria } from "./memoria.js";
import { responder } from "./chat.js";

const $mensajes = document.getElementById("mensajes");
const $formulario = document.getElementById("formulario");
const $entrada = document.getElementById("entrada");
const $enviar = document.getElementById("enviar");
const $estado = document.getElementById("estado");
const $nombre = document.getElementById("nombre");

let memoria = null;

function agregarMensaje(texto, tipo) {
  const div = document.createElement("div");
  div.className = "msg " + tipo;
  div.textContent = texto;
  $mensajes.appendChild(div);
  $mensajes.scrollTop = $mensajes.scrollHeight;
  return div;
}

function bloquear(valor) {
  $entrada.disabled = valor;
  $enviar.disabled = valor;
}

async function iniciar() {
  $nombre.textContent = personalidad.nombre;
  bloquear(true);
  try {
    memoria = await iniciarMemoria("conocimiento.json");
    $estado.textContent = "Lista";
    agregarMensaje(personalidad.saludo, "ia");
    bloquear(false);
    $entrada.focus();
  } catch (error) {
    console.error(error);
    $estado.textContent = "Error";
    agregarMensaje("No pude cargar mi conocimiento: " + error.message, "ia");
  }
}

$formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const texto = $entrada.value.trim();
  if (!texto || !memoria) return;

  agregarMensaje(texto, "usuario");
  $entrada.value = "";
  bloquear(true);

  const burbuja = agregarMensaje("...", "ia");
  try {
    burbuja.textContent = await responder(texto, memoria);
  } catch (error) {
    console.error(error);
    burbuja.textContent = "Algo salió mal: " + error.message;
  }

  bloquear(false);
  $entrada.focus();
});

iniciar();
