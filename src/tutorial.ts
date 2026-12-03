// src/tutorial.ts
// Tutorial interactivo tipo videojuego para NÍNIVE Desktop.
// No escribe en disco: usa la biblioteca Demo en memoria.

type ObjetivoEvento = "click" | "input";

interface EstadoPersistido {
  completed: boolean;
  xp: number;
  badges: string[];
  lastStep: number;
  progressPct: number;
  seenWelcome: boolean;
}

interface ObjetivoPaso {
  selector: string;
  evento: ObjetivoEvento;
  bloquear?: boolean;
  onComplete?: () => void;
}

interface TutorialStep {
  id: string;
  titulo: string;
  texto: string;
  selector?: string;
  centrado?: boolean;
  xp?: number;
  insignia?: string;
  onEnter?: () => void;
  objetivo?: ObjetivoPaso;
}

const STORAGE_KEY = "ninive2:tutorial:v1";

const ESTADO_DEFAULT: EstadoPersistido = {
  completed: false,
  xp: 0,
  badges: [],
  lastStep: 0,
  progressPct: 0,
  seenWelcome: false
};

const NIVELES: { min: number; label: string }[] = [
  { min: 0, label: "Aprendiz" },
  { min: 60, label: "Catalogador" },
  { min: 120, label: "Archivista" },
  { min: 200, label: "Maestro del Archivo" }
];

const BADGES: Record<string, { label: string; icon: string }> = {
  "Primer paso": { label: "Primer paso", icon: "ph-footprints" },
  Explorador: { label: "Explorador", icon: "ph-compass" },
  Organizador: { label: "Organizador", icon: "ph-folders" },
  Catalogador: { label: "Catalogador", icon: "ph-file-plus" },
  Editor: { label: "Editor", icon: "ph-pencil-simple" },
  "Tutorial completado": { label: "Tutorial completado", icon: "ph-trophy" }
};

function ui(): any {
  return (window as any).ui || {};
}

function nivelDe(xp: number): string {
  let actual = NIVELES[0].label;
  for (const n of NIVELES) if (xp >= n.min) actual = n.label;
  return actual;
}

