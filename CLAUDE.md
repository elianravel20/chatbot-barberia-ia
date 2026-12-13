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
  Nunca inventar nombres de modelo: usar solo los que indica Google o el dueño.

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
- Si Gemini falla o se pasa del límite gratis: "Ahora no puedo responder, elige una de estas opciones." y los botones.
