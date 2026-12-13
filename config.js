// =====================================================================
//  DATOS DEL NEGOCIO (para un cliente nuevo, cambiar SOLO este archivo)
//  La inteligencia artificial responde usando solo los datos de acá.
//  Clave de Gemini: se carga solo en Netlify (variable GEMINI_API_KEY).
// =====================================================================

const CONFIG = {
  // Página de presentación
  nombre: "Barbería El Filo",
  rubro: "barbería",
  subtitulo: "Cortes y barba con estilo",
  descripcion: "Barbería El Filo: cortes y barba con estilo. Consulta servicios, horarios y reserva tu turno.",

  // Colores: principal (fondo), acento (botones y detalles) y texto
  colores: {
    principal: "#0d0d0d",
    acento: "#c9a227",
    texto: "#ffffff"
  },

  // WhatsApp: número de ejemplo (se usa sin espacios ni signos)
  whatsappNumero: "+00 000 000 000",

  // Chatbot
  saludo: "Hola, soy el asistente de Barbería El Filo. ¿En qué te puedo ayudar?",
  // Si la inteligencia artificial falla o se pasa del límite gratis:
  sinRespuesta: "Ahora no puedo responder, elige una de estas opciones.",
  // Máximo de caracteres por mensaje del cliente
  maximoCaracteres: 300,
  // Cuántos mensajes de la charla recuerda
  memoria: 10,

  // Botones de opciones, en orden.
  //  - respuesta: lo que contesta el chatbot al tocar el botón. La inteligencia artificial
  //    también usa estas respuestas como la información del negocio.
  //  - palabras: solo se usan si la inteligencia artificial falla. Si el mensaje escrito contiene
  //    alguna, responde esta opción (sin importar tildes ni mayúsculas).
  //  - whatsapp: mensaje para WhatsApp. Con "respuesta" se muestra un botón; sin "respuesta" abre WhatsApp directo.
  //  - textoBotonWhatsapp: texto de ese botón.
  //  - ia: "reservar" o "persona". Marca qué botón de WhatsApp muestra la inteligencia artificial
  //    cuando el cliente quiere reservar o cuando no tiene el dato.
  opciones: [
    {
      titulo: "Servicios y precios",
      respuesta: "Corte de pelo $350.\nArreglo de barba $250.\nCorte y barba $500.",
      palabras: ["precio", "cuánto"]
    },
    {
      titulo: "Horarios",
      respuesta: "Atendemos de martes a sábado, de 10 a 20 horas.",
      palabras: ["horario", "abren"]
    },
    {
      titulo: "Ubicación",
      respuesta: "Estamos en Av. Ejemplo 1234.",
      palabras: ["dónde", "dirección"]
    },
    {
      titulo: "Reservar turno",
      respuesta: "Para reservar tu turno, escríbenos por WhatsApp y te confirmamos el horario.",
      whatsapp: "Hola, quiero reservar un turno.",
      textoBotonWhatsapp: "Abrir WhatsApp",
      palabras: ["turno", "reservar"],
      ia: "reservar"
    },
    {
      titulo: "Hablar con una persona",
      whatsapp: "Hola, quiero hacer una consulta.",
      ia: "persona"
    }
  ]
};

// Para que la función de Netlify (servidor) lea estos datos. No borrar.
if (typeof module !== "undefined" && module.exports) module.exports = CONFIG;