function inyectarEstilos() {
  if (document.getElementById("ninive-tutorial-styles")) return;
  const style = document.createElement("style");
  style.id = "ninive-tutorial-styles";
  style.textContent = `
    #tut-root{position:fixed;inset:0;z-index:9998;pointer-events:none;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;}
    #tut-root.tut-hidden{display:none;}
    .tut-spotlight{position:fixed;border-radius:10px;pointer-events:none;z-index:9998;
      box-shadow:0 0 0 9999px rgba(2,6,23,.82),0 0 0 2px rgba(59,130,246,.95),0 0 26px 6px rgba(59,130,246,.5);
      transition:left .18s ease,top .18s ease,width .18s ease,height .18s ease;}
    .tut-spotlight::after{content:"";position:absolute;inset:-6px;border:2px solid rgba(59,130,246,.55);
      border-radius:14px;animation:tutPulse 1.6s ease-in-out infinite;}
    @keyframes tutPulse{0%,100%{transform:scale(1);opacity:.9}50%{transform:scale(1.02);opacity:.4}}
    .tut-card{position:fixed;z-index:9999;width:360px;max-width:calc(100vw - 24px);
      background:linear-gradient(180deg,#0f172a,#0b1220);border:1px solid #334155;border-radius:14px;
      box-shadow:0 24px 60px rgba(0,0,0,.6),0 0 0 1px rgba(59,130,246,.15);
      color:#e2e8f0;padding:16px;pointer-events:auto;animation:tutIn .18s ease;}
    .tut-card--center{left:50%!important;top:50%!important;transform:translate(-50%,-50%);}
    @keyframes tutIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
    .tut-row{display:flex;align-items:center;justify-content:space-between;gap:8px;}
    .tut-kicker{font-size:10px;letter-spacing:.09em;text-transform:uppercase;font-weight:700;color:#60a5fa;}
    .tut-xp{font-size:10px;font-weight:700;color:#34d399;background:rgba(16,185,129,.12);
      border:1px solid rgba(52,211,153,.35);border-radius:999px;padding:2px 8px;font-family:ui-monospace,monospace;}
    .tut-close{border:none;background:transparent;color:#94a3b8;font-size:16px;line-height:1;cursor:pointer;padding:2px 4px;border-radius:6px;}
    .tut-close:hover{color:#f8fafc;background:#1e293b;}
    .tut-title{margin:8px 0 6px;font-size:15px;font-weight:800;color:#f8fafc;line-height:1.25;}
    .tut-text{margin:0;font-size:12px;line-height:1.6;color:#cbd5e1;}
    .tut-progress{height:6px;background:#1e293b;border-radius:999px;overflow:hidden;margin:12px 0 10px;}
    .tut-progress > div{height:100%;background:linear-gradient(90deg,#3b82f6,#22d3ee);border-radius:999px;transition:width .25s ease;}
    .tut-hint{display:flex;align-items:center;gap:6px;margin-top:10px;padding:7px 9px;border-radius:8px;
      background:rgba(245,158,11,.09);border:1px solid rgba(245,158,11,.3);color:#fbbf24;font-size:11px;}
    .tut-hint.tut-hint--ok{background:rgba(16,185,129,.1);border-color:rgba(52,211,153,.35);color:#34d399;}
    .tut-actions{display:flex;align-items:center;gap:6px;margin-top:12px;}
    .tut-actions .tut-spacer{flex:1;}
    .tut-btn{border:1px solid #334155;background:#1e293b;color:#e2e8f0;border-radius:8px;
      padding:6px 10px;font-size:11px;font-weight:700;cursor:pointer;transition:all .15s ease;font-family:inherit;}
    .tut-btn:hover{background:#334155;color:#fff;}
    .tut-btn--primary{background:#2563eb;border-color:#3b82f6;color:#fff;}
    .tut-btn--primary:hover{background:#3b82f6;}
    .tut-btn--ghost{background:transparent;border-color:transparent;color:#94a3b8;font-weight:500;}
    .tut-btn--ghost:hover{background:#1e293b;color:#e2e8f0;}
    .tut-btn:disabled{opacity:.4;cursor:not-allowed;}
    .tut-badges{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;}
    .tut-badge{display:flex;align-items:center;gap:4px;font-size:10px;font-weight:600;color:#fbbf24;
      background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.3);border-radius:999px;padding:3px 8px;}
    .tut-level{display:flex;align-items:center;justify-content:space-between;margin-top:10px;
      padding:8px 10px;border-radius:8px;background:rgba(59,130,246,.1);border:1px solid rgba(59,130,246,.3);font-size:11px;}
    .tut-level b{color:#93c5fd;}
    .tut-confetti{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:10000;}
    .tut-confetti span{position:absolute;top:-24px;width:8px;height:14px;border-radius:2px;animation:tutFall linear forwards;}
    @keyframes tutFall{to{transform:translateY(110vh) rotate(720deg);opacity:.2;}}
    .tut-welcome-backdrop{position:fixed;inset:0;z-index:9998;background:rgba(2,6,23,.72);
      backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:16px;pointer-events:auto;}
    .tut-welcome-card{width:400px;max-width:100%;background:linear-gradient(180deg,#0f172a,#0b1220);
      border:1px solid #334155;border-radius:16px;padding:20px;color:#e2e8f0;
      box-shadow:0 24px 70px rgba(0,0,0,.65);animation:tutIn .2s ease;}
    .tut-welcome-card h2{margin:0 0 6px;font-size:16px;color:#f8fafc;}
    .tut-welcome-card p{margin:0;font-size:12px;line-height:1.6;color:#cbd5e1;}
    .tut-welcome-icon{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;
      background:linear-gradient(135deg,#0ea5e9,#6366f1);color:#fff;font-size:22px;margin-bottom:12px;}
  `;
  document.head.appendChild(style);
}

class TutorialEngine {
  private root: HTMLDivElement | null = null;
  private spotlight: HTMLDivElement | null = null;
  private card: HTMLDivElement | null = null;
  private confetti: HTMLDivElement | null = null;

  private steps: TutorialStep[] = [];
  private mode: "full" | "quick" = "full";
  private index = 0;
  private activo = false;
  private objetivoCumplido = true;
  private estado: EstadoPersistido = { ...ESTADO_DEFAULT };
  private xpOtorgado = new Set<string>();
  private fichaSimulada: { categoria: string; nombre: string } | null = null;

  private objetivoHandler: ((ev: Event) => void) | null = null;
  private objetivoTipo: ObjetivoEvento | null = null;
  private pasoScrolleado = -1;

  constructor() {
    this.estado = this.cargarEstado();
    this.crearEstructura();
    this.actualizarLabelProgreso();

    window.addEventListener("resize", () => this.reposicionar());
    document.addEventListener("scroll", () => this.reposicionar(), true);
    document.addEventListener("keydown", (ev) => this.onKeyDown(ev));

    setTimeout(() => {
      if (!this.estado.seenWelcome) this.mostrarBienvenida();
    }, 700);
  }

