export const ejemplos = [
  { texto: "hola", intencion: "saludo" },
  { texto: "buenas", intencion: "saludo" },
  { texto: "hey qué tal", intencion: "saludo" },
  { texto: "buenos días", intencion: "saludo" },
  { texto: "buenas tardes", intencion: "saludo" },
  { texto: "saludos amiga", intencion: "saludo" },

  { texto: "adiós", intencion: "despedida" },
  { texto: "chao", intencion: "despedida" },
  { texto: "hasta luego", intencion: "despedida" },
  { texto: "nos vemos mañana", intencion: "despedida" },
  { texto: "me voy bye", intencion: "despedida" },
  { texto: "hasta pronto", intencion: "despedida" },

  { texto: "gracias", intencion: "gracias" },
  { texto: "muchas gracias", intencion: "gracias" },
  { texto: "te lo agradezco", intencion: "gracias" },
  { texto: "gracias por tu ayuda", intencion: "gracias" },
  { texto: "genial gracias", intencion: "gracias" },
  { texto: "mil gracias", intencion: "gracias" },

  { texto: "cómo estás", intencion: "estado" },
  { texto: "qué tal estás", intencion: "estado" },
  { texto: "cómo te va", intencion: "estado" },
  { texto: "cómo te sientes hoy", intencion: "estado" },
  { texto: "todo bien contigo", intencion: "estado" },
  { texto: "cómo has estado", intencion: "estado" },

  { texto: "ayuda", intencion: "ayuda" },
  { texto: "necesito ayuda", intencion: "ayuda" },
  { texto: "qué puedes hacer", intencion: "ayuda" },
  { texto: "en qué me puedes ayudar", intencion: "ayuda" },
  { texto: "no sé qué preguntar", intencion: "ayuda" },
  { texto: "qué sabes hacer", intencion: "ayuda" }
];

export const respuestas = {
  saludo: ["¡Hola! ¿Cómo te va?", "¡Hey! Qué gusto verte por aquí.", "¡Buenas! ¿En qué te ayudo?"],
  despedida: ["¡Hasta pronto!", "Cuídate, aquí estaré.", "¡Nos vemos!"],
  gracias: ["¡De nada!", "Con gusto.", "Para eso estoy."],
  estado: ["Estoy bien, gracias por preguntar. ¿Y tú?", "Todo en orden por aquí. ¿Y tú cómo estás?"],
  ayuda: [
    "Puedo responder lo que hay en mi conocimiento, como quién soy, cómo funciono y cómo actualizarme. Pregúntame algo.",
    "Pregúntame sobre mí, cómo funciono o cómo enseñarme cosas nuevas."
  ]
};
