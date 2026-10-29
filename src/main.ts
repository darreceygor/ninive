// src/main.ts
let invoke: any = null;
let dialogOpen: any = null;
let dialogSave: any = null;

// Detección segura del entorno Tauri v2
try {
  import("@tauri-apps/api/core").then(m => { invoke = m.invoke; });
  import("@tauri-apps/plugin-dialog").then(m => {
    dialogOpen = m.open;
    dialogSave = m.save;
  });
} catch (_) {
  console.warn("Tauri API no detectada, operando en modo híbrido.");
}

interface ElementoArchivo {
  nombre: string;
  ruta_relativa: string;
  contenido: string;
}

interface CategoriaNodo {
  nombre: string;
  archivos: ElementoArchivo[];
}

let rutaBibliotecaActiva: string | null = null;
let categoriaSeleccionada: string | null = null;
let archivoSeleccionadoRuta: string | null = null;
let bovedaCategorias: CategoriaNodo[] = [];
let currentMode: "dashboard" | "form" | "editor" = "dashboard";

// Datos DEMO de respaldo (Calera 1888)
const DEMO_INICIAL: CategoriaNodo[] = [
  {
    nombre: "01_Documentos_Tecnicos",
    archivos: [
      {
        nombre: "AR-SBA-PI-DOC-0001.md",
        ruta_relativa: "01_Documentos_Tecnicos/AR-SBA-PI-DOC-0001.md",
        contenido: `---
cod_referencia: "AR-SBA-PI-DOC-0001"
titulo: "Manual de operación trituradora Krupp"
fechas: "1936 / 2026"
nivel_descripcion: "Unidad documental simple"
productor: "Fried. Krupp Grusonwerk AG"
archivo_adjunto: "adjuntos/manual_krupp.jpg"
---
# Manual de operación trituradora Krupp
Contiene tablas de calibración de apertura de mandíbulas y engrase forzado.
![[adjuntos/manual_krupp.jpg]]`
      }
    ]
  },
  {
    nombre: "02_Maquinaria_e_Instalaciones",
    archivos: [
      {
        nombre: "AR-SBA-PI-MAQ-0001.md",
        ruta_relativa: "02_Maquinaria_e_Instalaciones/AR-SBA-PI-MAQ-0001.md",
        contenido: `---
cod_referencia: "AR-SBA-PI-MAQ-0001"
titulo: "Motor diésel estacionario Deutz"
fechas: "c. 1928"
nivel_descripcion: "Unidad documental simple"
productor: "Gasmotoren-Fabrik Deutz AG"
archivo_adjunto: "adjuntos/motor_deutz.jpg"
---
# Motor diésel estacionario Deutz
Motor monocilíndrico horizontal de 120 HP a 300 RPM con volante gemelo.
![[adjuntos/motor_deutz.jpg]]`
      }
    ]
  }
];

// ============================================================================
// FUNCIONES DE BIBLIOTECA
// ============================================================================
export async function accionCrearBiblioteca() {
  let rutaSeleccionada: string | null = null;

  if (dialogOpen) {
    try {
      const res = await dialogOpen({ directory: true, multiple: false, title: "Seleccionar carpeta para la Biblioteca" });
      if (res && typeof res === "string") rutaSeleccionada = res;
    } catch (e) {
      console.warn("Fallo en selector nativo:", e);
    }
  }

  if (!rutaSeleccionada) {
    const manual = prompt("Ruta base donde crear la carpeta:", "C:/Patrimonio/Bovedas");
    if (!manual) return;
    rutaSeleccionada = manual;
  }

  const nombreBoveda = prompt("Ingresá el nombre de la nueva biblioteca:", "Calera_1888_Patrimonio");
  if (!nombreBoveda) return;

  const rutaCompleta = `${rutaSeleccionada.replace(/[\\/]$/, "")}\\${nombreBoveda.trim()}`;

  if (invoke) {
    try {
      await invoke("crear_biblioteca", { rutaRaiz: rutaCompleta });
    } catch (err) {
      console.warn("Error en comando Rust crear_biblioteca:", err);
    }
  }

  rutaBibliotecaActiva = rutaCompleta;
  bovedaCategorias = [];
  actualizarUIBiblioteca();
  renderizarArbol();
  mostrarToast(`Biblioteca creada en: ${rutaCompleta}`);
}