  // --------------------------------------------------------------------------
  // Persistencia
  // --------------------------------------------------------------------------
  private cargarEstado(): EstadoPersistido {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...ESTADO_DEFAULT };
      const parsed = JSON.parse(raw);
      return { ...ESTADO_DEFAULT, ...parsed, badges: Array.isArray(parsed.badges) ? parsed.badges : [] };
    } catch {
      return { ...ESTADO_DEFAULT };
    }
  }

  private persistir(parcial: Partial<EstadoPersistido> = {}) {
    this.estado = { ...this.estado, ...parcial };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.estado));
    } catch {
      /* localStorage no disponible */
    }
    this.actualizarLabelProgreso();
  }

  private actualizarLabelProgreso() {
    const label = document.getElementById("tutorial-progress-label");
    if (label) {
      label.textContent = `Progreso: ${this.estado.completed ? 100 : this.estado.progressPct}%`;
    }
  }

  // --------------------------------------------------------------------------
  // Estructura del overlay
  // --------------------------------------------------------------------------
  private crearEstructura() {
    if (this.root) return;
    inyectarEstilos();
    const root = document.createElement("div");
    root.id = "tut-root";
    root.className = "tut-hidden";

    const spotlight = document.createElement("div");
    spotlight.className = "tut-spotlight";
    spotlight.style.display = "none";

    const card = document.createElement("div");
    card.className = "tut-card";
    card.style.display = "none";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    card.setAttribute("aria-live", "polite");

    root.appendChild(spotlight);
    root.appendChild(card);
    document.body.appendChild(root);

    this.root = root;
    this.spotlight = spotlight;
    this.card = card;
  }

  // --------------------------------------------------------------------------
  // Definición de pasos
  // --------------------------------------------------------------------------
  private pasosCompletos(): TutorialStep[] {
    return [
      {
        id: "bienvenida",
        titulo: "Misión: convertite en archivista",
        texto:
          "Bienvenido a NÍNIVE. Vas a aprender a crear una biblioteca, organizar categorías, catalogar una ficha ISAD(G) y editarla en Markdown. Completá la misión para ganar XP e insignias. Todo se practica en memoria: no se escribe nada en tu disco.",
        centrado: true,
        insignia: "Primer paso",
        xp: 0
      },
      {
        id: "biblioteca",
        titulo: "1. Tu bóveda patrimonial",
        texto:
          "Todo empieza en BIBLIOTECA. Desde acá creás una carpeta raíz nueva o abrís una existente. Hacé clic en BIBLIOTECA para abrir sus opciones.",
        selector: "#menu-btn-biblioteca",
        xp: 10,
        insignia: "Explorador",
        objetivo: { selector: "#menu-btn-biblioteca", evento: "click" }
      },
      {
        id: "demo",
        titulo: "2. Probá sin miedo",
        texto:
          "Para practicar usaremos la Demo Calera 1888. Se carga solo en memoria: no se crea nada en tu disco. Hacé clic en la tarjeta Demo para cargarla.",
        selector: "#dash-demo",
        xp: 15,
        onEnter: () => {
          this.cerrarMenus();
          this.abrirDashboard();
        },
        objetivo: { selector: "#dash-demo", evento: "click" }
      },
      {
        id: "arbol",
        titulo: "3. El árbol de categorías",
        texto:
          "Acá ves las carpetas (categorías) y las fichas .md dentro de cada una. El número indica cuántas fichas contiene. Este árbol refleja lo que existe en tu biblioteca física.",
        selector: "#categories-tree-container",
        xp: 10,
        onEnter: () => this.asegurarBiblioteca()
      },
      {
        id: "inicio",
        titulo: "4. Creá una categoría",
        texto:
          "El menú INICIO reúne las acciones del día a día: nueva categoría, nuevo formulario y sincronizar disco. Hacé clic en INICIO para ver sus opciones.",
        selector: "#menu-btn-inicio",
        xp: 10,
        onEnter: () => {
          this.cerrarMenus();
          this.asegurarBiblioteca();
        },
        objetivo: { selector: "#menu-btn-inicio", evento: "click" }
      },
      {
        id: "formulario",
        titulo: "5. Nueva ficha de catalogación",
        texto:
          "El botón Formulario abre una ficha vacía con la estructura ISAD(G). Hacé clic en Formulario para continuar.",
        selector: "#btn-top-nuevo-form",
        xp: 15,
        insignia: "Organizador",
        onEnter: () => {
          this.cerrarMenus();
          this.asegurarBiblioteca();
        },
        objetivo: { selector: "#btn-top-nuevo-form", evento: "click" }
      },
      {
        id: "bloque1",
        titulo: "6. Área 1 — Identificación",
        texto:
          "Completá Código de referencia, Título, Fechas, Nivel de descripción, Volumen y soporte, Tipología y Categoría destino. Son los datos que identifican la unidad documental. Ya te dejamos un ejemplo cargado.",
        selector: "#form-bloque-1",
        xp: 15,
        onEnter: () => this.prepararFormulario()
      },
      {
        id: "bloque2",
        titulo: "7. Área 2 — Contexto",
        texto:
          "Registrá quién fabricó o produjo el bien (por ejemplo, Compañía Calera Sierras Bayas), su historia institucional y archivística, y la forma de ingreso a la colección.",
        selector: "#form-bloque-2",
        xp: 10,
        onEnter: () => this.prepararFormulario()
      },
      {
        id: "bloque3",
        titulo: "8. Área 3 — Contenido y estructura",
        texto:
          "Describí técnicamente el bien en Alcance y contenido, y completá valoración, nuevos ingresos y organización.",
        selector: "#form-bloque-3",
        xp: 10,
        onEnter: () => this.prepararFormulario()
      },
      {
        id: "bloque4",
        titulo: "9. Área 4 — Acceso y uso",
        texto:
          "Definí las condiciones de acceso y reproducción, la lengua/escritura, las características físicas y los instrumentos de descripción disponibles.",
        selector: "#form-bloque-4",
        xp: 10,
        onEnter: () => this.prepararFormulario()
      },
      {
        id: "bloque5",
        titulo: "10. Área 5 — Documentación asociada",
        texto:
          "Indicá dónde están los originales y las copias, y conectá fichas relacionadas con [[WikiLinks]]. También podés sumar notas de publicaciones.",
        selector: "#form-bloque-5",
        xp: 10,
        onEnter: () => this.prepararFormulario()
      },
      {
        id: "bloque6",
        titulo: "11. Área 6 — Notas y archivo digital",
        texto:
          "Sumá notas generales o coordenadas GPS y adjuntá imágenes, PDF, audio o video. Al guardar, los archivos se copian a adjuntos/ y se enlazan en la ficha.",
        selector: "#form-bloque-6",
        xp: 10,
        onEnter: () => this.prepararFormulario()
      },
      {
        id: "bloque7",
        titulo: "12. Área 7 — Control de la descripción",
        texto:
          "Dejá asentado quién catalogó, con qué reglas o normas y en qué fecha se elaboró la descripción.",
        selector: "#form-bloque-7",
        xp: 10,
        onEnter: () => this.prepararFormulario()
      },
      {
        id: "guardar",
        titulo: "13. Guardá tu ficha",
        texto:
          "Guardar Ficha (.md) genera el archivo Markdown con metadatos ISAD(G). En el tutorial lo simulamos en memoria. Hacé clic en Guardar Ficha.",
        selector: "#btn-guardar-ficha",
        xp: 25,
        insignia: "Catalogador",
        onEnter: () => this.prepararFormulario(),
        objetivo: {
          selector: "#btn-guardar-ficha",
          evento: "click",
          bloquear: true,
          onComplete: () => {
            this.fichaSimulada = ui().tutorialSimularGuardado?.() || null;
          }
        }
      },
      {
        id: "editor",
        titulo: "14. Editor y vista previa",
        texto:
          "A la izquierda editás el Markdown; a la derecha ves el resultado en vivo. La barra superior inserta formato, enlaces y guarda cambios.",
        selector: "#view-editor",
        xp: 15,
        insignia: "Editor",
        onEnter: () => this.abrirEditorSimulado()
      },
      {
        id: "editar",
        titulo: "15. Formato rápido",
        texto:
          "Desde EDITAR aplicás negrita, cursiva, encabezados, [[WikiLinks]] e imágenes ![[adjuntos/...]] sin escribir sintaxis. Hacé clic en EDITAR para ver sus opciones.",
        selector: "#menu-btn-editar",
        xp: 10,
        onEnter: () => {
          this.abrirEditorSimulado();
          this.cerrarMenus();
        },
        objetivo: { selector: "#menu-btn-editar", evento: "click" }
      },
      {
        id: "estado",
        titulo: "16. Barra de estado",
        texto:
          "Abajo ves la biblioteca activa, el archivo seleccionado y la codificación UTF-8. NÍNIVE es local-first: tus fichas son archivos .md que te pertenecen.",
        selector: "#status-bar",
        xp: 10,
        onEnter: () => this.cerrarMenus()
      },
      {
        id: "victoria",
        titulo: "¡Misión cumplida!",
        texto: "",
        centrado: true,
        xp: 0,
        insignia: "Tutorial completado"
      }
    ];
  }

  private pasosRapidos(): TutorialStep[] {
    const completos = this.pasosCompletos();
    const ids = ["bienvenida", "biblioteca", "demo", "formulario", "bloque1", "guardar", "editor", "victoria"];
    return completos.filter((s) => ids.includes(s.id));
  }

  // --------------------------------------------------------------------------
  // Helpers de navegación de la app
  // --------------------------------------------------------------------------
  private abrirDashboard() {
    document.getElementById("view-formulario")?.classList.add("hidden");
    document.getElementById("view-editor")?.classList.add("hidden");
    document.getElementById("view-dashboard")?.classList.remove("hidden");
  }

  private cerrarMenus() {
    document.querySelectorAll<HTMLElement>(".menu-container > div").forEach((m) => m.classList.add("hidden"));
  }

  private asegurarBiblioteca() {
    const estado = ui().getEstadoApp?.();
    if (!estado?.rutaBibliotecaActiva) {
      ui().cargarBibliotecaDemo?.();
    }
  }

  private prepararFormulario() {
    this.asegurarBiblioteca();
    const estado = ui().getEstadoApp?.();
    if (!estado || !estado.rutaBibliotecaActiva) return;

    const formVisible = !document.getElementById("view-formulario")?.classList.contains("hidden");
    if (!formVisible) ui().iniciarNuevoFormulario?.();

    const form = document.getElementById("active-catalog-form") as HTMLFormElement | null;
    if (!form) return;

    const setValor = (name: string, valor: string) => {
      const el = form.elements.namedItem(name) as
        | HTMLInputElement
        | HTMLTextAreaElement
        | HTMLSelectElement
        | null;
      if (el && !el.value) el.value = valor;
    };
    setValor("titulo", "Balanza de báscula de vagonetas (práctica)");
    setValor("fechas", "c. 1935 / 2026");
    setValor("nivel_descripcion", "Unidad documental simple");
    setValor("volumen_soporte", "1 fotografía B/N (18x24 cm) / TIFF 600 dpi");
    setValor("tipologia", "Elemento industrial / Maquinaria");
    setValor("productor", "Compañía Calera Sierras Bayas");
    setValor("historia_institucional", "Compañía dedicada a la explotación de calizas en Sierras Bayas.");
    setValor("historia_archivistica", "Documentación rescatada del archivo técnico de la planta.");
    setValor("forma_ingreso", "Relevamiento in situ");
    setValor(
      "alcance_contenido",
      "Balanza industrial de plataforma para pesaje de vagonetas en el circuito de calcinación. Estado de conservación regular."
    );
    setValor("valoracion", "Conservación permanente por valor histórico-técnico");
    setValor("nuevos_ingresos", "Serie cerrada");
    setValor("organizacion", "Cronológica por número de inventario");
    setValor("condiciones_acceso", "Consulta libre");
    setValor("condiciones_reproduccion", "Citar fuente / reproducción con autorización");
    setValor("lengua", "Español (es)");
    setValor("caracteristicas_fisicas", "Estructura metálica con desgaste superficial");
    setValor("instrumentos_descripcion", "Inventario digital del Laboratorio 3 — CREA");
    setValor("localizacion_originales", "In situ en Sierras Bayas");
    setValor("localizacion_copias", "Copia digital en la biblioteca NÍNIVE");
    setValor("unidades_relacionadas", "[[AR-SBA-PI-MAQ-0001]]");
    setValor("nota_publicaciones", "Ficha de práctica del tutorial");
    setValor("notas", "Datos de ejemplo del tutorial. No se escribe en disco.");
    setValor("nota_archivero", "Tutorial interactivo NÍNIVE");
    setValor("reglas_normas", "ISAD(G) 2ª ed. / Directrices TICCIH");

    const categoria = form.elements.namedItem("categoria") as HTMLSelectElement | null;
    if (categoria && !categoria.value && categoria.options.length > 0) {
      categoria.selectedIndex = 0;
    }
  }

  private abrirEditorSimulado() {
    if (!this.fichaSimulada) {
      this.fichaSimulada = ui().tutorialSimularGuardado?.() || null;
    }
    if (this.fichaSimulada) {
      ui().abrirArchivo?.(this.fichaSimulada.categoria, this.fichaSimulada.nombre);
    }
  }

  // --------------------------------------------------------------------------
  // Control del tutorial
  // --------------------------------------------------------------------------
  iniciar(modo: "full" | "quick" = "full") {
    inyectarEstilos();
    document.getElementById("tut-welcome")?.remove();
    this.mode = modo;
    this.steps = modo === "quick" ? this.pasosRapidos() : this.pasosCompletos();
    this.index = 0;
    this.activo = true;
    this.xpOtorgado = new Set();
    this.fichaSimulada = null;
    this.pasoScrolleado = -1;
    this.estado = this.cargarEstado();
    this.root?.classList.remove("tut-hidden");
    this.cerrarMenus();
    this.render();
  }

  iniciarRapido() {
    this.iniciar("quick");
  }

  reiniciarProgreso() {
    if (!window.confirm("¿Reiniciar el progreso del tutorial (XP, insignias y porcentaje)?")) return;
    this.estado = { ...ESTADO_DEFAULT, seenWelcome: true };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.estado));
    } catch {
      /* ignorar */
    }
    this.actualizarLabelProgreso();
    this.tutToast("Progreso del tutorial reiniciado");
  }

  private render() {
    if (!this.activo || !this.card || !this.root) return;
    this.limpiarObjetivoListener();
    const step = this.steps[this.index];
    if (!step) return this.cerrar(false);

    step.onEnter?.();
    this.objetivoCumplido = !step.objetivo;

    if (this.card) this.card.style.display = "block";

    if (step.id === "victoria") {
      this.otorgarRecompensa(step);
      this.renderVictoria(step);
      this.persistir({ completed: true, progressPct: 100, lastStep: this.index });
    } else {
      this.renderPaso(step);
    }

    this.reposicionar();
    requestAnimationFrame(() => this.reposicionar());

    if (step.objetivo) this.attachObjetivo(step.objetivo);

    this.persistir({
      lastStep: this.index,
      progressPct: Math.round(((this.index + 1) / this.steps.length) * 100)
    });
  }

  private contadorPaso(): string {
    return `PASO ${Math.min(this.index + 1, this.steps.length)}/${this.steps.length}`;
  }

  private barraProgreso(): string {
    const pct = Math.round(((this.index + 1) / this.steps.length) * 100);
    return `<div class="tut-progress"><div style="width:${pct}%"></div></div>`;
  }

  private botonesNavegacion(): string {
    return `
      <div class="tut-actions">
        <button class="tut-btn tut-btn--ghost" data-tut="salir">Salir</button>
        <span class="tut-spacer"></span>
        <button class="tut-btn" data-tut="prev" ${this.index === 0 ? "disabled" : ""}>Anterior</button>
        <button class="tut-btn tut-btn--primary" data-tut="next">${this.index === this.steps.length - 1 ? "Finalizar" : "Siguiente"}</button>
      </div>`;
  }

  private renderPaso(step: TutorialStep) {
    if (!this.card || !this.spotlight) return;
    this.spotlight.style.display = "block";
    const xp = step.xp ?? 0;
    const hint = step.objetivo
      ? `<div class="tut-hint" data-tut-hint><i class="ph-bold ph-cursor-click"></i> Objetivo: hacé clic en el elemento resaltado</div>`
      : "";

    this.card.className = "tut-card";
    this.card.innerHTML = `
      <div class="tut-row">
        <div class="tut-row" style="gap:8px">
          <span class="tut-kicker">${this.contadorPaso()}</span>
          ${xp > 0 ? `<span class="tut-xp">+${xp} XP</span>` : ""}
        </div>
        <button class="tut-close" data-tut="cerrar" title="Cerrar tutorial" aria-label="Cerrar tutorial">&times;</button>
      </div>
      <h3 class="tut-title">${this.escape(step.titulo)}</h3>
      <p class="tut-text">${this.escape(step.texto)}</p>
      ${this.barraProgreso()}
      ${hint}
      ${this.botonesNavegacion()}
    `;
    this.conectarBotones();
  }

  private renderVictoria(step: TutorialStep) {
    if (!this.spotlight || !this.card) return;
    this.spotlight.style.display = "none";
    this.card.className = "tut-card tut-card--center";

    const badges = this.estado.badges;
    const badgesHtml = badges.length
      ? badges
          .map((b) => {
            const info = BADGES[b] || { label: b, icon: "ph-medal" };
            return `<span class="tut-badge"><i class="ph-bold ${info.icon}"></i>${this.escape(info.label)}</span>`;
          })
          .join("")
      : `<span class="tut-badge"><i class="ph-bold ph-medal"></i>Tutorial iniciado</span>`;

    this.card.innerHTML = `
      <div class="tut-row">
        <span class="tut-kicker" style="color:#34d399">MISIÓN COMPLETA</span>
        <button class="tut-close" data-tut="cerrar" title="Cerrar tutorial" aria-label="Cerrar tutorial">&times;</button>
      </div>
      <h3 class="tut-title" style="font-size:18px">
        <i class="ph-bold ph-trophy" style="color:#fbbf24"></i> ${this.escape(step.titulo)}
      </h3>
      <p class="tut-text">
        Completaste el recorrido de NÍNIVE. Ya sabés crear una biblioteca, organizar categorías, catalogar fichas ISAD(G) y editarlas en Markdown.
      </p>
      <div class="tut-level">
        <span>Nivel alcanzado: <b>${nivelDe(this.estado.xp)}</b></span>
        <span><b>${this.estado.xp} XP</b> totales</span>
      </div>
      <div class="tut-badges">${badgesHtml}</div>
      ${this.barraProgreso()}
      <div class="tut-actions">
        <button class="tut-btn tut-btn--ghost" data-tut="salir">Cerrar</button>
        <span class="tut-spacer"></span>
        <button class="tut-btn" data-tut="reiniciar">Repetir tutorial</button>
      </div>
    `;
    this.conectarBotones();
    this.lanzarConfeti();
  }

  private conectarBotones() {
    if (!this.card) return;
    this.card.onclick = (ev) => {
      const target = ev.target as Element | null;
      const btn = target?.closest("[data-tut]") as HTMLElement | null;
      if (!btn) return;
      const accion = btn.dataset.tut;
      if (accion === "next") this.avanzar();
      else if (accion === "prev") this.retroceder();
      else if (accion === "salir" || accion === "cerrar") this.cerrar(false);
      else if (accion === "reiniciar") {
        this.cerrar(false);
        this.iniciar(this.mode);
      }
    };
  }

  private avanzar() {
    if (!this.activo) return;
    const step = this.steps[this.index];
    this.otorgarRecompensa(step);
    if (this.index >= this.steps.length - 1) {
      this.finalizar();
      return;
    }
    this.index++;
    this.render();
  }

  private retroceder() {
    if (!this.activo || this.index === 0) return;
    this.index--;
    this.render();
  }

  private otorgarRecompensa(step: TutorialStep | undefined) {
    if (!step) return;
    if (this.xpOtorgado.has(step.id)) return;
    this.xpOtorgado.add(step.id);
    const xp = step.xp ?? 0;
    const badges = new Set(this.estado.badges);
    if (step.insignia) badges.add(step.insignia);
    this.persistir({ xp: this.estado.xp + xp, badges: Array.from(badges) });
  }

  private finalizar() {
    const step = this.steps[this.steps.length - 1];
    this.otorgarRecompensa(step);
    this.persistir({ completed: true, progressPct: 100, lastStep: this.index });
    this.activo = true;
    this.renderVictoria(step);
    this.persistir({ completed: true, progressPct: 100 });
  }

  private cerrar(completado: boolean) {
    this.limpiarObjetivoListener();
    this.activo = false;
    this.root?.classList.add("tut-hidden");
    if (this.spotlight) this.spotlight.style.display = "none";
    if (this.card) {
      this.card.style.display = "none";
      this.card.className = "tut-card";
    }
    if (this.confetti) {
      this.confetti.remove();
      this.confetti = null;
    }
    if (completado) this.persistir({ completed: true, progressPct: 100 });
  }

  // --------------------------------------------------------------------------
  // Objetivos interactivos
  // --------------------------------------------------------------------------
  private attachObjetivo(objetivo: ObjetivoPaso) {
    this.objetivoTipo = objetivo.evento;
    this.objetivoHandler = (ev: Event) => {
      if (!this.activo || this.objetivoCumplido) return;
      const target = ev.target;
      if (!(target instanceof Element)) return;
      if (!target.closest(objetivo.selector)) return;

      if (objetivo.bloquear) {
        ev.preventDefault();
        ev.stopPropagation();
      }
      this.objetivoCumplido = true;
      objetivo.onComplete?.();
      this.marcarObjetivoCumplido();
      const indiceActual = this.index;
      window.setTimeout(() => {
        if (this.activo && this.index === indiceActual) this.avanzar();
      }, 550);
    };
    document.addEventListener(objetivo.evento, this.objetivoHandler, true);
  }

  private limpiarObjetivoListener() {
    if (this.objetivoHandler && this.objetivoTipo) {
      document.removeEventListener(this.objetivoTipo, this.objetivoHandler, true);
    }
    this.objetivoHandler = null;
    this.objetivoTipo = null;
  }

  private marcarObjetivoCumplido() {
    const hint = this.card?.querySelector("[data-tut-hint]");
    if (hint) {
      hint.classList.add("tut-hint--ok");
      hint.innerHTML = `<i class="ph-bold ph-check-circle"></i> Objetivo cumplido, avanzando...`;
    }
  }

  // --------------------------------------------------------------------------
  // Posicionamiento
  // --------------------------------------------------------------------------
  private reposicionar() {
    if (!this.activo || !this.spotlight || !this.card) return;
    const step = this.steps[this.index];
    if (!step) return;

    const centrar = () => {
      this.spotlight!.style.display = "none";
      this.card!.classList.add("tut-card--center");
      this.card!.style.left = "";
      this.card!.style.top = "";
    };

    if (step.centrado || !step.selector) {
      centrar();
      return;
    }

    const el = document.querySelector<HTMLElement>(step.selector);
    if (!el) {
      centrar();
      return;
    }

    // Al cambiar de paso, llevamos el elemento resaltado a la vista una sola vez.
    // (No repetirlo en cada scroll evita un bucle de reposicionamiento.)
    if (this.pasoScrolleado !== this.index) {
      this.pasoScrolleado = this.index;
      el.scrollIntoView({ block: "center", inline: "nearest" });
    }

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      centrar();
      return;
    }

    const pad = 6;
    this.card.classList.remove("tut-card--center");
    this.spotlight.style.display = "block";
    this.spotlight.style.left = `${rect.left - pad}px`;
    this.spotlight.style.top = `${rect.top - pad}px`;
    this.spotlight.style.width = `${rect.width + pad * 2}px`;
    this.spotlight.style.height = `${rect.height + pad * 2}px`;

    const margin = 14;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cw = this.card.offsetWidth || 360;
    const ch = this.card.offsetHeight || 240;

    let top = rect.bottom + margin;
    if (top + ch > vh - 8) top = rect.top - ch - margin;
    if (top < 8) top = Math.max(8, (vh - ch) / 2);

    let left = rect.left + rect.width / 2 - cw / 2;
    left = Math.max(8, Math.min(vw - cw - 8, left));

    this.card.style.left = `${left}px`;
    this.card.style.top = `${top}px`;
  }

  // --------------------------------------------------------------------------
  // Teclado y utilidades
  // --------------------------------------------------------------------------
  private onKeyDown(ev: KeyboardEvent) {
    if (ev.key === "F1") {
      ev.preventDefault();
      this.iniciar("full");
      return;
    }
    if (ev.key === "F2") {
      ev.preventDefault();
      this.iniciar("quick");
      return;
    }
    if (!this.activo) return;
    if (ev.key === "Escape") {
      ev.preventDefault();
      this.cerrar(false);
      return;
    }
    const editable = document.activeElement;
    const escribiendo =
      editable instanceof HTMLInputElement ||
      editable instanceof HTMLTextAreaElement ||
      editable instanceof HTMLSelectElement;
    if (escribiendo) return;
    if (ev.key === "ArrowRight") {
      ev.preventDefault();
      this.avanzar();
    } else if (ev.key === "ArrowLeft") {
      ev.preventDefault();
      this.retroceder();
    }
  }

  private escape(texto: string): string {
    return texto
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  private lanzarConfeti() {
    if (this.confetti) return;
    const cont = document.createElement("div");
    cont.className = "tut-confetti";
    const colores = ["#3b82f6", "#22d3ee", "#f59e0b", "#34d399", "#a78bfa", "#f472b6"];
    for (let i = 0; i < 70; i++) {
      const p = document.createElement("span");
      p.style.left = `${Math.random() * 100}%`;
      p.style.background = colores[Math.floor(Math.random() * colores.length)];
      p.style.animationDuration = `${1.8 + Math.random() * 1.6}s`;
      p.style.animationDelay = `${Math.random() * 0.5}s`;
      p.style.transform = `rotate(${Math.random() * 360}deg)`;
      cont.appendChild(p);
    }
    document.body.appendChild(cont);
    this.confetti = cont;
    window.setTimeout(() => {
      cont.remove();
      if (this.confetti === cont) this.confetti = null;
    }, 4200);
  }

  private tutToast(msg: string) {
    const el = document.createElement("div");
    el.style.cssText =
      "position:fixed;right:24px;bottom:40px;z-index:10001;padding:10px 14px;border-radius:10px;" +
      "background:#0f172a;border:1px solid #334155;color:#e2e8f0;font-size:12px;" +
      "box-shadow:0 12px 30px rgba(0,0,0,.5);font-family:Inter,system-ui,sans-serif;";
    el.textContent = msg;
    document.body.appendChild(el);
    window.setTimeout(() => el.remove(), 2800);
  }

  // --------------------------------------------------------------------------
  // Bienvenida de primer arranque
  // --------------------------------------------------------------------------
  private mostrarBienvenida() {
    if (this.activo || document.getElementById("tut-welcome")) return;
    inyectarEstilos();

    const backdrop = document.createElement("div");
    backdrop.id = "tut-welcome";
    backdrop.className = "tut-welcome-backdrop";
    backdrop.innerHTML = `
      <div class="tut-welcome-card" role="dialog" aria-modal="true" aria-labelledby="tut-welcome-title">
        <div class="tut-welcome-icon"><i class="ph-bold ph-game-controller"></i></div>
        <h2 id="tut-welcome-title">¿Querés hacer el tutorial?</h2>
        <p>
          Es un recorrido interactivo tipo videojuego: vas a crear una biblioteca de práctica,
          catalogar una ficha ISAD(G) y editarla en Markdown, ganando XP e insignias.
          Todo se practica en memoria y no modifica tus carpetas reales.
        </p>
        <div class="tut-actions">
          <button class="tut-btn tut-btn--ghost" data-welcome="no">Ahora no</button>
          <span class="tut-spacer"></span>
          <button class="tut-btn" data-welcome="quick">Tutorial rápido</button>
          <button class="tut-btn tut-btn--primary" data-welcome="full">Empezar</button>
        </div>
      </div>`;

    backdrop.addEventListener("click", (ev) => {
      const target = ev.target as Element | null;
      const btn = target?.closest("[data-welcome]") as HTMLElement | null;
      if (!btn) return;
      const accion = btn.dataset.welcome;
      this.persistir({ seenWelcome: true });
      backdrop.remove();
      if (accion === "full") this.iniciar("full");
      else if (accion === "quick") this.iniciar("quick");
    });

    document.body.appendChild(backdrop);
  }

  public mostrarMenuAyuda() {
    this.iniciar("full");
  }
}

const engine = new TutorialEngine();

(window as any).tutorial = {
  iniciar: () => engine.iniciar("full"),
  iniciarRapido: () => engine.iniciar("quick"),
  reiniciarProgreso: () => engine.reiniciarProgreso(),
  ayuda: () => engine.mostrarMenuAyuda()
};

export {};
