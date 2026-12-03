// src/juegos/motor.js
// ============================================================================
// MOTOR DE JUEGOS DE NÍNIVE
// JS plano y sin dependencias, compartido por:
//   - la app (main.ts lo importa y monta los juegos en una ventana), y
//   - la wiki pública (wiki.ts lo incrusta como texto dentro del index.html).
// Por eso: nada de TypeScript, nada de imports, nada de onclick inline (la CSP
// de la app los bloquea). Expone globalThis.NiniveJuegos.
//
// Cada juego recibe la lista de artículos que arma construirArticulos() en
// wiki.ts: { id, titulo, categoria, resumen, fechas, anio, ... }.
//
// Para agregar un juego: sumar una entrada a REGISTRO y crear su .md en la
// carpeta juegos/ de la biblioteca con `juego: "<id>"` en el frontmatter.
// ============================================================================
(function () {
  "use strict";

  var ESTILOS = [
    ".nj{--nj-box:#1e293b;--nj-page:#0f172a;--nj-border:#334155;--nj-text:#e2e8f0;--nj-strong:#f1f5f9;",
    "--nj-muted:#94a3b8;--nj-faint:#64748b;--nj-amber:#fbbf24;--nj-blue:#2563eb;--nj-ok:#34d399;--nj-bad:#f87171;",
    "font-family:Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:var(--nj-text);line-height:1.5}",
    ".nj *{box-sizing:border-box}",
    ".nj-barra{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;margin:0 0 14px;font-size:13px;color:var(--nj-muted)}",
    ".nj-barra b{color:var(--nj-amber)}",
    ".nj-progreso{flex:1 1 160px;height:6px;background:var(--nj-page);border:1px solid var(--nj-border);border-radius:999px;overflow:hidden}",
    ".nj-progreso span{display:block;height:100%;background:var(--nj-amber);transition:width .3s}",
    ".nj-pregunta{font-size:20px;font-weight:700;color:var(--nj-strong);text-align:center;margin:6px 0 16px}",
    ".nj-duelo{display:grid;grid-template-columns:1fr auto 1fr;gap:14px;align-items:stretch}",
    ".nj-vs{align-self:center;font-weight:800;color:var(--nj-faint);font-size:14px}",
    ".nj-carta{font:inherit;text-align:left;color:inherit;cursor:pointer;background:var(--nj-box);border:2px solid var(--nj-border);",
    "border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:6px;transition:border-color .15s,transform .15s}",
    ".nj-carta:hover:not([disabled]){border-color:var(--nj-blue);transform:translateY(-2px)}",
    ".nj-carta[disabled]{cursor:default}",
    ".nj-cat{font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--nj-amber)}",
    ".nj-titulo{font-size:16px;font-weight:700;color:var(--nj-strong)}",
    ".nj-resumen{font-size:13px;color:var(--nj-muted)}",
    ".nj-anio{margin-top:auto;padding-top:8px;font-size:22px;font-weight:800;color:var(--nj-strong);min-height:40px}",
    ".nj-oculto{color:var(--nj-faint);font-size:14px;font-weight:600}",
    ".nj-carta.nj-correcta{border-color:var(--nj-ok)}",
    ".nj-carta.nj-elegida-mal{border-color:var(--nj-bad)}",
    ".nj-mensaje{margin:16px 0 0;padding:12px 14px;border-radius:10px;background:var(--nj-page);border:1px solid var(--nj-border);font-size:14px}",
    ".nj-mensaje.nj-bien{border-color:rgba(52,211,153,.5)}",
    ".nj-mensaje.nj-mal{border-color:rgba(248,113,113,.5)}",
    ".nj-mensaje b{color:var(--nj-strong)}",
    ".nj-acciones{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:16px}",
    ".nj-btn{font:inherit;font-size:14px;font-weight:600;cursor:pointer;border-radius:8px;padding:9px 18px;border:1px solid var(--nj-blue);",
    "background:rgba(37,99,235,.85);color:#fff}",
    ".nj-btn:hover{background:var(--nj-blue)}",
    ".nj-btn.nj-sec{background:transparent;color:var(--nj-text);border-color:var(--nj-border)}",
    ".nj-btn.nj-sec:hover{border-color:var(--nj-blue)}",
    ".nj-link{font-size:12px;color:#60a5fa;cursor:pointer;background:none;border:0;padding:0;font:inherit;font-size:12px;text-align:left}",
    ".nj-link:hover{text-decoration:underline}",
    ".nj-final{text-align:center;padding:10px 0}",
    ".nj-trofeo{font-size:48px;line-height:1}",
    ".nj-puntaje{font-size:34px;font-weight:800;color:var(--nj-amber);margin:6px 0}",
    ".nj-insignia{display:inline-block;margin:6px 0 4px;padding:6px 14px;border-radius:999px;border:1px solid rgba(245,158,11,.5);",
    "background:rgba(245,158,11,.12);color:var(--nj-amber);font-weight:700}",
    ".nj-aviso{padding:16px;border:1px dashed var(--nj-border);border-radius:10px;color:var(--nj-muted);text-align:center}",
    // Trivia
    ".nj-contexto{margin:0 0 14px;padding:12px 16px;border-left:3px solid var(--nj-amber);background:var(--nj-page);border-radius:0 8px 8px 0;font-style:italic;color:var(--nj-text)}",
    ".nj-pista{margin:-4px 0 14px;text-align:center;font-size:13px;color:var(--nj-muted)}",
    ".nj-opciones{display:grid;grid-template-columns:1fr 1fr;gap:10px}",
    ".nj-opcion{font:inherit;font-size:15px;text-align:left;color:inherit;cursor:pointer;background:var(--nj-box);border:2px solid var(--nj-border);",
    "border-radius:10px;padding:12px 14px;display:flex;gap:12px;align-items:center;transition:border-color .15s,opacity .2s}",
    ".nj-opcion:hover:not([disabled]){border-color:var(--nj-blue)}",
    ".nj-opcion[disabled]{cursor:default}",
    ".nj-letra{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:13px;background:var(--nj-page);border:1px solid var(--nj-border);color:var(--nj-amber)}",
    ".nj-op-texto{color:var(--nj-strong);font-weight:600}",
    ".nj-opcion.nj-correcta{border-color:var(--nj-ok)}",
    ".nj-opcion.nj-correcta .nj-letra{background:var(--nj-ok);color:#0b0f19;border-color:var(--nj-ok)}",
    ".nj-opcion.nj-elegida-mal{border-color:var(--nj-bad)}",
    ".nj-opcion.nj-elegida-mal .nj-letra{background:var(--nj-bad);color:#0b0f19;border-color:var(--nj-bad)}",
    ".nj-opcion.nj-descartada{opacity:.3}",
    ".nj-comodines{margin-top:12px}",
    ".nj-btn[disabled]{opacity:.45;cursor:default}",
    ".nj-nota{margin-top:8px;font-size:13px;color:var(--nj-muted)}",
    ".nj-repaso{margin:18px 0 0;padding:12px 16px;border:1px solid var(--nj-border);border-radius:10px;background:var(--nj-page);text-align:left}",
    ".nj-repaso-tit{font-weight:700;color:var(--nj-amber);margin-bottom:6px}",
    ".nj-repaso ul{margin:0;padding-left:18px}.nj-repaso li{margin:8px 0;font-size:14px}",
    "@media (max-width:640px){.nj-duelo,.nj-opciones{grid-template-columns:1fr}.nj-vs{justify-self:center}.nj-pregunta{font-size:18px}}"
  ].join("");

  function inyectarEstilos(doc) {
    if (doc.getElementById("nj-estilos")) return;
    var st = doc.createElement("style");
    st.id = "nj-estilos";
    st.textContent = ESTILOS;
    doc.head.appendChild(st);
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function mezclar(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function leerMejor(clave) {
    try { return Number(localStorage.getItem(clave)) || 0; } catch (e) { return 0; }
  }
  function guardarMejor(clave, valor) {
    try { localStorage.setItem(clave, String(valor)); } catch (e) { /* sin almacenamiento: no importa */ }
  }

  // ==========================================================================
  // JUEGO: ¿ANTES O DESPUÉS?
  // ==========================================================================
  var RONDAS = 10;
  var DIFERENCIA_MINIMA = 3; // años; se relaja si no alcanzan los pares

  /** Artículos jugables: con año y que no sean fichas de juegos. */
  function fichasConAnio(articulos) {
    return articulos.filter(function (a) {
      return typeof a.anio === "number" && isFinite(a.anio) && a.categoria !== "Juegos";
    });
  }

  /**
   * Arma hasta `cantidad` pares sin empates y sin repetir pares.
   * Prefiere pares con al menos DIFERENCIA_MINIMA años de distancia.
   */
  function armarPares(fichas, cantidad) {
    var pares = [];
    for (var i = 0; i < fichas.length; i++) {
      for (var j = i + 1; j < fichas.length; j++) {
        var d = Math.abs(fichas[i].anio - fichas[j].anio);
        if (d > 0) pares.push({ a: fichas[i], b: fichas[j], d: d });
      }
    }
    var buenos = mezclar(pares.filter(function (p) { return p.d >= DIFERENCIA_MINIMA; }));
    var resto = mezclar(pares.filter(function (p) { return p.d < DIFERENCIA_MINIMA; }));
    var elegidos = [];
    var usos = {}; // evita que la misma ficha aparezca demasiadas veces
    function tomar(lista, maxUsos) {
      for (var k = 0; k < lista.length && elegidos.length < cantidad; k++) {
        var p = lista[k];
        if (elegidos.indexOf(p) >= 0) continue;
        if ((usos[p.a.id] || 0) >= maxUsos || (usos[p.b.id] || 0) >= maxUsos) continue;
        elegidos.push(p);
        usos[p.a.id] = (usos[p.a.id] || 0) + 1;
        usos[p.b.id] = (usos[p.b.id] || 0) + 1;
      }
    }
    tomar(buenos, 1);
    tomar(buenos, 2);
    tomar(buenos, 99);
    tomar(resto, 99);
    // Orden de las cartas al azar (que la más antigua no quede siempre a la izquierda)
    return mezclar(elegidos).map(function (p) {
      return Math.random() < 0.5 ? [p.a, p.b] : [p.b, p.a];
    });
  }

  function insigniaPara(aciertos, total) {
    var r = total ? aciertos / total : 0;
    if (r >= 1) return { nombre: "Archivista de la calera", icono: "🏆", texto: "¡Perfecto! Conocés la historia de la calera de punta a punta." };
    if (r >= 0.8) return { nombre: "Hornero", icono: "🔥", texto: "¡Muy bien! Tenés el oficio de los que manejaban los hornos." };
    if (r >= 0.5) return { nombre: "Picapedrero", icono: "⛏️", texto: "¡Buen trabajo! Vas abriendo camino en el frente de cantera." };
    return { nombre: "Aprendiz", icono: "🧱", texto: "Todo archivista empezó así. ¡Jugá otra vez y vas a mejorar!" };
  }

  function antesDespues(contenedor, articulos, opciones) {
    opciones = opciones || {};
    var doc = contenedor.ownerDocument;
    var claveMejor = "ninive:juegos:antes-despues:mejor";
    var fichas = fichasConAnio(articulos);

    if (fichas.length < 2) {
      contenedor.innerHTML = '<div class="nj"><div class="nj-aviso">Para jugar hacen falta al menos dos fichas con fecha. ' +
        "Cargá fichas con el campo «Fecha(s)» completo y volvé a intentar.</div></div>";
      return;
    }

    var estado;

    function nuevaPartida() {
      estado = { pares: armarPares(fichas, RONDAS), ronda: 0, aciertos: 0, racha: 0, mejorRacha: 0, respondida: false };
      dibujarRonda();
    }

    function barra() {
      var total = estado.pares.length;
      var pct = Math.round((estado.ronda / total) * 100);
      return '<div class="nj-barra"><span>Ronda <b>' + (estado.ronda + 1) + "</b> de " + total + "</span>" +
        '<span class="nj-progreso"><span style="width:' + pct + '%"></span></span>' +
        "<span>Aciertos <b>" + estado.aciertos + "</b> · Racha <b>" + estado.racha + "</b></span></div>";
    }

    function carta(a, lado) {
      return '<button type="button" class="nj-carta" data-lado="' + lado + '">' +
        '<span class="nj-cat">' + esc(a.categoria) + "</span>" +
        '<span class="nj-titulo">' + esc(a.titulo) + "</span>" +
        '<span class="nj-resumen">' + esc(recortar(a.resumen, 120)) + "</span>" +
        '<span class="nj-anio"><span class="nj-oculto">¿Año?</span></span>' +
        "</button>";
    }

    function recortar(t, n) {
      t = String(t || "");
      if (t.length <= n) return t;
      var c = t.slice(0, n);
      return c.slice(0, c.lastIndexOf(" ")) + "…";
    }

    function dibujarRonda() {
      var par = estado.pares[estado.ronda];
      estado.respondida = false;
      contenedor.innerHTML = '<div class="nj">' + barra() +
        '<div class="nj-pregunta">¿Cuál es más antigua?</div>' +
        '<div class="nj-duelo">' + carta(par[0], 0) + '<span class="nj-vs">VS</span>' + carta(par[1], 1) + "</div>" +
        '<div class="nj-zona-respuesta"></div></div>';
      var cartas = contenedor.querySelectorAll(".nj-carta");
      for (var i = 0; i < cartas.length; i++) {
        cartas[i].addEventListener("click", function (ev) {
          responder(Number(ev.currentTarget.getAttribute("data-lado")));
        });
      }
    }

    function responder(lado) {
      if (estado.respondida) return;
      estado.respondida = true;
      var par = estado.pares[estado.ronda];
      var correcta = par[0].anio < par[1].anio ? 0 : 1;
      var bien = lado === correcta;
      if (bien) {
        estado.aciertos++;
        estado.racha++;
        estado.mejorRacha = Math.max(estado.mejorRacha, estado.racha);
      } else {
        estado.racha = 0;
      }
      // Actualizar aciertos y racha en la barra en el momento
      var barraVieja = contenedor.querySelector(".nj-barra");
      if (barraVieja) barraVieja.outerHTML = barra();

      var cartas = contenedor.querySelectorAll(".nj-carta");
      for (var i = 0; i < cartas.length; i++) {
        cartas[i].disabled = true;
        cartas[i].querySelector(".nj-anio").textContent = par[i].fechas || String(par[i].anio);
        if (i === correcta) cartas[i].classList.add("nj-correcta");
        else if (i === lado) cartas[i].classList.add("nj-elegida-mal");
      }

      var vieja = par[correcta];
      var nueva = par[1 - correcta];
      var dif = nueva.anio - vieja.anio;
      var frase = "«" + esc(vieja.titulo) + "» (" + esc(vieja.fechas || vieja.anio) + ") es " +
        (dif === 1 ? "un año" : dif + " años") + " anterior a «" + esc(nueva.titulo) + "» (" + esc(nueva.fechas || nueva.anio) + ").";
      var titulo = bien
        ? (estado.racha >= 3 ? "¡Racha de " + estado.racha + "! " : "¡Bien! ")
        : "¡Casi! ";

      var enlaces = "";
      if (typeof opciones.enlaceArticulo === "function") {
        enlaces = '<div style="margin-top:6px;display:flex;gap:14px;flex-wrap:wrap">' +
          '<button type="button" class="nj-link" data-art="' + esc(par[0].id) + '">Leer: ' + esc(recortar(par[0].titulo, 40)) + "</button>" +
          '<button type="button" class="nj-link" data-art="' + esc(par[1].id) + '">Leer: ' + esc(recortar(par[1].titulo, 40)) + "</button></div>";
      }

      var ultima = estado.ronda >= estado.pares.length - 1;
      var zona = contenedor.querySelector(".nj-zona-respuesta");
      zona.innerHTML = '<div class="nj-mensaje ' + (bien ? "nj-bien" : "nj-mal") + '"><b>' + titulo + "</b>" + frase + enlaces + "</div>" +
        '<div class="nj-acciones"><button type="button" class="nj-btn nj-seguir">' + (ultima ? "Ver resultado" : "Siguiente") + "</button></div>";

      zona.querySelector(".nj-seguir").addEventListener("click", function () {
        if (ultima) dibujarFinal();
        else { estado.ronda++; dibujarRonda(); }
      });
      var links = zona.querySelectorAll("[data-art]");
      for (var k = 0; k < links.length; k++) {
        links[k].addEventListener("click", function (ev) {
          opciones.enlaceArticulo(ev.currentTarget.getAttribute("data-art"));
        });
      }
      zona.querySelector(".nj-seguir").focus();
    }

    function dibujarFinal() {
      var total = estado.pares.length;
      var ins = insigniaPara(estado.aciertos, total);
      var mejor = leerMejor(claveMejor);
      var record = estado.aciertos > mejor;
      if (record) guardarMejor(claveMejor, estado.aciertos);
      contenedor.innerHTML = '<div class="nj"><div class="nj-final">' +
        '<div class="nj-trofeo">' + ins.icono + "</div>" +
        '<div class="nj-puntaje">' + estado.aciertos + " / " + total + "</div>" +
        '<div class="nj-insignia">' + esc(ins.nombre) + "</div>" +
        '<p style="margin:10px 0 4px">' + esc(ins.texto) + "</p>" +
        '<p style="margin:0;color:var(--nj-muted);font-size:13px">Mejor racha: ' + estado.mejorRacha +
        (record ? " · ¡Nuevo récord en este equipo!" : mejor ? " · Récord en este equipo: " + mejor + " / " + total : "") + "</p>" +
        '<div class="nj-acciones"><button type="button" class="nj-btn nj-otra">Jugar otra vez</button></div>' +
        "</div></div>";
      contenedor.querySelector(".nj-otra").addEventListener("click", nuevaPartida);
    }

    inyectarEstilos(doc);
    nuevaPartida();
  }

  // ==========================================================================
  // JUEGO: TRIVIA DE LA CALERA (nivel secundario)
  // Preguntas de opción múltiple que se arman solas con los datos de las fichas.
  // ==========================================================================
  var PREGUNTAS_TRIVIA = 10;
  var TIPOS_TRIVIA = ["descripcion", "seccion", "decada", "productor", "mas-antigua"];
  var PRODUCTOR_GENERICO = /no identificad|desconocid|sin identificar|ilegible|an[oó]nim/;
  var PRODUCTOR_INTERNO = /compania|de la planta|seccion|oficina|capataz|jefe de/;

  function normalizar(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }
  function palabrasClave(s) {
    return normalizar(s).split(/[^a-z0-9]+/).filter(function (p) { return p.length >= 5; });
  }
  function datoInfobox(a, etiqueta) {
    var filas = a.infobox || [];
    for (var i = 0; i < filas.length; i++) if (filas[i][0] === etiqueta) return String(filas[i][1] || "").trim();
    return "";
  }
  function recortarTexto(t, n) {
    t = String(t || "");
    if (t.length <= n) return t;
    var c = t.slice(0, n);
    return c.slice(0, c.lastIndexOf(" ")) + "…";
  }
  function decadaDe(anio) { return Math.floor(anio / 10) * 10; }

  /** Artículos que sirven para la trivia: fichas del archivo con título real. */
  function fichasTrivia(articulos) {
    return articulos.filter(function (a) {
      return a.categoria !== "Juegos" && a.titulo && a.titulo !== "Sin título";
    });
  }

  /** Arma la pregunta con las opciones mezcladas; `correcta` es el texto de la respuesta. */
  function armarOpciones(correcta, distractores) {
    var opciones = mezclar([correcta].concat(distractores));
    return { opciones: opciones, correcta: opciones.indexOf(correcta) };
  }

  /** Toma hasta n elementos de `lista` que cumplan `ok`, sin repetir textos. */
  function tomarDistintos(lista, n, ok, yaUsados) {
    var vistos = {}, salida = [];
    (yaUsados || []).forEach(function (t) { vistos[normalizar(t)] = true; });
    for (var i = 0; i < lista.length && salida.length < n; i++) {
      var t = lista[i];
      if (!t || vistos[normalizar(t)] || (ok && !ok(t))) continue;
      vistos[normalizar(t)] = true;
      salida.push(t);
    }
    return salida;
  }

  var GENERADORES_TRIVIA = {
    // ¿A qué pieza corresponde esta descripción?
    descripcion: function (s, todas) {
      var resumen = String(s.resumen || "");
      if (resumen.length < 40 || normalizar(resumen) === normalizar(datoInfobox(s, "Tipo"))) return null;
      var otras = mezclar(todas.filter(function (a) { return a.id !== s.id; }));
      // Mitad de la misma serie (más difícil), el resto de cualquier otra
      var misma = otras.filter(function (a) { return a.categoria === s.categoria; }).map(function (a) { return a.titulo; });
      var resto = otras.map(function (a) { return a.titulo; });
      var dis = tomarDistintos(misma, 1, null, [s.titulo]);
      dis = dis.concat(tomarDistintos(resto, 3 - dis.length, null, [s.titulo].concat(dis)));
      if (dis.length < 2) return null;
      var o = armarOpciones(s.titulo, dis);
      return {
        enunciado: "¿A qué pieza del archivo corresponde esta descripción?",
        contexto: recortarTexto(resumen, 260),
        opciones: o.opciones, correcta: o.correcta,
        explicacion: "Es «" + s.titulo + "»" + (s.fechas ? " (" + s.fechas + ")" : "") + ", de la serie " + s.categoria + ".",
        nota: "Pista para la próxima: buscá en la descripción materiales, máquinas u oficios que coincidan con el título.",
        leer: [s.id]
      };
    },

    // ¿En qué serie del archivo está catalogada?
    seccion: function (s, todas) {
      var cats = mezclar(todas.map(function (a) { return a.categoria; }));
      var dis = tomarDistintos(cats, 3, null, [s.categoria]);
      if (dis.length < 2) return null;
      var soporte = datoInfobox(s, "Soporte");
      var o = armarOpciones(s.categoria, dis);
      return {
        enunciado: "¿En qué serie del archivo está catalogada «" + s.titulo + "»?",
        pista: soporte ? "Soporte: " + soporte : "",
        opciones: o.opciones, correcta: o.correcta,
        explicacion: "«" + s.titulo + "» forma parte de la serie " + s.categoria + ".",
        nota: "El archivo agrupa las piezas en series según su tipo. El soporte (papel, fotografía, objeto, audio) suele dar la pista.",
        leer: [s.id]
      };
    },

    // ¿De qué década es?
    decada: function (s, todas) {
      if (typeof s.anio !== "number" || !isFinite(s.anio)) return null;
      var dec = decadaDe(s.anio);
      // Distractores: otras décadas del archivo; si no alcanzan, décadas vecinas
      var delArchivo = mezclar(todas.filter(function (a) { return typeof a.anio === "number"; })
        .map(function (a) { return decadaDe(a.anio); }));
      var vecinas = mezclar([dec - 30, dec - 20, dec - 10, dec + 10, dec + 20].filter(function (d) { return d <= 2020; }));
      var dis = tomarDistintos(delArchivo.concat(vecinas).map(String), 3, null, [String(dec)]);
      if (dis.length < 2) return null;
      var o = armarOpciones("Década de " + dec, dis.map(function (d) { return "Década de " + d; }));
      var nota = "";
      if (/^\s*c\./i.test(s.fechas || "")) nota = "«c.» viene del latín circa y significa «aproximadamente»: " + s.fechas + " quiere decir «alrededor de " + s.anio + "».";
      else if (/\d{4}\s*[-–]\s*\d{4}/.test(s.fechas || "")) nota = "Cuando la fecha es un período (" + s.fechas + "), el juego toma el año de inicio.";
      return {
        enunciado: "¿De qué década es «" + s.titulo + "»?",
        contexto: recortarTexto(s.resumen, 160),
        opciones: o.opciones, correcta: o.correcta,
        explicacion: "Su fecha es " + (s.fechas || s.anio) + ": década de " + dec + ".",
        nota: nota,
        leer: [s.id]
      };
    },

    // ¿Quién la produjo?
    productor: function (s, todas) {
      var prod = datoInfobox(s, "Productor / autor");
      if (!prod || prod.length < 4 || PRODUCTOR_GENERICO.test(normalizar(prod))) return null;
      var clave = palabrasClave(prod);
      // La compañía y sus secciones (oficina técnica, usina, capataz…) no compiten
      // entre sí: serían respuestas igual de válidas. Solo una de ellas por pregunta.
      var interno = function (t) { return PRODUCTOR_INTERNO.test(normalizar(t)); };
      var hayInterno = interno(prod);
      var candidatos = mezclar(todas.map(function (a) { return datoInfobox(a, "Productor / autor"); }));
      var usadas = clave.slice();
      var dis = tomarDistintos(candidatos, 3, function (t) {
        if (t.length < 4 || PRODUCTOR_GENERICO.test(normalizar(t))) return false;
        if (interno(t) && hayInterno) return false;
        // Que no se parezca a la respuesta ni a otro distractor (evita opciones ambiguas)
        var pc = palabrasClave(t);
        if (pc.some(function (p) { return usadas.indexOf(p) >= 0; })) return false;
        usadas = usadas.concat(pc);
        if (interno(t)) hayInterno = true;
        return true;
      }, [prod]);
      if (dis.length < 2) return null;
      var o = armarOpciones(prod, dis);
      return {
        enunciado: "¿Quién produjo «" + s.titulo + "»?",
        opciones: o.opciones, correcta: o.correcta,
        explicacion: "El productor o autor registrado en la ficha es «" + prod + "».",
        nota: "En la norma ISAD(G), el productor es la persona o institución que creó, reunió o conservó los documentos.",
        leer: [s.id]
      };
    },

    // ¿Cuál es la más antigua de estas cuatro?
    "mas-antigua": function (s, todas) {
      if (typeof s.anio !== "number") return null;
      var otras = mezclar(todas.filter(function (a) { return a.id !== s.id && typeof a.anio === "number"; }));
      var grupo = [s], anios = [s.anio];
      for (var i = 0; i < otras.length && grupo.length < 4; i++) {
        if (anios.indexOf(otras[i].anio) >= 0) continue; // sin empates
        if (grupo.some(function (g) { return normalizar(g.titulo) === normalizar(otras[i].titulo); })) continue;
        grupo.push(otras[i]); anios.push(otras[i].anio);
      }
      if (grupo.length < 3) return null;
      grupo = mezclar(grupo);
      var vieja = grupo.reduce(function (m, a) { return a.anio < m.anio ? a : m; });
      return {
        enunciado: "¿Cuál de estas piezas es la más antigua?",
        opciones: grupo.map(function (a) { return a.titulo; }),
        correcta: grupo.indexOf(vieja),
        explicacion: grupo.slice().sort(function (a, b) { return a.anio - b.anio; })
          .map(function (a) { return "«" + a.titulo + "» (" + (a.fechas || a.anio) + ")"; }).join(" → ") + ".",
        nota: "Pensá en la tecnología: hornos de leña y piedra, después motores, electricidad y cintas transportadoras.",
        leer: [vieja.id]
      };
    }
  };

  /** Arma una partida: `cantidad` preguntas variadas, sin repetir la pieza protagonista. */
  function armarTrivia(articulos, cantidad) {
    var todas = fichasTrivia(articulos);
    var preguntas = [], usadas = {};
    var orden = [];
    while (orden.length < cantidad) orden = orden.concat(mezclar(TIPOS_TRIVIA));
    orden = orden.slice(0, cantidad);
    var sujetos = mezclar(todas);
    for (var n = 0; n < orden.length; n++) {
      // El tipo previsto primero; si no hay datos para él, cualquier otro
      var tipos = [orden[n]].concat(mezclar(TIPOS_TRIVIA.filter(function (t) { return t !== orden[n]; })));
      var hecha = null;
      for (var t = 0; t < tipos.length && !hecha; t++) {
        for (var k = 0; k < sujetos.length && !hecha; k++) {
          if (usadas[sujetos[k].id]) continue;
          var p = GENERADORES_TRIVIA[tipos[t]](sujetos[k], todas);
          if (p && p.opciones.length >= 3) { p.tipo = tipos[t]; p.sujeto = sujetos[k].id; hecha = p; }
        }
      }
      if (!hecha) break;
      usadas[hecha.sujeto] = true;
      preguntas.push(hecha);
    }
    return preguntas;
  }

  function insigniaTrivia(aciertos, total) {
    var r = total ? aciertos / total : 0;
    if (r >= 1) return { nombre: "Experto en patrimonio", icono: "🏆", texto: "¡Diez de diez! Podrías guiar una visita por la calera." };
    if (r >= 0.8) return { nombre: "Investigador del archivo", icono: "🔍", texto: "¡Muy bien! Sabés leer las fichas como un archivista." };
    if (r >= 0.5) return { nombre: "Explorador", icono: "🧭", texto: "¡Buen trabajo! Repasá las preguntas falladas y vas a llegar más lejos." };
    return { nombre: "Visitante curioso", icono: "🧱", texto: "Todo investigador empezó con preguntas. Leé los artículos y volvé a jugar." };
  }

  function trivia(contenedor, articulos, opciones) {
    opciones = opciones || {};
    var claveMejor = "ninive:juegos:trivia:mejor";
    var LETRAS = ["A", "B", "C", "D"];
    var estado;

    if (armarTrivia(articulos, 3).length < 3) {
      contenedor.innerHTML = '<div class="nj"><div class="nj-aviso">Para jugar a la trivia hacen falta más fichas en el archivo ' +
        "(con descripción, fecha y productor completos). Cargá algunas más y volvé a intentar.</div></div>";
      return;
    }

    function nuevaPartida() {
      estado = { preguntas: armarTrivia(articulos, PREGUNTAS_TRIVIA), n: 0, aciertos: 0, racha: 0, mejorRacha: 0,
        comodin: true, respondida: false, falladas: [] };
      dibujarPregunta();
    }

    function barra() {
      var total = estado.preguntas.length;
      var pct = Math.round((estado.n / total) * 100);
      return '<div class="nj-barra"><span>Pregunta <b>' + (estado.n + 1) + "</b> de " + total + "</span>" +
        '<span class="nj-progreso"><span style="width:' + pct + '%"></span></span>' +
        "<span>Aciertos <b>" + estado.aciertos + "</b> · Racha <b>" + estado.racha + "</b></span></div>";
    }

    function enlacesLeer(ids) {
      if (typeof opciones.enlaceArticulo !== "function") return "";
      var A = {};
      articulos.forEach(function (a) { A[a.id] = a; });
      return '<div style="margin-top:6px;display:flex;gap:14px;flex-wrap:wrap">' + ids.filter(function (id) { return A[id]; }).map(function (id) {
        return '<button type="button" class="nj-link" data-art="' + esc(id) + '">Leer: ' + esc(recortarTexto(A[id].titulo, 50)) + "</button>";
      }).join("") + "</div>";
    }
    function activarEnlaces(zona) {
      var links = zona.querySelectorAll("[data-art]");
      for (var k = 0; k < links.length; k++) {
        links[k].addEventListener("click", function (ev) { opciones.enlaceArticulo(ev.currentTarget.getAttribute("data-art")); });
      }
    }

    function dibujarPregunta() {
      var p = estado.preguntas[estado.n];
      estado.respondida = false;
      var html = '<div class="nj">' + barra() +
        '<div class="nj-pregunta">' + esc(p.enunciado) + "</div>" +
        (p.contexto ? '<blockquote class="nj-contexto">' + esc(p.contexto) + "</blockquote>" : "") +
        (p.pista ? '<div class="nj-pista">' + esc(p.pista) + "</div>" : "") +
        '<div class="nj-opciones">' + p.opciones.map(function (op, i) {
          return '<button type="button" class="nj-opcion" data-i="' + i + '"><span class="nj-letra">' + LETRAS[i] + "</span>" +
            '<span class="nj-op-texto">' + esc(op) + "</span></button>";
        }).join("") + "</div>" +
        '<div class="nj-acciones nj-comodines"><button type="button" class="nj-btn nj-sec nj-5050"' +
        (estado.comodin && p.opciones.length >= 4 ? "" : " disabled") + ' title="Descarta dos respuestas incorrectas. Una sola vez por partida.">' +
        "Comodín 50/50" + (estado.comodin ? "" : " (usado)") + "</button></div>" +
        '<div class="nj-zona-respuesta"></div></div>';
      contenedor.innerHTML = html;
      var ops = contenedor.querySelectorAll(".nj-opcion");
      for (var i = 0; i < ops.length; i++) {
        ops[i].addEventListener("click", function (ev) { responder(Number(ev.currentTarget.getAttribute("data-i"))); });
      }
      contenedor.querySelector(".nj-5050").addEventListener("click", usarComodin);
    }

    function usarComodin() {
      if (!estado.comodin || estado.respondida) return;
      var p = estado.preguntas[estado.n];
      var malas = mezclar(p.opciones.map(function (_, i) { return i; }).filter(function (i) { return i !== p.correcta; }));
      var ops = contenedor.querySelectorAll(".nj-opcion");
      malas.slice(0, 2).forEach(function (i) { ops[i].disabled = true; ops[i].classList.add("nj-descartada"); });
      estado.comodin = false;
      var b = contenedor.querySelector(".nj-5050");
      b.disabled = true;
      b.textContent = "Comodín 50/50 (usado)";
    }

    function responder(i) {
      if (estado.respondida) return;
      estado.respondida = true;
      var p = estado.preguntas[estado.n];
      var bien = i === p.correcta;
      if (bien) {
        estado.aciertos++;
        estado.racha++;
        estado.mejorRacha = Math.max(estado.mejorRacha, estado.racha);
      } else {
        estado.racha = 0;
        estado.falladas.push(p);
      }
      var barraVieja = contenedor.querySelector(".nj-barra");
      if (barraVieja) barraVieja.outerHTML = barra();

      var ops = contenedor.querySelectorAll(".nj-opcion");
      for (var k = 0; k < ops.length; k++) {
        ops[k].disabled = true;
        if (k === p.correcta) ops[k].classList.add("nj-correcta");
        else if (k === i) ops[k].classList.add("nj-elegida-mal");
      }
      var b = contenedor.querySelector(".nj-5050");
      if (b) b.disabled = true;

      var titulo = bien ? (estado.racha >= 3 ? "¡Racha de " + estado.racha + "! " : "¡Correcto! ")
        : "Respuesta correcta: " + LETRAS[p.correcta] + ". ";
      var ultima = estado.n >= estado.preguntas.length - 1;
      var zona = contenedor.querySelector(".nj-zona-respuesta");
      zona.innerHTML = '<div class="nj-mensaje ' + (bien ? "nj-bien" : "nj-mal") + '"><b>' + esc(titulo) + "</b>" + esc(p.explicacion) +
        (p.nota ? '<div class="nj-nota">' + esc(p.nota) + "</div>" : "") + enlacesLeer(p.leer) + "</div>" +
        '<div class="nj-acciones"><button type="button" class="nj-btn nj-seguir">' + (ultima ? "Ver resultado" : "Siguiente") + "</button></div>";
      zona.querySelector(".nj-seguir").addEventListener("click", function () {
        if (ultima) dibujarFinal();
        else { estado.n++; dibujarPregunta(); }
      });
      activarEnlaces(zona);
      zona.querySelector(".nj-seguir").focus();
    }

    function dibujarFinal() {
      var total = estado.preguntas.length;
      var ins = insigniaTrivia(estado.aciertos, total);
      var mejor = leerMejor(claveMejor);
      var record = estado.aciertos > mejor;
      if (record) guardarMejor(claveMejor, estado.aciertos);
      var repaso = "";
      if (estado.falladas.length) {
        repaso = '<div class="nj-repaso"><div class="nj-repaso-tit">Para repasar</div><ul>' +
          estado.falladas.map(function (p) {
            return "<li><b>" + esc(p.enunciado) + "</b><br>" + esc(p.opciones[p.correcta]) + enlacesLeer(p.leer) + "</li>";
          }).join("") + "</ul></div>";
      }
      contenedor.innerHTML = '<div class="nj"><div class="nj-final">' +
        '<div class="nj-trofeo">' + ins.icono + "</div>" +
        '<div class="nj-puntaje">' + estado.aciertos + " / " + total + "</div>" +
        '<div class="nj-insignia">' + esc(ins.nombre) + "</div>" +
        '<p style="margin:10px 0 4px">' + esc(ins.texto) + "</p>" +
        '<p style="margin:0;color:var(--nj-muted);font-size:13px">Mejor racha: ' + estado.mejorRacha +
        (record ? " · ¡Nuevo récord en este equipo!" : mejor ? " · Récord en este equipo: " + mejor + " / " + total : "") + "</p>" +
        "</div>" + repaso +
        '<div class="nj-acciones"><button type="button" class="nj-btn nj-otra">Jugar otra vez</button></div></div>';
      contenedor.querySelector(".nj-otra").addEventListener("click", nuevaPartida);
      activarEnlaces(contenedor);
    }

    nuevaPartida();
  }

  // ==========================================================================
  // REGISTRO Y API
  // ==========================================================================
  var REGISTRO = {
    "antes-despues": { nombre: "¿Antes o después?", montar: antesDespues },
    "trivia": { nombre: "Trivia de la calera", montar: trivia }
  };

  function montar(idJuego, contenedor, articulos, opciones) {
    inyectarEstilos(contenedor.ownerDocument);
    var juego = REGISTRO[idJuego];
    if (!juego) {
      contenedor.innerHTML = '<div class="nj"><div class="nj-aviso">Este juego todavía no está disponible.</div></div>';
      return false;
    }
    juego.montar(contenedor, articulos || [], opciones || {});
    return true;
  }

  globalThis.NiniveJuegos = {
    registro: REGISTRO,
    montar: montar,
    // Expuesto para pruebas automáticas
    _interno: { armarPares: armarPares, fichasConAnio: fichasConAnio, insigniaPara: insigniaPara,
      armarTrivia: armarTrivia, fichasTrivia: fichasTrivia, insigniaTrivia: insigniaTrivia }
  };
})();