export async function accionCargarBiblioteca() {
  let rutaSeleccionada: string | null = null;

  if (dialogOpen) {
    try {
      const res = await dialogOpen({ directory: true, multiple: false, title: "Abrir Biblioteca existente" });
      if (res && typeof res === "string") rutaSeleccionada = res;
    } catch (e) {
      console.warn("Fallo en diálogo:", e);
    }
  }

  if (!rutaSeleccionada) {
    const manual = prompt("Ingresá la ruta de la biblioteca en disco:", "C:/Documentos/Bovedas/calera-patrimonio");
    if (!manual) return;
    rutaSeleccionada = manual;
  }

  rutaBibliotecaActiva = rutaSeleccionada;

  if (invoke) {
    try {
      bovedaCategorias = await invoke("leer_biblioteca_completa", { rutaRaiz: rutaBibliotecaActiva });
    } catch (err) {
      console.warn("No se pudo leer disco vía Rust, cargando estructura vacía:", err);
      bovedaCategorias = [];
    }
  } else {
    bovedaCategorias = [];
  }

  actualizarUIBiblioteca();
  renderizarArbol();
  mostrarToast(`Biblioteca cargada: ${rutaBibliotecaActiva}`);
}

export function cargarBibliotecaDemo() {
  rutaBibliotecaActiva = "C:/Patrimonio/Calera_1888_Sierras_Bayas";
  bovedaCategorias = JSON.parse(JSON.stringify(DEMO_INICIAL));
  actualizarUIBiblioteca();
  renderizarArbol();
  mostrarToast("Biblioteca demostrativa Calera 1888 cargada");
}

