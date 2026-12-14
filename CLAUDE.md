# Barbería El Filo – chatbot con inteligencia artificial (versión 2)

Hecho con la plantilla `sistema-web/plantilla-chatbot-ia`. Seguir siempre las reglas de `sistema-web/CLAUDE.md`.

## Reglas

- El dueño no sabe programar: Claude hace todo. Responder corto, simple y en español.
- Hacer SOLO lo que pide el dueño. No agregar secciones, textos ni funciones.
- Todo el contenido del negocio está en `config.js`: cambiar solo ese archivo.
- Textos siempre con tú, nunca voseo.
- Nunca datos reales: WhatsApp de ejemplo +00 000 000 000.
- La clave de Gemini va solo en Netlify como variable secreta `GEMINI_API_KEY` (formato `AQ.` o `AIza`).
  Nunca en el código, en GitHub ni en el chat.
- Se publica en Netlify (no en GitHub Pages).
- Modelo de Gemini: usar SIEMPRE `gemini-3.5-flash-lite`, con el pensamiento al mínimo (`thinkingLevel: "minimal"`).
  Límite de 9 segundos por respuesta (Netlify corta la función a los 10).
  Nunca inventar nombres de modelo: usar solo los que indica Google o el dueño.
- Las palabras clave de `config.js` son solo el respaldo si Gemini falla: lo escrito siempre va primero a Gemini.
- Cada publicación en Netlify gasta créditos: juntar siempre todos los cambios en un solo cambio (una sola subida a `main`).

## Datos de la ficha

- Nombre: Barbería El Filo. Rubro: barbería. Repositorio: chatbot-barberia-ia.
- Página: título Barbería El Filo, subtítulo Cortes y barba con estilo, fondo oscuro de degradado,
  burbuja de chat abajo a la derecha. Colores negro, dorado y blanco.
- Saludo: Hola, soy el asistente de Barbería El Filo. ¿En qué te puedo ayudar?
- Botones: Servicios y precios, Horarios, Ubicación, Reservar turno (con botón de WhatsApp),
  Hablar con una persona (abre WhatsApp).
- Lo escrito en la caja lo responde Gemini (función `netlify/functions/chat.js`, modelo `gemini-3.5-flash-lite`):
  solo datos de `config.js`, 1 a 3 frases (máximo unas 150 palabras), con tú, sin inventar, solo temas de la barbería,
  recuerda los últimos 10 mensajes, máximo 300 caracteres por mensaje.
- El bot responde primero directo a la pregunta y después agrega el dato
  (ej.: "Los lunes no abrimos. Atendemos de martes a sábado, de 10 a 20 horas.").
- El botón que se muestra en amarillo no se repite en la lista de botones de abajo.
- Si Gemini falla: respuesta por palabras clave; si ninguna coincide,
  "Ahora no puedo responder, elige una de estas opciones." y los botones.

## Telegram

- El mismo chatbot también responde en Telegram (`netlify/functions/telegram.js`), con la misma lógica de Gemini
  de la página (usa `chat.js`): mismo modelo, mismos datos de `config.js`, mismo estilo. La página web no cambia.
- `/start` responde el saludo. Si no es texto (foto, audio, sticker): "Por ahora solo entiendo mensajes de texto...".
- Siempre contesta "OK" a Telegram. Si Gemini falla o tarda, usa las palabras clave.
- Clave del bot solo en Netlify como variable secreta `TELEGRAM_BOT_TOKEN`: nunca en el código, en GitHub ni en el chat.
- Para conectar el bot: abrir una vez `https://<sitio>.netlify.app/conectar-telegram` (función `telegram-conectar.js`,
  hace `setWebhook` con `secret_token`). Repetir si se cambia la clave.
- Pasos para cualquier cliente: `sistema-web/plantilla-chatbot-ia/INSTRUCCIONES.md`, sección "Bot de Telegram".
