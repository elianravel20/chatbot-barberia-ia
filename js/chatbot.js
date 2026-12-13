// Chatbot con inteligencia artificial (Gemini). Todo el contenido sale de config.js.
// La pregunta escrita se manda a la función de Netlify /api/chat (la clave nunca está acá).
(function () {
  const raiz = document.documentElement.style;
  raiz.setProperty("--principal", CONFIG.colores.principal);
  raiz.setProperty("--acento", CONFIG.colores.acento);
  raiz.setProperty("--texto", CONFIG.colores.texto);

  document.title = CONFIG.nombre;
  document.querySelector('meta[name="description"]').setAttribute("content", CONFIG.descripcion);
  document.getElementById("titulo").textContent = CONFIG.nombre;
  document.getElementById("subtitulo").textContent = CONFIG.subtitulo;
  document.getElementById("chat-nombre").textContent = CONFIG.nombre;

  const burbuja = document.getElementById("burbuja");
  const chat = document.getElementById("chat");
  const mensajes = document.getElementById("mensajes");
  const formulario = document.getElementById("formulario");
  const entrada = document.getElementById("entrada");
  const maximo = CONFIG.maximoCaracteres || 300;
  const historial = []; // últimos mensajes de la charla, para la inteligencia artificial
  let iniciado = false;
  let ocupado = false;

  entrada.maxLength = maximo;

  function linkWhatsapp(texto) {
    const numero = CONFIG.whatsappNumero.replace(/\D/g, "");
    return "https://wa.me/" + numero + "?text=" + encodeURIComponent(texto);
  }

  function normalizar(texto) {
    return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  // Respaldo: solo si la inteligencia artificial falla, buscar una palabra clave
  function buscarPorPalabras(texto) {
    const limpio = normalizar(texto);
    return CONFIG.opciones.find(function (o) {
      return o.respuesta && (o.palabras || []).some(function (p) { return limpio.includes(normalizar(p)); });
    });
  }

  function recordar(rol, texto) {
    historial.push({ rol: rol, texto: texto });
    if (historial.length > (CONFIG.memoria || 10)) historial.shift();
  }

  function bajar() {
    mensajes.scrollTop = mensajes.scrollHeight;
  }

  function agregarMensaje(texto, quien) {
    const div = document.createElement("div");
    div.className = "mensaje mensaje--" + quien;
    div.textContent = texto;
    mensajes.appendChild(div);
    bajar();
    return div;
  }

  function mostrarOpciones() {
    const anteriores = mensajes.querySelector(".opciones");
    if (anteriores) anteriores.remove();

    const grupo = document.createElement("div");
    grupo.className = "opciones";
    CONFIG.opciones.forEach(function (opcion) {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.textContent = opcion.titulo;
      boton.addEventListener("click", function () { elegir(opcion, opcion.titulo); });
      grupo.appendChild(boton);
    });
    mensajes.appendChild(grupo);
    bajar();
  }

  function botonWhatsapp(opcion) {
    const enlace = document.createElement("a");
    enlace.className = "boton-whatsapp";
    enlace.href = linkWhatsapp(opcion.whatsapp);
    enlace.target = "_blank";
    enlace.rel = "noopener";
    enlace.textContent = opcion.textoBotonWhatsapp || opcion.titulo;
    mensajes.appendChild(enlace);
    bajar();
  }

  // Muestra "escribiendo..." y después la respuesta.
  // "texto" puede ser un texto fijo o una promesa (respuesta de la inteligencia artificial).
  function responder(texto, alTerminar) {
    ocupado = true;
    const escribiendo = agregarMensaje("", "bot");
    escribiendo.innerHTML = '<span class="escribiendo" aria-label="Escribiendo"><span></span><span></span><span></span></span>';
    const pausa = new Promise(function (listo) { setTimeout(listo, 900); });
    Promise.all([Promise.resolve(texto), pausa]).then(function (r) {
      escribiendo.remove();
      const datos = typeof r[0] === "string" ? { respuesta: r[0] } : r[0];
      agregarMensaje(datos.respuesta, "bot");
      // TEMPORAL (diagnóstico): mostrar el código y el motivo del error debajo del mensaje
      if (datos.diagnostico) {
        const detalle = document.createElement("div");
        detalle.className = "diagnostico";
        detalle.textContent = "Detalle: " + datos.diagnostico;
        mensajes.appendChild(detalle);
      }
      if (datos.guardar !== false) recordar("bot", datos.respuesta);
      if (alTerminar) alTerminar(datos);
      mostrarOpciones();
      ocupado = false;
    });
  }

  // Pregunta a la inteligencia artificial. Si falla, devuelve el mensaje de "no puedo responder".
  function preguntarIA(texto) {
    const anteriores = historial.slice();
    return fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mensaje: texto, historial: anteriores })
    })
      .then(function (r) {
        if (r.ok) return r.json();
        // TEMPORAL (diagnóstico): leer el código y el motivo del error
        return r.text().then(function (cuerpo) {
          let detalle;
          try { detalle = JSON.parse(cuerpo).diagnostico; } catch (e) { detalle = ""; }
          throw new Error(detalle || ("Netlify respondió " + r.status + (cuerpo ? ": " + cuerpo.slice(0, 150) : "")));
        });
      })
      .then(function (datos) {
        if (!datos || typeof datos.respuesta !== "string" || !datos.respuesta.trim()) throw new Error("Vacía");
        return datos;
      })
      .catch(function (e) {
        const diagnostico = (e && e.message) || "Error desconocido";
        const opcion = buscarPorPalabras(texto);
        if (opcion) {
          return { respuesta: opcion.respuesta, boton: opcion.whatsapp ? opcion.titulo : "", guardar: false, diagnostico: diagnostico };
        }
        return { respuesta: CONFIG.sinRespuesta, guardar: false, diagnostico: diagnostico };
      });
  }

  function elegir(opcion, textoUsuario) {
    if (ocupado) return;
    agregarMensaje(textoUsuario, "usuario");
    recordar("usuario", textoUsuario);

    if (!opcion.respuesta) {
      window.open(linkWhatsapp(opcion.whatsapp), "_blank", "noopener");
      return;
    }

    responder(opcion.respuesta, function () {
      if (opcion.whatsapp) botonWhatsapp(opcion);
    });
  }

  formulario.addEventListener("submit", function (e) {
    e.preventDefault();
    const texto = entrada.value.trim().slice(0, maximo);
    if (!texto || ocupado) return;
    entrada.value = "";

    agregarMensaje(texto, "usuario");
    const respuestaIA = preguntarIA(texto);
    recordar("usuario", texto);

    responder(respuestaIA, function (datos) {
      const opcion = datos.boton && CONFIG.opciones.find(function (o) { return o.titulo === datos.boton && o.whatsapp; });
      if (opcion) botonWhatsapp(opcion);
    });
  });

  function abrir() {
    chat.hidden = false;
    burbuja.setAttribute("aria-expanded", "true");
    if (!iniciado) {
      iniciado = true;
      responder(CONFIG.saludo);
    }
  }

  function cerrar() {
    chat.hidden = true;
    burbuja.setAttribute("aria-expanded", "false");
    burbuja.focus();
  }

  burbuja.addEventListener("click", function () {
    chat.hidden ? abrir() : cerrar();
  });
  document.getElementById("cerrar").addEventListener("click", cerrar);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !chat.hidden) cerrar();
  });
})();