function actualizarUIBiblioteca() {
  const subtext = document.getElementById("window-subtext");
  if (subtext) subtext.textContent = `Bóveda: ${rutaBibliotecaActiva}`;

  const badge = document.getElementById("badge-vault-status");
  if (badge) {
    badge.className = "text-[11px] px-2 py-0.5 rounded bg-desktop-menubar text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5";
    badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Bóveda Conectada`;
  }

  const rootTitle = document.getElementById("sidebar-root-title");
  if (rootTitle && rutaBibliotecaActiva) {
    rootTitle.textContent = rutaBibliotecaActiva.split(/[\\/]/).pop() || "Biblioteca";
  }

  // Habilitar menú INICIO
  const btnInicio = document.getElementById("menu-btn-inicio") as HTMLButtonElement | null;
  if (btnInicio) {
    btnInicio.disabled = false;
    btnInicio.classList.remove("text-slate-500", "cursor-not-allowed");
    btnInicio.classList.add("text-slate-200", "hover:bg-desktop-hover");
  }

  const btnExportar = document.getElementById("menu-item-exportar") as HTMLButtonElement | null;
  if (btnExportar) {
    btnExportar.disabled = false;
    btnExportar.classList.remove("text-slate-500", "cursor-not-allowed");
    btnExportar.classList.add("text-slate-200");
  }

  const btnTopForm = document.getElementById("btn-top-nuevo-form") as HTMLButtonElement | null;
  if (btnTopForm) {
    btnTopForm.disabled = false;
    btnTopForm.classList.remove("bg-blue-600/50", "text-slate-400", "cursor-not-allowed");
    btnTopForm.classList.add("bg-blue-600/80", "text-white", "hover:bg-blue-600");
  }

  const btnSideCat = document.getElementById("btn-side-nueva-cat") as HTMLButtonElement | null;
  const btnSideDoc = document.getElementById("btn-side-nuevo-doc") as HTMLButtonElement | null;
  if (btnSideCat) { btnSideCat.disabled = false; btnSideCat.classList.remove("text-slate-600", "cursor-not-allowed"); btnSideCat.classList.add("text-slate-300", "hover:text-amber-400"); }
  if (btnSideDoc) { btnSideDoc.disabled = false; btnSideDoc.classList.remove("text-slate-600", "cursor-not-allowed"); btnSideDoc.classList.add("text-slate-300", "hover:text-blue-400"); }
}

// ============================================================================
// EXPLORADOR Y CATEGORÍAS
// ============================================================================
export async function accionNuevaCategoria() {
  if (!rutaBibliotecaActiva) {
    alert("Primero debés abrir o crear una biblioteca.");
    return;
  }

  const nombre = prompt("Nombre de la nueva categoría (subcarpeta):");
  if (!nombre) return;
  const catSanitizada = nombre.trim().replace(/[\\/:*?"<>| ]/g, "_");

  if (invoke) {
    try {
      await invoke("crear_categoria", { rutaRaiz: rutaBibliotecaActiva, nombreCategoria: catSanitizada });
    } catch (e) {
      console.warn("Aviso Rust:", e);
    }
  }

  bovedaCategorias.push({ nombre: catSanitizada, archivos: [] });
  renderizarArbol();
  poblarSelectorCategorias();
  mostrarToast(`Categoría "${catSanitizada}" lista.`);
}

export async function recargarExploradorCategorias() {
  if (!rutaBibliotecaActiva) return;
  if (invoke) {
    try {
      bovedaCategorias = await invoke("leer_biblioteca_completa", { rutaRaiz: rutaBibliotecaActiva });
    } catch (_) {}
  }
  renderizarArbol();
  poblarSelectorCategorias();
  mostrarToast("Directorio sincronizado");
}

function renderizarArbol() {
  const cont = document.getElementById("categories-tree-container");
  if (!cont) return;
  cont.innerHTML = "";

  if (!rutaBibliotecaActiva) {
    cont.innerHTML = `<div class="p-4 text-center text-slate-500 text-xs">Sin biblioteca seleccionada.</div>`;
    return;
  }

  let totalDocs = 0;
  bovedaCategorias.forEach((cat, idx) => {
    totalDocs += cat.archivos.length;
    const catDiv = document.createElement("div");
    catDiv.className = "rounded-md overflow-hidden mb-1";
    catDiv.innerHTML = `
      <div onclick="window.ui.toggleCat('${idx}')" class="flex items-center justify-between px-2 py-1.5 rounded hover:bg-slate-800 cursor-pointer text-xs text-slate-300 font-semibold">
        <div class="flex items-center space-x-2 truncate">
          <i class="ph-bold ph-caret-down text-[10px] text-slate-400"></i>
          <i class="ph-bold ph-folder text-amber-400"></i>
          <span class="truncate">${cat.nombre}</span>
        </div>
        <span class="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400 font-mono">${cat.archivos.length}</span>
      </div>
      <div id="cat-body-${idx}" class="pl-4 pr-1 py-0.5 space-y-0.5 border-l border-slate-700 ml-3">
        ${cat.archivos.length === 0 ? '<div class="text-[11px] text-slate-500 py-1 italic">Sin fichas</div>' :
          cat.archivos.map(a => `
            <div onclick="window.ui.abrirArchivo('${cat.nombre}', '${a.nombre}')" class="flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer text-slate-300 hover:bg-slate-800 ${archivoSeleccionadoRuta === a.ruta_relativa ? 'bg-blue-600/30 text-blue-200' : ''}">
              <div class="flex items-center space-x-1.5 truncate">
                <i class="ph ph-file-text text-slate-400"></i>
                <span class="truncate text-[11px]">${a.nombre}</span>
              </div>
            </div>
          `).join('')}
      </div>
    `;
    cont.appendChild(catDiv);
  });

  const stat = document.getElementById("stat-total-docs");
  if (stat) stat.innerHTML = `<i class="ph ph-files text-slate-500"></i> ${totalDocs} documentos cargados`;
  poblarSelectorCategorias();
}

function poblarSelectorCategorias() {
  const sel = document.getElementById("f-categoria") as HTMLSelectElement | null;
  if (!sel) return;
  if (bovedaCategorias.length === 0) {
    sel.innerHTML = '<option value="">(Crea primero una categoría)</option>';
    return;
  }
  sel.innerHTML = bovedaCategorias.map(c => `<option value="${c.nombre}">${c.nombre}</option>`).join('');
}

// ============================================================================
// NAVEGACIÓN Y ACCIONES DEL EDITOR/FORMULARIO
// ============================================================================
export function abrirArchivo(catNombre: string, archNombre: string) {
  const cat = bovedaCategorias.find(c => c.nombre === catNombre);
  if (!cat) return;
  const arch = cat.archivos.find(a => a.nombre === archNombre);
  if (!arch) return;

  categoriaSeleccionada = catNombre;
  archivoSeleccionadoRuta = arch.ruta_relativa;
  currentMode = "editor";

  document.getElementById("view-dashboard")?.classList.add("hidden");
  document.getElementById("view-formulario")?.classList.add("hidden");
  document.getElementById("view-editor")?.classList.remove("hidden");

  const tab = document.getElementById("editor-tab-filename");
  if (tab) tab.textContent = arch.nombre;

  const input = document.getElementById("raw-markdown-input") as HTMLTextAreaElement | null;
  if (input) {
    input.value = arch.contenido;
    actualizarPrevisualizacionMarkdown();
  }

  const btnEdit = document.getElementById("menu-btn-editar") as HTMLButtonElement | null;
  if (btnEdit) {
    btnEdit.disabled = false;
    btnEdit.classList.remove("text-slate-500", "cursor-not-allowed");
    btnEdit.classList.add("text-slate-200", "hover:bg-desktop-hover");
  }

  renderizarArbol();
}

export function iniciarNuevoFormulario() {
  if (!rutaBibliotecaActiva) {
    alert("Debés crear o cargar una biblioteca primero.");
    return;
  }
  if (bovedaCategorias.length === 0) {
    alert("Creá al menos una categoría (carpeta) antes de catalogar una ficha.");
    accionNuevaCategoria();
    return;
  }

  currentMode = "form";
  document.getElementById("view-dashboard")?.classList.add("hidden");
  document.getElementById("view-editor")?.classList.add("hidden");
  document.getElementById("view-formulario")?.classList.remove("hidden");

  const sufijo = Math.floor(1000 + Math.random() * 9000);
  (document.getElementById("f-cod-ref") as HTMLInputElement).value = `AR-SBA-PI-REG-${sufijo}`;
  (document.getElementById("f-titulo") as HTMLInputElement).value = "";
  (document.getElementById("f-fechas") as HTMLInputElement).value = "2026";
  (document.getElementById("f-productor") as HTMLInputElement).value = "";
  (document.getElementById("f-alcance") as HTMLTextAreaElement).value = "";
  (document.getElementById("f-adjunto") as HTMLInputElement).value = "";

  const btnForm = document.getElementById("menu-btn-formulario") as HTMLButtonElement | null;
  if (btnForm) {
    btnForm.disabled = false;
    btnForm.classList.remove("text-slate-500", "cursor-not-allowed");
    btnForm.classList.add("text-slate-200", "hover:bg-desktop-hover");
  }
}

export async function guardarFichaDesdeFormulario() {
  if (!rutaBibliotecaActiva) return;

  const cod = (document.getElementById("f-cod-ref") as HTMLInputElement).value.trim();
  const tit = (document.getElementById("f-titulo") as HTMLInputElement).value.trim() || "[Sin título]";
  const fec = (document.getElementById("f-fechas") as HTMLInputElement).value.trim();
  const catNom = (document.getElementById("f-categoria") as HTMLSelectElement).value;
  const niv = (document.getElementById("f-nivel") as HTMLSelectElement).value;
  const prod = (document.getElementById("f-productor") as HTMLInputElement).value.trim() || "No identificado";
  const ing = (document.getElementById("f-ingreso") as HTMLInputElement).value.trim();
  const alc = (document.getElementById("f-alcance") as HTMLTextAreaElement).value.trim();
  const adj = (document.getElementById("f-adjunto") as HTMLInputElement).value.trim();
  const rel = (document.getElementById("f-relacionados") as HTMLInputElement).value.trim();

  const md = `---
cod_referencia: "${cod}"
titulo: "${tit}"
fechas: "${fec}"
nivel_descripcion: "${niv}"
productor: "${prod}"
forma_ingreso: "${ing}"
archivo_adjunto: "${adj}"
unidades_relacionadas: "${rel}"
tags:
  - isad-g
  - patrimonio-industrial
---

# ${tit}
> **Código:** \`${cod}\` | **Productor:** ${prod}

## 1. Área de Identificación
- **Fechas:** ${fec}
- **Nivel:** ${niv}

## 3. Alcance y Contenido
${alc}

${adj ? `![[${adj}]]` : ""}
`;

  if (invoke) {
    try {
      await invoke("guardar_ficha_en_categoria", {
        rutaRaiz: rutaBibliotecaActiva,
        categoria: catNom,
        nombreArchivo: `${cod}.md`,
        contenido: md
      });
    } catch (e) {
      console.warn("Fallo en guardado Rust:", e);
    }
  }

  // Guardar en memoria local
  const cat = bovedaCategorias.find(c => c.nombre === catNom);
  if (cat) {
    const archIdx = cat.archivos.findIndex(a => a.nombre === `${cod}.md`);
    const elem = { nombre: `${cod}.md`, ruta_relativa: `${catNom}/${cod}.md`, contenido: md };
    if (archIdx >= 0) cat.archivos[archIdx] = elem;
    else cat.archivos.push(elem);
  }

  mostrarToast(`Ficha guardada: ${catNom}/${cod}.md`);
  renderizarArbol();
  abrirArchivo(catNom, `${cod}.md`);
}

export async function guardarEdicionArchivoActual() {
  if (!rutaBibliotecaActiva || !categoriaSeleccionada || !archivoSeleccionadoRuta) return;
  const editor = document.getElementById("raw-markdown-input") as HTMLTextAreaElement | null;
  if (!editor) return;

  const nom = archivoSeleccionadoRuta.split("/").pop() || "";
  if (invoke) {
    try {
      await invoke("guardar_ficha_en_categoria", {
        rutaRaiz: rutaBibliotecaActiva,
        categoria: categoriaSeleccionada,
        nombreArchivo: nom,
        contenido: editor.value
      });
    } catch (_) {}
  }

  const cat = bovedaCategorias.find(c => c.nombre === categoriaSeleccionada);
  const arch = cat?.archivos.find(a => a.nombre === nom);
  if (arch) arch.contenido = editor.value;

  mostrarToast(`Cambios guardados en ${nom}`);
}

export function actualizarPrevisualizacionMarkdown() {
  const ed = document.getElementById("raw-markdown-input") as HTMLTextAreaElement | null;
  const prev = document.getElementById("rendered-markdown-content");
  if (!ed || !prev) return;
  const raw = ed.value;

  prev.innerHTML = raw
    .replace(/^---([\s\S]*?)---/m, '<div class="p-3 mb-3 bg-slate-900 border border-slate-700 text-amber-300 font-mono text-[11px] whitespace-pre-wrap rounded">$1</div>')
    .replace(/^# (.*$)/gim, '<h1 class="text-xl font-bold text-slate-100 border-b border-slate-700 pb-2 mb-3">$1</h1>')
    .replace(/^## (.*$)/gim, '<h2 class="text-base font-bold text-amber-400 mt-4 mb-2">$1</h2>')
    .replace(/\!\[\[(.*?)\]\]/g, '<div class="p-2 border border-slate-700 rounded bg-slate-900 text-xs text-emerald-400 font-mono">🖼️ $1</div>')
    .replace(/\[\[(.*?)\]\]/g, '<span class="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono text-xs border border-indigo-500/30">🔗 $1</span>')
    .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-white">$1</strong>')
    .replace(/\*(.*?)\*/g, '<em class="italic text-slate-300">$1</em>')
    .replace(/\n/g, "<br>");
}

export function insertarFormatoMarkdown(prefix: string, suffix: string, placeholder: string) {
  const ed = document.getElementById("raw-markdown-input") as HTMLTextAreaElement | null;
  if (!ed) return;
  const s = ed.selectionStart;
  const e = ed.selectionEnd;
  const t = ed.value.substring(s, e) || placeholder;
  ed.value = ed.value.substring(0, s) + prefix + t + suffix + ed.value.substring(e);
  actualizarPrevisualizacionMarkdown();
  ed.focus();
}

function mostrarToast(msg: string) {
  const c = document.getElementById("toast-container");
  if (!c) return;
  const t = document.createElement("div");
  t.className = "px-3.5 py-2 rounded-lg text-xs bg-slate-900 border border-slate-700 text-slate-100 shadow-xl";
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// ============================================================================
// EXPOSICIÓN GLOBAL
// ============================================================================
(window as any).ui = {
  accionCrearBiblioteca,
  accionCargarBiblioteca,
  cargarBibliotecaDemo,
  accionNuevaCategoria,
  recargarExploradorCategorias,
  iniciarNuevoFormulario,
  guardarFichaDesdeFormulario,
  guardarEdicionArchivoActual,
  abrirArchivo,
  insertarFormatoMarkdown,
  actualizarPrevisualizacionMarkdown,
  toggleCat: (idx: string) => {
    document.getElementById(`cat-body-${idx}`)?.classList.toggle("hidden");
  }
};