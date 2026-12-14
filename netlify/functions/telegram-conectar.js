// =====================================================================
//  Función de Netlify: conecta el bot de Telegram con esta página.
//
//  Se abre UNA vez en el navegador:  https://<tu-sitio>.netlify.app/conectar-telegram
//  Le dice a Telegram (setWebhook) que mande los mensajes del bot a la
//  función telegram.js, con una contraseña secreta (secret_token) para que
//  nadie más pueda usarla. Muestra en pantalla si salió bien o qué falló.
//
//  La clave del bot está solo en Netlify (variable TELEGRAM_BOT_TOKEN):
//  nunca se escribe acá ni se muestra en pantalla.
// =====================================================================
const crypto = require("crypto");

// La misma contraseña secreta que revisa telegram.js
function secretoDe(token) {
  return crypto.createHash("sha256").update("telegram-secreto:" + token).digest("hex");
}

function escapar(texto) {
  return String(texto).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function pagina(bien, titulo, detalle) {
  const html = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">' +
    "<title>Conectar Telegram</title>" +
    "<style>body{font-family:system-ui,sans-serif;background:#111;color:#fff;display:flex;min-height:100vh;" +
    "align-items:center;justify-content:center;margin:0;padding:20px;box-sizing:border-box}" +
    "div{max-width:420px;text-align:center}h1{font-size:1.5rem;color:" + (bien ? "#4caf50" : "#ff6b6b") + "}" +
    "p{line-height:1.5}</style></head><body><div><h1>" + escapar(titulo) + "</h1><p>" + escapar(detalle) + "</p></div></body></html>";
  return {
    statusCode: 200,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    body: html
  };
}

async function telegram(token, metodo, datos) {
  const control = new AbortController();
  const reloj = setTimeout(function () { control.abort(); }, 8000);
  try {
    const r = await fetch("https://api.telegram.org/bot" + token + "/" + metodo, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos || {}),
      signal: control.signal
    });
    return await r.json().catch(function () { return { ok: false, description: "Respuesta inválida" }; });
  } finally {
    clearTimeout(reloj);
  }
}

exports.handler = async function (evento) {
  const token = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
  if (!token) {
    return pagina(false, "No se pudo conectar",
      "Falta la clave del bot. Cárgala en Netlify como variable TELEGRAM_BOT_TOKEN y vuelve a publicar.");
  }

  // Dirección de esta página en Netlify
  const cabeceras = evento.headers || {};
  const sitio = (process.env.URL || ("https://" + (cabeceras.host || cabeceras.Host || ""))).replace(/\/+$/, "");
  const destino = sitio + "/.netlify/functions/telegram";

  try {
    const yo = await telegram(token, "getMe");
    if (!yo.ok) {
      return pagina(false, "No se pudo conectar",
        "Telegram no reconoce la clave del bot. Revisa que TELEGRAM_BOT_TOKEN esté bien copiada en Netlify y vuelve a publicar.");
    }

    const r = await telegram(token, "setWebhook", {
      url: destino,
      secret_token: secretoDe(token),
      allowed_updates: ["message"],
      drop_pending_updates: true
    });
    if (!r.ok) {
      const motivo = String(r.description || "sin detalle").split(token).join("[clave oculta]");
      console.error("Telegram no aceptó la conexión: " + motivo);
      return pagina(false, "No se pudo conectar", "Telegram respondió: " + motivo);
    }

    const nombre = yo.result && yo.result.username ? "@" + yo.result.username : "El bot";
    return pagina(true, "¡Bot conectado!",
      nombre + " ya está conectado. Escríbele en Telegram para probarlo. No hace falta volver a abrir esta página.");
  } catch (e) {
    console.error("Telegram: no se pudo conectar (" + ((e && e.name) || "error") + ").");
    return pagina(false, "No se pudo conectar",
      "No se pudo hablar con Telegram. Espera un minuto y vuelve a abrir esta página.");
  }
};
