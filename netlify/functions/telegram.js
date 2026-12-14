// =====================================================================
//  Función de Netlify: responde los mensajes del bot de Telegram.
//
//  - Usa EXACTAMENTE la misma lógica de Gemini que la página (chat.js):
//    mismo modelo, mismos datos de config.js y mismo estilo de respuesta.
//  - La clave del bot NO está en este archivo: se guarda en Netlify como
//    variable secreta TELEGRAM_BOT_TOKEN.
//  - Solo Telegram puede usar esta función: tiene que mandar la contraseña
//    secreta (secret_token) que se cargó al conectar el bot con
//    telegram-conectar.js. Esa contraseña sale de la clave del bot.
//  - Siempre le contesta "OK" a Telegram, aunque Gemini falle, para que
//    Telegram no repita los mensajes. Si Gemini falla, usa las palabras clave.
// =====================================================================
const crypto = require("crypto");
const CONFIG = require("../../config.js");
const chat = require("./chat.js");

// Netlify corta la función a los 10 segundos: si Gemini no responde a tiempo, se usa el respaldo.
const ESPERA_GEMINI = 7500; // milisegundos
const ESPERA_TELEGRAM = 1500; // milisegundos
const MAXIMO = CONFIG.maximoCaracteres || 300;

const SOLO_TEXTO = "Por ahora solo entiendo mensajes de texto. Escríbeme tu consulta y te ayudo.";

// Contraseña secreta para que solo Telegram use esta función (la misma que usa telegram-conectar.js).
function secretoDe(token) {
  return crypto.createHash("sha256").update("telegram-secreto:" + token).digest("hex");
}

function iguales(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function ok() {
  return { statusCode: 200, headers: { "Content-Type": "text/plain; charset=utf-8" }, body: "OK" };
}

function linkWhatsapp(texto) {
  const numero = CONFIG.whatsappNumero.replace(/\D/g, "");
  return "https://wa.me/" + numero + "?text=" + encodeURIComponent(texto);
}

function normalizar(texto) {
  return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

// Respaldo: solo si Gemini falla, buscar una palabra clave (igual que la página)
function buscarPorPalabras(texto) {
  const limpio = normalizar(texto);
  return CONFIG.opciones.find(function (o) {
    return o.respuesta && (o.palabras || []).some(function (p) { return limpio.includes(normalizar(p)); });
  });
}

// Botón de WhatsApp debajo del mensaje (para reservar o hablar con una persona)
function tecladoDe(titulo) {
  const opcion = CONFIG.opciones.find(function (o) { return o.titulo === titulo && o.whatsapp; });
  if (!opcion) return null;
  return { inline_keyboard: [[{ text: opcion.textoBotonWhatsapp || opcion.titulo, url: linkWhatsapp(opcion.whatsapp) }]] };
}

// Si Gemini falla: palabras clave; si ninguna coincide, el mensaje de error con los temas disponibles
function respaldo(texto) {
  const opcion = buscarPorPalabras(texto);
  if (opcion) return { texto: opcion.respuesta, teclado: tecladoDe(opcion.titulo) };
  const temas = CONFIG.opciones.filter(function (o) { return o.respuesta; }).map(function (o) { return "- " + o.titulo; });
  const persona = CONFIG.opciones.find(function (o) { return o.ia === "persona" && o.whatsapp; });
  return {
    texto: CONFIG.sinRespuesta + "\n" + temas.join("\n"),
    teclado: persona ? { inline_keyboard: [[{ text: persona.titulo, url: linkWhatsapp(persona.whatsapp) }]] } : null
  };
}

// Pregunta a Gemini con la misma función de la página (chat.js), con tiempo límite
async function preguntar(texto) {
  let reloj;
  const tiempo = new Promise(function (resolver) {
    reloj = setTimeout(function () { resolver(null); }, ESPERA_GEMINI);
  });
  try {
    const r = await Promise.race([
      chat.handler({ httpMethod: "POST", body: JSON.stringify({ mensaje: texto.slice(0, MAXIMO), historial: [] }) }),
      tiempo
    ]);
    if (!r) {
      console.error("Telegram: Gemini tardó demasiado, se usa el respaldo.");
      return null;
    }
    if (r.statusCode !== 200) return null;
    const datos = JSON.parse(r.body || "{}");
    if (!datos.respuesta) return null;
    return { texto: datos.respuesta, teclado: datos.boton ? tecladoDe(datos.boton) : null };
  } catch (e) {
    console.error("Telegram: error al preguntar a Gemini: " + ((e && e.message) || "desconocido"));
    return null;
  } finally {
    clearTimeout(reloj);
  }
}

async function enviar(token, chatId, texto, teclado) {
  const control = new AbortController();
  const reloj = setTimeout(function () { control.abort(); }, ESPERA_TELEGRAM);
  try {
    const cuerpo = { chat_id: chatId, text: texto };
    if (teclado) cuerpo.reply_markup = teclado;
    const r = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo),
      signal: control.signal
    });
    if (!r.ok) {
      const datos = await r.json().catch(function () { return {}; });
      console.error("Telegram no aceptó el mensaje: " + r.status + " " + String(datos.description || "").split(token).join("[clave oculta]"));
    }
  } catch (e) {
    console.error("Telegram: no se pudo enviar el mensaje (" + ((e && e.name) || "error") + ").");
  } finally {
    clearTimeout(reloj);
  }
}

exports.handler = async function (evento) {
  try {
    const token = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
    if (!token) {
      console.error("Falta la variable TELEGRAM_BOT_TOKEN en Netlify.");
      return ok();
    }
    if (evento.httpMethod !== "POST") return ok();

    // Solo Telegram conoce la contraseña secreta
    const cabeceras = evento.headers || {};
    const recibido = cabeceras["x-telegram-bot-api-secret-token"] || cabeceras["X-Telegram-Bot-Api-Secret-Token"] || "";
    if (!iguales(recibido, secretoDe(token))) {
      return { statusCode: 403, headers: { "Content-Type": "text/plain; charset=utf-8" }, body: "No autorizado" };
    }

    let datos;
    try {
      datos = JSON.parse(evento.body || "{}");
    } catch (e) {
      return ok();
    }

    const mensaje = datos.message;
    if (!mensaje || !mensaje.chat) return ok();
    const chatId = mensaje.chat.id;
    const texto = typeof mensaje.text === "string" ? mensaje.text.trim() : "";

    // Foto, audio, sticker u otra cosa que no es texto
    if (!texto) {
      await enviar(token, chatId, SOLO_TEXTO, null);
      return ok();
    }

    // /start: saludo de la barbería
    if (/^\/start(@\w+)?(\s|$)/i.test(texto)) {
      await enviar(token, chatId, CONFIG.saludo, null);
      return ok();
    }

    const contestacion = (await preguntar(texto)) || respaldo(texto);
    await enviar(token, chatId, contestacion.texto, contestacion.teclado);
    return ok();
  } catch (e) {
    console.error("Telegram: error inesperado: " + ((e && e.message) || "desconocido"));
    return ok();
  }
};
