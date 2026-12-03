// src/main.ts
import "./app.css";
import "@phosphor-icons/web/regular/style.css";
import "@phosphor-icons/web/bold/style.css";
import "@phosphor-icons/web/fill/style.css";
import { cargarPlantillaDemo, closeModal, openModal, toggleMenu, validarCamposFormulario } from "./ui-base";

let invoke: any = null;
let dialogOpen: any = null;
let dialogSave: any = null;
let convertFileSrc: ((ruta: string) => string) | null = null;

// Detección segura del entorno Tauri v2
try {
  import("@tauri-apps/api/core").then(m => {
    invoke = m.invoke;
    convertFileSrc = m.convertFileSrc;
  });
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
// Única categoría desplegada en el explorador (acordeón); null = todas colapsadas
let categoriaExpandida: string | null = null;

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
  // Al cargar una biblioteca, todas las categorías arrancan colapsadas
  categoriaExpandida = null;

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

  // FORMULARIO → Ver todos está disponible con cualquier biblioteca abierta
  habilitarMenuFormulario();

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
    const abierta = cat.nombre === categoriaExpandida;
    const catDiv = document.createElement("div");
    catDiv.className = "rounded-md overflow-hidden mb-1";
    catDiv.innerHTML = `
      <div data-click="window.ui.toggleCat('${idx}')" title="${abierta ? "Colapsar" : "Expandir"} categoría" class="flex items-center justify-between px-2 py-1.5 rounded hover:bg-slate-800 cursor-pointer text-xs font-semibold ${abierta ? "text-slate-100" : "text-slate-300"}">
        <div class="flex items-center space-x-2 truncate">
          <button type="button" aria-expanded="${abierta}" class="flex items-center justify-center w-4 h-4 rounded hover:bg-slate-700">
            <i class="ph-bold ${abierta ? "ph-caret-down" : "ph-caret-right"} text-[10px] text-slate-400"></i>
          </button>
          <i class="ph-bold ${abierta ? "ph-folder-open" : "ph-folder"} text-amber-400"></i>
          <span class="truncate">${cat.nombre}</span>
        </div>
        <span class="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400 font-mono">${cat.archivos.length}</span>
      </div>
      <div id="cat-body-${idx}" class="${abierta ? "" : "hidden "}pl-4 pr-1 py-0.5 space-y-0.5 border-l border-slate-700 ml-3">
        ${cat.archivos.length === 0 ? '<div class="text-[11px] text-slate-500 py-1 italic">Sin fichas</div>' :
          cat.archivos.map(a => `
            <div data-click="window.ui.abrirArchivo('${cat.nombre}', '${a.nombre}')" class="flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer text-slate-300 hover:bg-slate-800 ${archivoSeleccionadoRuta === a.ruta_relativa ? 'bg-blue-600/30 text-blue-200' : ''}">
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
export async function abrirArchivo(catNombre: string, archNombre: string) {
  const cat = bovedaCategorias.find(c => c.nombre === catNombre);
  if (!cat) return;
  const arch = cat.archivos.find(a => a.nombre === archNombre);
  if (!arch) return;

  // leer_biblioteca_completa solo lista nombres; el contenido se lee del disco al abrir
  if (typeof arch.contenido !== "string") {
    if (!invoke || !rutaBibliotecaActiva) return;
    try {
      arch.contenido = await invoke("leer_ficha", {
        rutaRaiz: rutaBibliotecaActiva,
        categoria: catNombre,
        nombreArchivo: archNombre
      });
    } catch (e) {
      alert(`No se pudo leer la ficha: ${e}`);
      return;
    }
  }

  categoriaSeleccionada = catNombre;
  archivoSeleccionadoRuta = arch.ruta_relativa;
  // La categoría de la ficha abierta queda desplegada (y las demás, cerradas)
  categoriaExpandida = catNombre;
  habilitarMenuFormulario();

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

  mostrarVistaFormulario(null);

  const form = document.getElementById("active-catalog-form") as HTMLFormElement;
  const catPrevia = (document.getElementById("f-categoria") as HTMLSelectElement).value;
  form.reset();
  if (catPrevia) (document.getElementById("f-categoria") as HTMLSelectElement).value = catPrevia;

  const sufijo = Math.floor(1000 + Math.random() * 9000);
  const hoy = new Date();
  (document.getElementById("f-cod-ref") as HTMLInputElement).value = `AR-SBA-PI-REG-${sufijo}`;
  (document.getElementById("f-fechas") as HTMLInputElement).value = String(hoy.getFullYear());
  (form.elements.namedItem("fecha_descripcion") as HTMLInputElement).value = hoy.toISOString().slice(0, 10);
  adjuntosPendientes = [];
  adjuntosExistentes = [];
  renderizarAdjuntosPendientes();
}

function habilitarMenuFormulario() {
  const btnForm = document.getElementById("menu-btn-formulario") as HTMLButtonElement | null;
  if (btnForm) {
    btnForm.disabled = false;
    btnForm.classList.remove("text-slate-500", "cursor-not-allowed");
    btnForm.classList.add("text-slate-200", "hover:bg-desktop-hover");
  }
}

// Muestra el formulario en modo alta (edicion = null) o en modo edición de una ficha existente
function mostrarVistaFormulario(edicion: { cat: string; archivo: string } | null) {
  fichaEnEdicion = edicion;
  document.getElementById("view-dashboard")?.classList.add("hidden");
  document.getElementById("view-editor")?.classList.add("hidden");
  document.getElementById("view-formulario")?.classList.remove("hidden");
  const titulo = document.getElementById("form-display-title");
  if (titulo) {
    titulo.textContent = edicion
      ? `Editando ficha: ${edicion.cat}/${edicion.archivo}`
      : "Nueva Ficha de Catalogación Patrimonial";
  }
  habilitarMenuFormulario();
}

export function cerrarFormulario() {
  const edicion = fichaEnEdicion;
  fichaEnEdicion = null;
  adjuntosPendientes = [];
  adjuntosExistentes = [];
  document.getElementById("view-formulario")?.classList.add("hidden");
  if (edicion) {
    // Volver al editor de la ficha que se estaba editando
    void abrirArchivo(edicion.cat, edicion.archivo);
    return;
  }
  document.getElementById("view-editor")?.classList.add("hidden");
  document.getElementById("view-dashboard")?.classList.remove("hidden");
}

// ============================================================================
// EDICIÓN POR FORMULARIO DE LA FICHA ABIERTA
// Lee el frontmatter YAML de la ficha y carga cada campo en el formulario.
// Al guardar, la ficha se regenera completa desde el formulario.
// ============================================================================
let fichaEnEdicion: { cat: string; archivo: string } | null = null;

function yamlUnquote(valor: string): string {
  const v = valor.trim();
  if (v.length >= 2 && v.startsWith('"') && v.endsWith('"')) {
    return v.slice(1, -1).replace(/\\(["\\n])/g, (_, c: string) => (c === "n" ? "\n" : c));
  }
  if (v.length >= 2 && v.startsWith("'") && v.endsWith("'")) {
    return v.slice(1, -1).replace(/''/g, "'");
  }
  return v;
}

function parsearFrontmatter(md: string): Record<string, string | string[]> {
  const datos: Record<string, string | string[]> = {};
  const m = md.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return datos;
  let claveLista: string | null = null;
  for (const linea of m[1].split(/\r?\n/)) {
    const item = linea.match(/^\s+-\s*(.*)$/);
    if (item && claveLista) {
      (datos[claveLista] as string[]).push(yamlUnquote(item[1]));
      continue;
    }
    const kv = linea.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    const [, clave, valor] = kv;
    if (valor === "") {
      datos[clave] = [];
      claveLista = clave;
    } else {
      datos[clave] = valor.trim() === "[]" ? [] : yamlUnquote(valor);
      claveLista = null;
    }
  }
  return datos;
}

export function editarFichaEnFormulario() {
  if (!rutaBibliotecaActiva || !categoriaSeleccionada || !archivoSeleccionadoRuta
      || document.getElementById("view-editor")?.classList.contains("hidden")) {
    mostrarToast("Abrí una ficha en el editor para editarla con el formulario.");
    return;
  }
  const editor = document.getElementById("raw-markdown-input") as HTMLTextAreaElement | null;
  if (!editor) return;
  const md = editor.value;
  const cat = categoriaSeleccionada;
  const archivo = archivoSeleccionadoRuta.split("/").pop() || "";

  if (!/^## 1\. Área de Identificación/m.test(md)) {
    const seguir = confirm(
      `"${archivo}" no fue creada con el formulario ISAD(G).\n\n` +
      "Se cargarán los campos que tenga en su encabezado YAML. Al guardar, el cuerpo de la ficha " +
      "se regenerará desde el formulario y se perderá el texto libre que no esté en los campos.\n\n¿Continuar?"
    );
    if (!seguir) return;
  }

  const datos = parsearFrontmatter(md);
  mostrarVistaFormulario({ cat, archivo });

  const form = document.getElementById("active-catalog-form") as HTMLFormElement;
  form.reset();
  for (const [clave] of AREAS_ISAD.flatMap(a => a.campos)) {
    if (clave === "archivo_adjunto") continue;
    const campo = form.elements.namedItem(clave) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
    const valor = datos[clave];
    if (!campo || typeof valor !== "string") continue;
    if (campo instanceof HTMLSelectElement && valor && ![...campo.options].some(o => o.value === valor)) {
      // Valor que no está entre las opciones: se agrega para no perderlo
      campo.add(new Option(valor, valor));
    }
    if (campo instanceof HTMLInputElement && campo.type === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(valor)) continue;
    campo.value = valor;
  }
  if (!datos.cod_referencia) {
    (document.getElementById("f-cod-ref") as HTMLInputElement).value = archivo.replace(/\.md$/i, "");
  }
  (document.getElementById("f-categoria") as HTMLSelectElement).value = cat;

  // Adjuntos ya presentes en la biblioteca: los del YAML más los ![[...]] del cuerpo
  const adjYaml = datos.archivo_adjunto;
  const deYaml = Array.isArray(adjYaml) ? adjYaml : adjYaml ? [adjYaml] : [];
  const delCuerpo = [...md.matchAll(/!\[\[(.*?)\]\]/g)].map(x => x[1]);
  adjuntosExistentes = [...new Set([...deYaml, ...delCuerpo].filter(Boolean))];
  adjuntosPendientes = [];
  renderizarAdjuntosPendientes();
}

// ============================================================================
// ADJUNTOS DEL FORMULARIO
// Se guardan las rutas absolutas elegidas; la copia a adjuntos/{categoría}/
// se hace recién al guardar la ficha, con la categoría destino definitiva.
// ============================================================================
let adjuntosPendientes: string[] = [];
// Adjuntos ya copiados en la biblioteca (rutas relativas), al editar una ficha existente
let adjuntosExistentes: string[] = [];

function nombreDeRuta(ruta: string): string {
  return ruta.split(/[\\/]/).pop() || ruta;
}

function renderizarAdjuntosPendientes() {
  const lista = document.getElementById("f-adjuntos-lista");
  if (!lista) return;
  lista.replaceChildren();
  if (adjuntosPendientes.length === 0 && adjuntosExistentes.length === 0) {
    const vacio = document.createElement("li");
    vacio.className = "text-[11px] text-slate-500 italic";
    vacio.textContent = "Sin archivos seleccionados";
    lista.appendChild(vacio);
    return;
  }
  const items = [
    ...adjuntosExistentes.map((ruta, i) => ({ ruta, etiqueta: ruta, origen: adjuntosExistentes, i })),
    ...adjuntosPendientes.map((ruta, i) => ({ ruta, etiqueta: nombreDeRuta(ruta), origen: adjuntosPendientes, i })),
  ];
  for (const { ruta, etiqueta, origen, i } of items) {
    const li = document.createElement("li");
    li.className = "flex items-center justify-between gap-2 px-2 py-1 rounded bg-slate-900 border border-desktop-border text-[11px]";
    li.title = origen === adjuntosExistentes ? `${ruta} (ya en la biblioteca)` : ruta;
    const nom = document.createElement("span");
    nom.className = `font-mono truncate ${origen === adjuntosExistentes ? "text-emerald-400" : "text-slate-300"}`;
    nom.textContent = etiqueta;
    const quitar = document.createElement("button");
    quitar.type = "button";
    quitar.title = "Quitar";
    quitar.className = "text-slate-500 hover:text-rose-400";
    quitar.innerHTML = '<i class="ph ph-x"></i>';
    quitar.onclick = () => {
      origen.splice(i, 1);
      renderizarAdjuntosPendientes();
    };
    li.append(nom, quitar);
    lista.appendChild(li);
  }
}

export async function seleccionarAdjuntos() {
  if (!dialogOpen) {
    mostrarToast("La selección de archivos requiere la aplicación de escritorio.");
    return;
  }
  try {
    const res = await dialogOpen({
      multiple: true,
      title: "Seleccionar archivos adjuntos",
      filters: [
        { name: "Multimedia y documentos", extensions: ["jpg", "jpeg", "png", "gif", "webp", "tif", "tiff", "pdf", "mp3", "wav", "ogg", "m4a", "mp4", "mov", "webm"] },
        { name: "Todos los archivos", extensions: ["*"] }
      ]
    });
    if (!res) return;
    const rutas: string[] = Array.isArray(res) ? res : [res];
    for (const r of rutas) {
      if (!adjuntosPendientes.includes(r)) adjuntosPendientes.push(r);
    }
    renderizarAdjuntosPendientes();
  } catch (e) {
    console.error(e);
    mostrarToast("No se pudo abrir el selector de archivos.");
  }
}

// Áreas ISAD(G) del formulario: [name del campo, etiqueta en la ficha .md]
const AREAS_ISAD: { titulo: string; campos: [string, string][] }[] = [
  {
    titulo: "1. Área de Identificación",
    campos: [
      ["cod_referencia", "1.1 Código de referencia"],
      ["titulo", "1.2 Título"],
      ["fechas", "1.3 Fecha(s)"],
      ["nivel_descripcion", "1.4 Nivel de descripción"],
      ["volumen_soporte", "1.5 Volumen y soporte"],
      ["tipologia", "Tipología patrimonial"],
    ],
  },
  {
    titulo: "2. Área de Contexto",
    campos: [
      ["productor", "2.1 Nombre del productor"],
      ["historia_institucional", "2.2 Historia institucional / Reseña biográfica"],
      ["historia_archivistica", "2.3 Historia archivística / Procedencia"],
      ["forma_ingreso", "2.4 Forma de ingreso"],
    ],
  },
  {
    titulo: "3. Área de Contenido y Estructura",
    campos: [
      ["alcance_contenido", "3.1 Alcance y contenido"],
      ["valoracion", "3.2 Valoración, selección y eliminación"],
      ["nuevos_ingresos", "3.3 Nuevos ingresos"],
      ["organizacion", "3.4 Organización"],
    ],
  },
  {
    titulo: "4. Área de Condiciones de Acceso y Uso",
    campos: [
      ["condiciones_acceso", "4.1 Condiciones de acceso"],
      ["condiciones_reproduccion", "4.2 Condiciones de reproducción"],
      ["lengua", "4.3 Lengua / Escritura"],
      ["caracteristicas_fisicas", "4.4 Características físicas y requisitos técnicos"],
      ["instrumentos_descripcion", "4.5 Instrumentos de descripción"],
    ],
  },
  {
    titulo: "5. Área de Documentación Asociada",
    campos: [
      ["localizacion_originales", "5.1 Existencia y localización de originales"],
      ["localizacion_copias", "5.2 Existencia y localización de copias"],
      ["unidades_relacionadas", "5.3 Unidades de descripción relacionadas"],
      ["nota_publicaciones", "5.4 Nota de publicaciones"],
    ],
  },
  {
    titulo: "6. Área de Notas y Archivo Digital",
    campos: [
      ["notas", "6.1 Notas generales / Coordenadas GPS"],
      ["archivo_adjunto", "Archivo digital asociado"],
    ],
  },
  {
    titulo: "7. Área de Control de la Descripción",
    campos: [
      ["nota_archivero", "7.1 Nota del archivero / Catalogador"],
      ["reglas_normas", "7.2 Reglas o normas utilizadas"],
      ["fecha_descripcion", "7.3 Fecha(s) de la descripción"],
    ],
  },
];

function yamlQuote(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, "\\n")}"`;
}

export async function guardarFichaDesdeFormulario() {
  if (!rutaBibliotecaActiva) return;

  const form = document.getElementById("active-catalog-form") as HTMLFormElement;
  if (!form.reportValidity()) {
    mostrarToast("Completá los campos obligatorios ISAD(G).");
    return;
  }

  const datos: Record<string, string> = {};
  new FormData(form).forEach((v, k) => { datos[k] = String(v).trim(); });

  const cod = datos.cod_referencia;
  const tit = datos.titulo;
  const catNom = datos.categoria;
  const edicion = fichaEnEdicion;
  const renombrada = !!edicion && (edicion.cat !== catNom || edicion.archivo !== `${cod}.md`);

  if (renombrada) {
    const existe = bovedaCategorias.find(c => c.nombre === catNom)?.archivos.some(a => a.nombre === `${cod}.md`);
    if (existe && !confirm(`Ya existe ${catNom}/${cod}.md. ¿Reemplazarla con esta ficha?`)) return;
  }

  // Copia de adjuntos a adjuntos/{categoría}/ antes de escribir la ficha,
  // para que el .md nunca enlace archivos que no llegaron al disco.
  const adjuntos: string[] = [...adjuntosExistentes];
  if (adjuntosPendientes.length > 0) {
    if (!invoke) {
      mostrarToast("No se pueden copiar adjuntos fuera de la aplicación de escritorio.");
      return;
    }
    for (const origen of adjuntosPendientes) {
      try {
        adjuntos.push(await invoke("copiar_adjunto", {
          rutaRaiz: rutaBibliotecaActiva,
          rutaOrigen: origen,
          categoria: catNom
        }));
      } catch (e) {
        mostrarToast(`No se pudo copiar ${nombreDeRuta(origen)}: ${e}`);
        return;
      }
    }
  }

  const yaml = AREAS_ISAD.flatMap(a => a.campos)
    .map(([k]) => k === "archivo_adjunto"
      ? `${k}:${adjuntos.length ? adjuntos.map(r => `\n  - ${yamlQuote(r)}`).join("") : " []"}`
      : `${k}: ${yamlQuote(datos[k] ?? "")}`)
    .join("\n");

  const cuerpo = AREAS_ISAD.map(a => {
    const lineas = a.campos
      .filter(([k]) => k !== "archivo_adjunto")
      .map(([k, etiqueta]) => {
        const v = datos[k] || "—";
        return v.includes("\n") ? `**${etiqueta}:**\n${v}\n` : `- **${etiqueta}:** ${v}`;
      });
    if (a.campos.some(([k]) => k === "archivo_adjunto")) {
      lineas.push(adjuntos.length
        ? `- **Archivos digitales asociados:**\n\n${adjuntos.map(r => `![[${r}]]`).join("\n\n")}`
        : "- **Archivos digitales asociados:** —");
    }
    return `## ${a.titulo}\n${lineas.join("\n")}`;
  }).join("\n\n");

  const md = `---
${yaml}
tags:
  - isad-g
  - patrimonio-industrial
---

# ${tit}
> **Código:** \`${cod}\` | **Productor:** ${datos.productor}

${cuerpo}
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
      alert(`No se pudo guardar la ficha: ${e}`);
      return;
    }
    // Si cambió el código o la categoría, la ficha original se elimina (ya existe la nueva)
    if (renombrada && edicion) {
      try {
        await invoke("eliminar_ficha", {
          rutaRaiz: rutaBibliotecaActiva,
          categoria: edicion.cat,
          nombreArchivo: edicion.archivo
        });
      } catch (e) {
        mostrarToast(`Se guardó la nueva ficha, pero no se pudo eliminar ${edicion.archivo}: ${e}`);
      }
    }
  }

  if (renombrada && edicion) {
    const catOrig = bovedaCategorias.find(c => c.nombre === edicion.cat);
    if (catOrig) catOrig.archivos = catOrig.archivos.filter(a => a.nombre !== edicion.archivo);
  }
  fichaEnEdicion = null;
  adjuntosPendientes = [];
  adjuntosExistentes = [];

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

// ============================================================================
// VISOR DE ADJUNTOS (modal con galería de los ![[...]] de la ficha abierta)
// ============================================================================
const EXT_IMAGEN = /\.(jpe?g|png|gif|webp|bmp|svg|avif)$/i;
const EXT_VIDEO = /\.(mp4|webm|mov|m4v)$/i;
const EXT_AUDIO = /\.(mp3|wav|ogg|m4a|flac)$/i;
const EXT_PDF = /\.pdf$/i;

let visorAdjuntos: string[] = [];
let visorIdx = 0;

function iconoAdjunto(ruta: string): string {
  if (EXT_IMAGEN.test(ruta)) return "🖼️";
  if (EXT_VIDEO.test(ruta)) return "🎞️";
  if (EXT_AUDIO.test(ruta)) return "🔊";
  return "📄";
}

function urlAdjunto(rutaRelativa: string): string | null {
  if (!convertFileSrc || !rutaBibliotecaActiva) return null;
  const sep = rutaBibliotecaActiva.includes("\\") ? "\\" : "/";
  const raiz = rutaBibliotecaActiva.replace(/[\\/]+$/, "");
  return convertFileSrc(`${raiz}${sep}${rutaRelativa.replace(/[\\/]/g, sep)}`);
}

function aviso(texto: string): HTMLElement {
  const div = document.createElement("div");
  div.className = "text-center text-xs text-slate-400 space-y-2";
  div.innerHTML = '<i class="ph ph-file-dashed text-4xl block text-slate-600"></i>';
  const p = document.createElement("p");
  p.textContent = texto;
  div.appendChild(p);
  return div;
}

// Sin `lista`, recorre los ![[...]] de la ficha abierta; la galería pasa los de la categoría
function abrirVisorAdjuntos(ruta: string, lista?: string[]) {
  const ed = document.getElementById("raw-markdown-input") as HTMLTextAreaElement | null;
  const todos = lista ?? [...(ed?.value ?? "").matchAll(/!\[\[(.*?)\]\]/g)].map(m => m[1]);
  visorAdjuntos = [...new Set(todos)];
  if (!visorAdjuntos.includes(ruta)) visorAdjuntos.unshift(ruta);
  visorIdx = visorAdjuntos.indexOf(ruta);
  document.getElementById("modal-adjuntos")?.classList.remove("hidden");
  renderizarVisor();
}

function cerrarVisorAdjuntos() {
  document.getElementById("modal-adjuntos")?.classList.add("hidden");
  // Corta la reproducción de audio/video al cerrar
  document.getElementById("visor-contenido")?.replaceChildren();
}

function moverVisor(delta: number) {
  if (visorAdjuntos.length < 2) return;
  visorIdx = (visorIdx + delta + visorAdjuntos.length) % visorAdjuntos.length;
  renderizarVisor();
}

function renderizarVisor() {
  const ruta = visorAdjuntos[visorIdx];
  const cont = document.getElementById("visor-contenido");
  const tiras = document.getElementById("visor-miniaturas");
  if (!cont || !tiras || ruta === undefined) return;

  document.getElementById("visor-nombre")!.textContent = ruta;
  document.getElementById("visor-contador")!.textContent = `${visorIdx + 1} / ${visorAdjuntos.length}`;
  const varios = visorAdjuntos.length > 1;
  document.getElementById("visor-anterior")!.classList.toggle("hidden", !varios);
  document.getElementById("visor-siguiente")!.classList.toggle("hidden", !varios);

  const url = urlAdjunto(ruta);
  let el: HTMLElement;
  if (!url) {
    el = aviso("La vista de adjuntos requiere la aplicación de escritorio con una biblioteca abierta.");
  } else if (EXT_IMAGEN.test(ruta)) {
    const img = document.createElement("img");
    img.src = url;
    img.alt = ruta;
    img.className = "max-w-full max-h-full object-contain rounded shadow-lg";
    img.onerror = () => img.replaceWith(aviso(`No se encontró el archivo: ${ruta}`));
    el = img;
  } else if (EXT_VIDEO.test(ruta)) {
    const video = document.createElement("video");
    video.src = url;
    video.controls = true;
    video.className = "max-w-full max-h-full rounded";
    el = video;
  } else if (EXT_AUDIO.test(ruta)) {
    const audio = document.createElement("audio");
    audio.src = url;
    audio.controls = true;
    audio.className = "w-full max-w-md";
    el = audio;
  } else if (EXT_PDF.test(ruta)) {
    const frame = document.createElement("iframe");
    frame.src = url;
    frame.title = ruta;
    frame.className = "w-full h-full rounded bg-white";
    el = frame;
  } else {
    el = aviso("Vista previa no disponible para este tipo de archivo.");
  }
  cont.replaceChildren(el);

  tiras.classList.toggle("hidden", !varios);
  tiras.replaceChildren(...visorAdjuntos.map((r, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.title = r;
    b.className = `flex-shrink-0 w-16 h-16 rounded border-2 overflow-hidden bg-slate-950 flex items-center justify-center text-xl ${i === visorIdx ? "border-teal-400" : "border-transparent opacity-60 hover:opacity-100"}`;
    const u = urlAdjunto(r);
    if (u && EXT_IMAGEN.test(r)) {
      const img = document.createElement("img");
      img.src = u;
      img.className = "w-full h-full object-cover";
      b.appendChild(img);
    } else {
      b.textContent = iconoAdjunto(r);
    }
    b.onclick = () => { visorIdx = i; renderizarVisor(); };
    return b;
  }));
}

document.getElementById("rendered-markdown-content")?.addEventListener("click", (e) => {
  const chip = (e.target as HTMLElement).closest<HTMLElement>("[data-adjunto]");
  if (chip?.dataset.adjunto) abrirVisorAdjuntos(decodeURIComponent(chip.dataset.adjunto));
});
document.getElementById("visor-cerrar")?.addEventListener("click", cerrarVisorAdjuntos);
document.getElementById("visor-anterior")?.addEventListener("click", () => moverVisor(-1));
document.getElementById("visor-siguiente")?.addEventListener("click", () => moverVisor(1));
document.getElementById("modal-adjuntos")?.addEventListener("click", (e) => {
  if (e.target === e.currentTarget) cerrarVisorAdjuntos();
});
document.addEventListener("keydown", (e) => {
  if (document.getElementById("modal-adjuntos")?.classList.contains("hidden")) return;
  if (e.key === "Escape") cerrarVisorAdjuntos();
  else if (e.key === "ArrowLeft") moverVisor(-1);
  else if (e.key === "ArrowRight") moverVisor(1);
});

// ============================================================================
// PREVISUALIZACIÓN MARKDOWN
// Renderizador por líneas: frontmatter, títulos 1-6, listas, tareas, citas,
// <div align> de alineación y formato en línea. El HTML del .md (<u>, <mark>)
// pasa tal cual.
// ============================================================================
const CLASES_TITULO = [
  "text-xl font-bold text-slate-100 border-b border-slate-700 pb-2 mb-3",
  "text-base font-bold text-amber-400 mt-4 mb-2",
  "text-sm font-bold text-slate-100 mt-3",
  "text-sm font-semibold text-slate-200 mt-2",
  "text-xs font-semibold uppercase tracking-wide text-slate-300 mt-2",
  "text-xs font-semibold text-slate-400 mt-2",
];

function markdownEnLinea(t: string): string {
  return t
    .replace(/\!\[\[(.*?)\]\]/g, (_, ruta: string) =>
      `<button type="button" data-adjunto="${encodeURIComponent(ruta)}" title="Ver adjunto" class="inline-flex items-center gap-1.5 px-2 py-1 border border-slate-700 rounded bg-slate-900 hover:bg-slate-800 hover:border-emerald-500/50 text-xs text-emerald-400 font-mono cursor-pointer">${iconoAdjunto(ruta)} ${ruta.replace(/</g, "&lt;")}</button>`)
    .replace(/\[\[(.*?)\]\]/g, '<span class="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono text-xs border border-indigo-500/30">🔗 $1</span>')
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-bold text-white">$1</strong>')
    .replace(/\*(?!\s)([^*\n]+?)\*/g, '<em class="italic text-slate-300">$1</em>')
    .replace(/~~(.+?)~~/g, '<del class="line-through text-slate-400">$1</del>')
    .replace(/==(.+?)==/g, '<mark class="bg-yellow-300 text-slate-900 rounded-sm px-0.5">$1</mark>');
}

function renderizarMarkdown(raw: string): string {
  const out: string[] = [];
  let cuerpo = raw;
  const fm = raw.match(/^﻿?---\r?\n([\s\S]*?)\r?\n---[^\n]*\n?/);
  if (fm) {
    const yaml = fm[1].replace(/&/g, "&amp;").replace(/</g, "&lt;");
    out.push(`<div class="p-3 mb-3 bg-slate-900 border border-slate-700 text-amber-300 font-mono text-[11px] whitespace-pre-wrap rounded">${yaml}</div>`);
    cuerpo = raw.slice(fm[0].length);
  }

  let parrafo: string[] = [];
  let cita: string[] = [];
  let lista: "ul" | "ol" | null = null;
  const cerrarParrafo = () => {
    if (parrafo.length) out.push(`<p>${parrafo.join("<br>")}</p>`);
    parrafo = [];
  };
  const cerrarCita = () => {
    if (cita.length) out.push(`<blockquote class="border-l-4 border-slate-600 pl-3 py-0.5 text-slate-400 italic">${cita.join("<br>")}</blockquote>`);
    cita = [];
  };
  const cerrarLista = () => {
    if (lista) out.push(`</${lista}>`);
    lista = null;
  };
  const abrirLista = (tipo: "ul" | "ol") => {
    cerrarParrafo();
    cerrarCita();
    if (lista === tipo) return;
    cerrarLista();
    out.push(tipo === "ul" ? '<ul class="list-disc pl-6 space-y-0.5">' : '<ol class="list-decimal pl-6 space-y-0.5">');
    lista = tipo;
  };

  for (const linea of cuerpo.split(/\r?\n/)) {
    let m: RegExpMatchArray | null;
    if ((m = linea.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/))) {
      abrirLista("ul");
      out.push(`<li class="list-none -ml-5 flex items-start gap-2"><input type="checkbox" disabled${m[1] === " " ? "" : " checked"} class="mt-1 accent-blue-500"><span>${markdownEnLinea(m[2])}</span></li>`);
      continue;
    }
    if ((m = linea.match(/^\s*[-*+]\s+(.*)$/))) {
      abrirLista("ul");
      out.push(`<li>${markdownEnLinea(m[1])}</li>`);
      continue;
    }
    if ((m = linea.match(/^\s*\d+[.)]\s+(.*)$/))) {
      abrirLista("ol");
      out.push(`<li>${markdownEnLinea(m[1])}</li>`);
      continue;
    }
    cerrarLista();
    if ((m = linea.match(/^>\s?(.*)$/))) {
      cerrarParrafo();
      cita.push(markdownEnLinea(m[1]));
      continue;
    }
    cerrarCita();
    if ((m = linea.match(/^(#{1,6})\s+(.*)$/))) {
      cerrarParrafo();
      const n = m[1].length;
      out.push(`<h${n} class="${CLASES_TITULO[n - 1]}">${markdownEnLinea(m[2])}</h${n}>`);
    } else if (/^\s*<\/?div[\s>]/i.test(linea)) {
      // Contenedores de alineación: se emiten tal cual
      cerrarParrafo();
      out.push(linea);
    } else if (linea.trim() === "") {
      cerrarParrafo();
    } else {
      parrafo.push(markdownEnLinea(linea));
    }
  }
  cerrarParrafo();
  cerrarCita();
  cerrarLista();
  return out.join("\n");
}

export function actualizarPrevisualizacionMarkdown() {
  const ed = document.getElementById("raw-markdown-input") as HTMLTextAreaElement | null;
  const prev = document.getElementById("rendered-markdown-content");
  if (!ed || !prev) return;
  prev.innerHTML = renderizarMarkdown(ed.value);
}

// ============================================================================
// MENÚ EDITAR: FORMATO Y PÁRRAFO
// Los cambios pasan por execCommand("insertText") para que Ctrl+Z los deshaga.
// ============================================================================
function editorActivo(): HTMLTextAreaElement | null {
  const ed = document.getElementById("raw-markdown-input") as HTMLTextAreaElement | null;
  if (!ed || document.getElementById("view-editor")?.classList.contains("hidden")) {
    mostrarToast("Abrí una ficha en el editor para aplicar formato.");
    return null;
  }
  return ed;
}

// Reemplaza [ini, fin) por `texto` y deja seleccionado [selIni, selFin)
function reemplazarEnEditor(ed: HTMLTextAreaElement, ini: number, fin: number, texto: string, selIni: number, selFin: number) {
  ed.focus();
  ed.setSelectionRange(ini, fin);
  if (!document.execCommand("insertText", false, texto)) ed.setRangeText(texto, ini, fin);
  ed.setSelectionRange(selIni, selFin);
  actualizarPrevisualizacionMarkdown();
}

export function insertarFormatoMarkdown(prefix: string, suffix: string, placeholder: string) {
  const ed = editorActivo();
  if (!ed) return;
  const s = ed.selectionStart;
  const e = ed.selectionEnd;
  const t = ed.value.substring(s, e) || placeholder;
  reemplazarEnEditor(ed, s, e, prefix + t + suffix, s + prefix.length, s + prefix.length + t.length);
}

// Para marcas de asteriscos, distingue * de ** (y acepta *** = negrita + cursiva)
function rachaValida(texto: string, desde: number, haciaAtras: boolean, marca: string): boolean {
  if (!/^\*+$/.test(marca)) return true;
  let n = 0;
  for (let i = desde; i >= 0 && i < texto.length && texto[i] === "*"; i += haciaAtras ? -1 : 1) n++;
  return n === marca.length || n === 3;
}

// Aplica la marca a la selección, o la quita si ya la tiene (dentro o alrededor)
function alternarEnvoltura(pre: string, suf: string, placeholder: string) {
  const ed = editorActivo();
  if (!ed) return;
  const v = ed.value;
  const s = ed.selectionStart;
  const e = ed.selectionEnd;
  const sel = v.slice(s, e);

  if (sel.length >= pre.length + suf.length && sel.startsWith(pre) && sel.endsWith(suf)
      && rachaValida(sel, 0, false, pre) && rachaValida(sel, sel.length - 1, true, suf)) {
    const interior = sel.slice(pre.length, sel.length - suf.length);
    reemplazarEnEditor(ed, s, e, interior, s, s + interior.length);
    return;
  }
  if (v.slice(s - pre.length, s) === pre && v.slice(e, e + suf.length) === suf
      && rachaValida(v, s - 1, true, pre) && rachaValida(v, e, false, suf)) {
    reemplazarEnEditor(ed, s - pre.length, e + suf.length, sel, s - pre.length, e - pre.length);
    return;
  }
  const t = sel || placeholder;
  reemplazarEnEditor(ed, s, e, pre + t + suf, s + pre.length, s + pre.length + t.length);
}

const COLORES_RESALTADO: Record<string, string> = {
  verde: "#86efac",
  rosa: "#f9a8d4",
};

function resaltar(color: string) {
  // Amarillo usa la sintaxis ==texto== (compatible con Obsidian); el resto, <mark>
  if (color === "amarillo") alternarEnvoltura("==", "==", "resaltado");
  else alternarEnvoltura(`<mark style="background: ${color}">`, "</mark>", "resaltado");
}

function elegirColorResaltado() {
  const input = document.getElementById("editar-color-resaltado") as HTMLInputElement | null;
  if (!input) return;
  if (!editorActivo()) return;
  input.onchange = () => resaltar(input.value);
  try {
    input.showPicker();
  } catch {
    input.click();
  }
}

// Sin selección, actúa sobre la línea del cursor
function limpiarFormato() {
  const ed = editorActivo();
  if (!ed) return;
  const v = ed.value;
  let s = ed.selectionStart;
  let e = ed.selectionEnd;
  if (s === e) {
    s = v.lastIndexOf("\n", s - 1) + 1;
    e = v.indexOf("\n", e);
    if (e < 0) e = v.length;
  }
  const original = v.slice(s, e);
  const limpio = original
    .replace(/<\/?(u|mark|s|del|strong|b|em|i)(\s[^>]*)?>/gi, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/~~(.+?)~~/g, "$1")
    .replace(/==(.+?)==/g, "$1")
    .replace(/\*(?!\s)([^*\n]+?)\*/g, "$1");
  if (limpio === original) {
    mostrarToast("No hay formato para limpiar en la selección.");
    return;
  }
  reemplazarEnEditor(ed, s, e, limpio, s, s + limpio.length);
}

// Expande la selección a líneas completas y las reemplaza por fn(líneas)
function transformarLineas(fn: (lineas: string[]) => string[]) {
  const ed = editorActivo();
  if (!ed) return;
  const v = ed.value;
  const s = v.lastIndexOf("\n", ed.selectionStart - 1) + 1;
  // Si la selección termina justo al inicio de una línea, esa línea no cuenta
  const finSel = ed.selectionEnd > ed.selectionStart && v[ed.selectionEnd - 1] === "\n" ? ed.selectionEnd - 1 : ed.selectionEnd;
  let e = v.indexOf("\n", finSel);
  if (e < 0) e = v.length;
  const nuevo = fn(v.slice(s, e).split("\n")).join("\n");
  reemplazarEnEditor(ed, s, e, nuevo, s, s + nuevo.length);
}

const RE_PREFIJO_LISTA = /^(\s*)(?:[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+[.)]\s+)/;
const conTexto = (l: string) => l.trim() !== "";

function alternarPrefijoLista(tipo: "vinetas" | "numerada" | "tareas") {
  const yaTiene: Record<typeof tipo, RegExp> = {
    vinetas: /^\s*[-*+]\s+(?!\[[ xX]\])/,
    numerada: /^\s*\d+[.)]\s+/,
    tareas: /^\s*[-*+]\s+\[[ xX]\]\s+/,
  };
  transformarLineas(lineas => {
    const quitar = lineas.filter(conTexto).every(l => yaTiene[tipo].test(l));
    let n = 0;
    return lineas.map(l => {
      if (!conTexto(l)) return l;
      const base = l.replace(RE_PREFIJO_LISTA, "$1");
      if (quitar) return base;
      const sangria = base.match(/^\s*/)![0];
      const prefijo = tipo === "vinetas" ? "- " : tipo === "tareas" ? "- [ ] " : `${++n}. `;
      return sangria + prefijo + base.slice(sangria.length);
    });
  });
}

// nivel 0 = texto normal (quita el título)
function aplicarTitulo(nivel: number) {
  transformarLineas(lineas => {
    const mismoNivel = nivel > 0 && lineas.filter(conTexto).every(l => (l.match(/^(#{1,6})\s/)?.[1].length ?? 0) === nivel);
    return lineas.map(l => {
      if (!conTexto(l)) return l;
      const base = l.replace(/^#{1,6}\s+/, "");
      return nivel === 0 || mismoNivel ? base : `${"#".repeat(nivel)} ${base}`;
    });
  });
}

function alternarCita() {
  transformarLineas(lineas => {
    const quitar = lineas.filter(conTexto).every(l => /^>/.test(l));
    return lineas.map(l => (quitar ? l.replace(/^>\s?/, "") : conTexto(l) ? `> ${l}` : ">"));
  });
}

// Markdown no tiene alineación: se envuelve el bloque en <div align="..."> (lo respetan Obsidian y GitHub)
function alinear(alineacion: "left" | "center" | "right" | "justify") {
  const ed = editorActivo();
  if (!ed) return;
  const v = ed.value;
  let s = v.lastIndexOf("\n", ed.selectionStart - 1) + 1;
  let e = v.indexOf("\n", ed.selectionEnd);
  if (e < 0) e = v.length;
  let bloque = v.slice(s, e);

  // Contenedor ya incluido en la selección
  const dentro = bloque.match(/^<div align="\w+">\n([\s\S]*)\n<\/div>$/);
  if (dentro) bloque = dentro[1];
  else {
    // Contenedor alrededor del bloque
    const antes = v.slice(0, s).match(/<div align="\w+">\n$/);
    const despues = v.slice(e).match(/^\n<\/div>/);
    if (antes && despues) {
      s -= antes[0].length;
      e += despues[0].length;
    }
  }
  const apertura = `<div align="${alineacion}">\n`;
  const nuevo = alineacion === "left" ? bloque : `${apertura}${bloque}\n</div>`;
  const ini = alineacion === "left" ? s : s + apertura.length;
  reemplazarEnEditor(ed, s, e, nuevo, ini, ini + bloque.length);
}

// Acciones del menú EDITAR (atributo data-editar en index.html)
const ACCIONES_EDITAR: Record<string, () => void> = {
  negrita: () => alternarEnvoltura("**", "**", "negrita"),
  cursiva: () => alternarEnvoltura("*", "*", "cursiva"),
  subrayado: () => alternarEnvoltura("<u>", "</u>", "subrayado"),
  tachado: () => alternarEnvoltura("~~", "~~", "tachado"),
  "resaltado-amarillo": () => resaltar("amarillo"),
  "resaltado-verde": () => resaltar(COLORES_RESALTADO.verde),
  "resaltado-rosa": () => resaltar(COLORES_RESALTADO.rosa),
  "resaltado-elegir": elegirColorResaltado,
  "limpiar-formato": limpiarFormato,
  vinetas: () => alternarPrefijoLista("vinetas"),
  numerada: () => alternarPrefijoLista("numerada"),
  tareas: () => alternarPrefijoLista("tareas"),
  "titulo-0": () => aplicarTitulo(0),
  "titulo-1": () => aplicarTitulo(1),
  "titulo-2": () => aplicarTitulo(2),
  "titulo-3": () => aplicarTitulo(3),
  "titulo-4": () => aplicarTitulo(4),
  "titulo-5": () => aplicarTitulo(5),
  "titulo-6": () => aplicarTitulo(6),
  "alinear-izquierda": () => alinear("left"),
  "alinear-centro": () => alinear("center"),
  "alinear-derecha": () => alinear("right"),
  "alinear-justificado": () => alinear("justify"),
  cita: alternarCita,
};

document.getElementById("menu-dropdown-editar")?.addEventListener("click", (ev) => {
  // Cualquier botón cierra el menú; los títulos de submenú no son botones
  const item = (ev.target as HTMLElement).closest<HTMLElement>("button");
  if (!item) return;
  document.getElementById("menu-dropdown-editar")?.classList.add("hidden");
  if (item.dataset.editar) ACCIONES_EDITAR[item.dataset.editar]?.();
});

export async function accionExportarBiblioteca() {
  if (!rutaBibliotecaActiva) {
    alert("No hay biblioteca para exportar.");
    return;
  }
  if (!invoke || !dialogSave) {
    alert("Exportar solo funciona en la app de escritorio.");
    return;
  }
  try {
    const nombre = `${rutaBibliotecaActiva.split(/[\\/]/).pop() || "biblioteca"}.zip`;
    const destino = await dialogSave({
      title: "Exportar biblioteca",
      defaultPath: nombre,
      filters: [{ name: "ZIP", extensions: ["zip"] }]
    });
    if (typeof destino !== "string") return;
    const msg: string = await invoke("exportar_biblioteca_zip", {
      rutaRaiz: rutaBibliotecaActiva,
      rutaDestinoZip: destino
    });
    mostrarToast(msg);
  } catch (e) {
    alert(`Error al exportar: ${e}`);
  }
}

// ============================================================================
// GALERÍA DE ADJUNTOS (INICIO → Abrir adjuntos)
// Categorías a la izquierda; miniaturas de adjuntos/{categoría}/ a la derecha.
// Los archivos sueltos en adjuntos/ se agrupan en "Sin categoría".
// ============================================================================
const SIN_CATEGORIA = "(Sin categoría)";
let galeriaGrupos = new Map<string, string[]>();
let galeriaSeleccion: string | null = null;

export async function abrirGaleriaAdjuntos() {
  if (!rutaBibliotecaActiva) {
    mostrarToast("Primero abrí o creá una biblioteca.");
    return;
  }
  if (!invoke) {
    mostrarToast("La galería de adjuntos requiere la aplicación de escritorio.");
    return;
  }
  let rutas: string[];
  try {
    rutas = await invoke("listar_adjuntos", { rutaRaiz: rutaBibliotecaActiva });
  } catch (e) {
    alert(`No se pudieron listar los adjuntos: ${e}`);
    return;
  }

  // Todas las categorías de la biblioteca aparecen, aunque no tengan adjuntos
  galeriaGrupos = new Map(bovedaCategorias.map(c => [c.nombre, [] as string[]]));
  for (const ruta of rutas) {
    const partes = ruta.split("/"); // ["adjuntos", cat?, ..., archivo]
    const grupo = partes.length > 2 ? partes[1] : SIN_CATEGORIA;
    if (!galeriaGrupos.has(grupo)) galeriaGrupos.set(grupo, []);
    galeriaGrupos.get(grupo)!.push(ruta);
  }
  const sinCat = galeriaGrupos.get(SIN_CATEGORIA);
  if (sinCat) { galeriaGrupos.delete(SIN_CATEGORIA); galeriaGrupos.set(SIN_CATEGORIA, sinCat); }

  const resumen = document.getElementById("galeria-resumen");
  if (resumen) resumen.textContent = `${rutas.length} archivo${rutas.length === 1 ? "" : "s"}`;

  // Se mantiene la categoría elegida antes; si no, la de la ficha abierta o la primera con adjuntos
  const nombres = [...galeriaGrupos.keys()];
  if (!galeriaSeleccion || !galeriaGrupos.has(galeriaSeleccion)) {
    galeriaSeleccion =
      (categoriaSeleccionada && galeriaGrupos.has(categoriaSeleccionada) ? categoriaSeleccionada : null)
      ?? nombres.find(n => galeriaGrupos.get(n)!.length > 0)
      ?? nombres[0] ?? null;
  }
  document.getElementById("modal-galeria")?.classList.remove("hidden");
  renderizarGaleria();
}

function cerrarGaleriaAdjuntos() {
  document.getElementById("modal-galeria")?.classList.add("hidden");
  // Libera los <video> de las miniaturas
  document.getElementById("galeria-miniaturas")?.replaceChildren();
}

function renderizarGaleria() {
  const ul = document.getElementById("galeria-categorias");
  const grid = document.getElementById("galeria-miniaturas");
  if (!ul || !grid) return;

  ul.replaceChildren(...[...galeriaGrupos].map(([nombre, archivos]) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    const activa = nombre === galeriaSeleccion;
    b.className = `w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded text-xs text-left ${activa ? "bg-blue-600/30 text-blue-200" : "text-slate-300 hover:bg-slate-800"}`;
    const izq = document.createElement("span");
    izq.className = "flex items-center gap-2 min-w-0";
    izq.innerHTML = `<i class="ph-bold ${nombre === SIN_CATEGORIA ? "ph-folder-dashed text-slate-500" : "ph-folder text-amber-400"}"></i>`;
    const txt = document.createElement("span");
    txt.className = "truncate";
    txt.textContent = nombre;
    izq.appendChild(txt);
    const cnt = document.createElement("span");
    cnt.className = "text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400 font-mono";
    cnt.textContent = String(archivos.length);
    b.append(izq, cnt);
    b.onclick = () => { galeriaSeleccion = nombre; renderizarGaleria(); };
    li.appendChild(b);
    return li;
  }));

  const archivos = galeriaSeleccion ? galeriaGrupos.get(galeriaSeleccion) ?? [] : [];
  if (archivos.length === 0) {
    const vacio = document.createElement("div");
    vacio.className = "col-span-full text-center text-xs text-slate-500 py-12";
    vacio.innerHTML = `<i class="ph ph-image-broken text-3xl block mb-2 text-slate-600"></i>`;
    vacio.append(galeriaSeleccion ? "Esta categoría no tiene adjuntos." : "La biblioteca no tiene categorías.");
    grid.replaceChildren(vacio);
    return;
  }
  grid.replaceChildren(...archivos.map(ruta => miniaturaAdjunto(ruta, archivos)));
}

function miniaturaAdjunto(ruta: string, lista: string[]): HTMLElement {
  const b = document.createElement("button");
  b.type = "button";
  b.title = ruta;
  b.className = "group flex flex-col rounded-lg overflow-hidden border border-desktop-border bg-slate-900 hover:border-teal-400 text-left";

  const marco = document.createElement("div");
  marco.className = "aspect-square bg-slate-950 flex items-center justify-center overflow-hidden";
  const url = urlAdjunto(ruta);
  const icono = () => {
    const ext = (ruta.split(".").pop() || "").toUpperCase();
    marco.innerHTML = `<div class="flex flex-col items-center gap-1 text-slate-400"><span class="text-4xl">${iconoAdjunto(ruta)}</span><span class="text-[10px] font-mono">${ext.replace(/</g, "&lt;")}</span></div>`;
  };
  if (url && EXT_IMAGEN.test(ruta)) {
    const img = document.createElement("img");
    img.src = url;
    img.loading = "lazy";
    img.alt = ruta;
    img.className = "w-full h-full object-cover group-hover:scale-105 transition-transform";
    img.onerror = icono;
    marco.appendChild(img);
  } else if (url && EXT_VIDEO.test(ruta)) {
    // Primer cuadro del video como miniatura
    const video = document.createElement("video");
    video.src = `${url}#t=0.1`;
    video.preload = "metadata";
    video.muted = true;
    video.className = "w-full h-full object-cover pointer-events-none";
    video.onerror = icono;
    marco.appendChild(video);
  } else {
    icono();
  }

  const pie = document.createElement("div");
  pie.className = "px-2 py-1.5 text-[10px] font-mono text-slate-300 truncate border-t border-desktop-border";
  pie.textContent = nombreDeRuta(ruta);

  b.append(marco, pie);
  b.onclick = () => abrirVisorAdjuntos(ruta, lista);
  return b;
}

// ============================================================================
// VISTA DE TODAS LAS FICHAS (FORMULARIO → Ver todos)
// Categorías a la izquierda; a la derecha cada ficha de la categoría, mostrada
// con las mismas áreas, etiquetas y campos del formulario ISAD(G) (solo lectura).
// ============================================================================
let fichasSeleccion: string | null = null;
let fichasRenderId = 0;

export function abrirVistaFichas() {
  if (!rutaBibliotecaActiva) {
    mostrarToast("Primero abrí o creá una biblioteca.");
    return;
  }
  const total = bovedaCategorias.reduce((n, c) => n + c.archivos.length, 0);
  const resumen = document.getElementById("fichas-resumen");
  if (resumen) resumen.textContent = `${total} ficha${total === 1 ? "" : "s"}`;

  if (!fichasSeleccion || !bovedaCategorias.some(c => c.nombre === fichasSeleccion)) {
    fichasSeleccion =
      (categoriaSeleccionada && bovedaCategorias.some(c => c.nombre === categoriaSeleccionada) ? categoriaSeleccionada : null)
      ?? bovedaCategorias.find(c => c.archivos.length > 0)?.nombre
      ?? bovedaCategorias[0]?.nombre ?? null;
  }
  document.getElementById("modal-fichas")?.classList.remove("hidden");
  void renderizarVistaFichas();
}

function cerrarVistaFichas() {
  fichasRenderId++;
  fichasCargadas = [];
  actualizarPaginador();
  document.getElementById("modal-fichas")?.classList.add("hidden");
  document.getElementById("fichas-contenido")?.replaceChildren();
}

async function contenidoDeFicha(catNombre: string, arch: ElementoArchivo): Promise<string> {
  if (typeof arch.contenido === "string") return arch.contenido;
  if (!invoke || !rutaBibliotecaActiva) throw new Error("La lectura de fichas requiere la aplicación de escritorio.");
  arch.contenido = await invoke("leer_ficha", {
    rutaRaiz: rutaBibliotecaActiva,
    categoria: catNombre,
    nombreArchivo: arch.nombre
  });
  return arch.contenido;
}

function mensajeVistaFichas(icono: string, texto: string): HTMLElement {
  const div = document.createElement("div");
  div.className = "text-center text-xs text-slate-500 py-12";
  div.innerHTML = `<i class="ph ${icono} text-3xl block mb-2 text-slate-600"></i>`;
  div.append(texto);
  return div;
}

async function renderizarVistaFichas() {
  const ul = document.getElementById("fichas-categorias");
  const cont = document.getElementById("fichas-contenido");
  if (!ul || !cont) return;

  ul.replaceChildren(...bovedaCategorias.map(c => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    const activa = c.nombre === fichasSeleccion;
    b.className = `w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded text-xs text-left ${activa ? "bg-blue-600/30 text-blue-200" : "text-slate-300 hover:bg-slate-800"}`;
    const izq = document.createElement("span");
    izq.className = "flex items-center gap-2 min-w-0";
    izq.innerHTML = '<i class="ph-bold ph-folder text-amber-400"></i>';
    const txt = document.createElement("span");
    txt.className = "truncate";
    txt.textContent = c.nombre;
    izq.appendChild(txt);
    const cnt = document.createElement("span");
    cnt.className = "text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400 font-mono";
    cnt.textContent = String(c.archivos.length);
    b.append(izq, cnt);
    b.onclick = () => { fichasSeleccion = c.nombre; void renderizarVistaFichas(); };
    li.appendChild(b);
    return li;
  }));

  const cat = bovedaCategorias.find(c => c.nombre === fichasSeleccion);
  if (!cat) {
    cont.replaceChildren(mensajeVistaFichas("ph-folder-dashed", "La biblioteca no tiene categorías."));
    return;
  }
  if (cat.archivos.length === 0) {
    cont.replaceChildren(mensajeVistaFichas("ph-file-dashed", "Esta categoría no tiene fichas."));
    return;
  }

  // Si se elige otra categoría mientras se leen los archivos, esta carga se descarta
  const id = ++fichasRenderId;
  fichasCargadas = [];
  actualizarPaginador();
  cont.replaceChildren(mensajeVistaFichas("ph-spinner animate-spin", "Leyendo fichas..."));
  const fichas = await Promise.all(cat.archivos.map(a =>
    contenidoDeFicha(cat.nombre, a).then(
      md => ({ nombre: a.nombre, md, error: null as string | null }),
      e => ({ nombre: a.nombre, md: "", error: String(e) })
    )));
  if (id !== fichasRenderId) return;
  fichasCargadas = fichas;
  fichasCategoria = cat.nombre;
  // Siempre se abre en la primera hoja
  mostrarPaginaFicha(0, 0);
}

// ---- Paginación: una ficha por vez, como las hojas de un libro ----
let fichasCargadas: { nombre: string; md: string; error: string | null }[] = [];
let fichasCategoria = "";
let fichasPagina = 0;

function actualizarPaginador() {
  const total = fichasCargadas.length;
  document.getElementById("fichas-paginador")?.classList.toggle("hidden", total === 0);
  const anterior = document.getElementById("fichas-anterior") as HTMLButtonElement | null;
  const siguiente = document.getElementById("fichas-siguiente") as HTMLButtonElement | null;
  if (anterior) anterior.disabled = fichasPagina <= 0;
  if (siguiente) siguiente.disabled = fichasPagina >= total - 1;
  const etiqueta = document.getElementById("fichas-pagina");
  if (etiqueta && total) etiqueta.textContent = `Ficha ${fichasPagina + 1} de ${total} · ${fichasCargadas[fichasPagina].nombre}`;
}

// direccion: 1 = hacia adelante (la hoja gira hacia la izquierda), -1 = hacia atrás, 0 = sin animación
function mostrarPaginaFicha(indice: number, direccion: number) {
  const cont = document.getElementById("fichas-contenido");
  const f = fichasCargadas[indice];
  if (!cont || !f) return;
  fichasPagina = indice;
  const hoja = tarjetaFicha(fichasCategoria, f.nombre, f.md, f.error);
  cont.replaceChildren(hoja);
  cont.scrollTop = 0;
  actualizarPaginador();
  if (direccion !== 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    // La hoja nueva entra girando sobre el lomo, como al pasar la página de un libro
    hoja.style.transformOrigin = direccion > 0 ? "left center" : "right center";
    hoja.animate(
      [
        { transform: `rotateY(${direccion > 0 ? 70 : -70}deg)`, opacity: 0.2 },
        { transform: "rotateY(0deg)", opacity: 1 },
      ],
      { duration: 380, easing: "cubic-bezier(.2,.7,.3,1)" },
    );
  }
}

function pasarPaginaFicha(delta: number) {
  const destino = fichasPagina + delta;
  if (destino < 0 || destino >= fichasCargadas.length) return;
  mostrarPaginaFicha(destino, delta);
}

document.getElementById("fichas-anterior")?.addEventListener("click", () => pasarPaginaFicha(-1));
document.getElementById("fichas-siguiente")?.addEventListener("click", () => pasarPaginaFicha(1));

function tarjetaFicha(catNombre: string, archivo: string, md: string, error: string | null): HTMLElement {
  const datos = parsearFrontmatter(md);
  const texto = (k: string) => (typeof datos[k] === "string" ? (datos[k] as string) : "");

  const det = document.createElement("article");
  det.className = "rounded-lg border border-desktop-border bg-slate-900/40 overflow-hidden shadow-xl";

  // Cabecera: código, título y acciones
  const sum = document.createElement("header");
  sum.className = "flex items-center justify-between gap-3 px-3 py-2 bg-slate-900";
  const izq = document.createElement("div");
  izq.className = "flex items-center gap-2 min-w-0";
  const cod = document.createElement("span");
  cod.className = "text-[11px] font-mono text-amber-400 flex-shrink-0";
  cod.textContent = texto("cod_referencia") || archivo.replace(/\.md$/i, "");
  const tit = document.createElement("span");
  tit.className = "text-xs font-semibold text-slate-100 truncate";
  tit.textContent = texto("titulo") || "(sin título)";
  const fec = document.createElement("span");
  fec.className = "text-[10px] text-slate-500 flex-shrink-0";
  fec.textContent = texto("fechas");
  izq.append(cod, tit, fec);

  const acciones = document.createElement("div");
  acciones.className = "flex items-center gap-1 flex-shrink-0";
  const boton = (icono: string, etiqueta: string, accion: () => void) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "px-2 py-1 rounded text-[11px] text-slate-300 hover:bg-slate-700 hover:text-white flex items-center gap-1";
    b.innerHTML = `<i class="ph ${icono}"></i>`;
    b.append(etiqueta);
    b.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation(); accion(); };
    return b;
  };
  acciones.append(
    boton("ph-file-text", "Abrir en editor", async () => {
      cerrarVistaFichas();
      await abrirArchivo(catNombre, archivo);
    }),
    boton("ph-note-pencil text-blue-400", "Editar en formulario", async () => {
      cerrarVistaFichas();
      await abrirArchivo(catNombre, archivo);
      editarFichaEnFormulario();
    }),
  );
  sum.append(izq, acciones);
  det.appendChild(sum);

  const cuerpo = document.createElement("div");
  cuerpo.className = "p-4 space-y-4";
  det.appendChild(cuerpo);
  if (error) {
    cuerpo.appendChild(mensajeVistaFichas("ph-warning text-rose-400", `No se pudo leer ${archivo}: ${error}`));
    return det;
  }
  if (!AREAS_ISAD.some(a => a.campos.some(([k]) => texto(k)))) {
    const nota = document.createElement("p");
    nota.className = "text-[11px] text-amber-300/80 bg-amber-500/10 border border-amber-500/30 rounded px-3 py-2";
    nota.textContent = "Esta ficha no fue creada con el formulario: no tiene campos ISAD(G) en su encabezado.";
    cuerpo.appendChild(nota);
  }

  // Las leyendas y etiquetas se toman del formulario real, para que se vea igual
  const form = document.getElementById("active-catalog-form") as HTMLFormElement;
  const leyendas = form.querySelectorAll("fieldset > legend");

  const caja = (etiqueta: string, valor: string, requerido: boolean, ancho: boolean) => {
    const div = document.createElement("div");
    if (ancho) div.className = "md:col-span-3";
    const lab = document.createElement("div");
    lab.className = "text-[11px] font-semibold text-slate-300 mb-1";
    lab.textContent = etiqueta;
    if (requerido) {
      const ast = document.createElement("span");
      ast.className = "text-amber-400";
      ast.textContent = " *";
      lab.appendChild(ast);
    }
    const val = document.createElement("div");
    val.className = `w-full bg-slate-900 border ${requerido ? "border-amber-500/40" : "border-desktop-border"} rounded px-2.5 py-1.5 text-xs whitespace-pre-wrap break-words min-h-[30px] ${valor ? "text-slate-200" : "text-slate-600"}`;
    val.textContent = valor || "—";
    div.append(lab, val);
    return div;
  };

  AREAS_ISAD.forEach((area, i) => {
    const fs = document.createElement("fieldset");
    fs.className = "p-4 rounded-lg bg-desktop-surface border border-desktop-border";
    const leyenda = leyendas[i]?.cloneNode(true) as HTMLElement | undefined;
    if (leyenda) fs.appendChild(leyenda);
    else {
      const lg = document.createElement("legend");
      lg.className = "px-1 text-xs font-bold uppercase tracking-wider text-amber-400";
      lg.textContent = area.titulo;
      fs.appendChild(lg);
    }
    const grid = document.createElement("div");
    grid.className = "grid grid-cols-1 md:grid-cols-3 gap-3";
    fs.appendChild(grid);

    for (const [clave, etiquetaIsad] of area.campos) {
      if (clave === "archivo_adjunto") {
        const adjYaml = datos.archivo_adjunto;
        const deYaml = Array.isArray(adjYaml) ? adjYaml : adjYaml ? [adjYaml] : [];
        const delCuerpo = [...md.matchAll(/!\[\[(.*?)\]\]/g)].map(x => x[1]);
        const adjuntos = [...new Set([...deYaml, ...delCuerpo].filter(Boolean))];
        const div = caja("Archivos digitales asociados", "", false, true);
        const val = div.lastElementChild as HTMLElement;
        if (adjuntos.length) {
          val.className = "grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2";
          val.replaceChildren(...adjuntos.map(r => miniaturaAdjunto(r, adjuntos)));
        }
        grid.appendChild(div);
        continue;
      }
      const campo = form.elements.namedItem(clave) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
      const etiqueta = campo?.closest("div")?.querySelector("label")?.textContent?.replace("*", "").trim() || etiquetaIsad;
      let valor = texto(clave);
      // En los desplegables se muestra el texto de la opción, como en el formulario
      if (campo instanceof HTMLSelectElement && valor) {
        valor = [...campo.options].find(o => o.value === valor)?.textContent?.trim() || valor;
      }
      grid.appendChild(caja(etiqueta, valor, !!campo?.required, campo instanceof HTMLTextAreaElement));
      if (clave === "tipologia") grid.appendChild(caja("Categoría destino (carpeta física)", catNombre, true, false));
    }
    cuerpo.appendChild(fs);
  });
  return det;
}

document.getElementById("fichas-cerrar")?.addEventListener("click", cerrarVistaFichas);
document.getElementById("modal-fichas")?.addEventListener("click", (e) => {
  if (e.target === e.currentTarget) cerrarVistaFichas();
});

document.getElementById("galeria-cerrar")?.addEventListener("click", cerrarGaleriaAdjuntos);
document.getElementById("modal-galeria")?.addEventListener("click", (e) => {
  if (e.target === e.currentTarget) cerrarGaleriaAdjuntos();
});

// ============================================================================
// ATAJOS DE TECLADO (los que figuran en los menús)
// Se usa e.code para que Ctrl+Alt (AltGr en teclado español) no altere la tecla.
// ============================================================================
function vistaVisible(id: string): boolean {
  return !document.getElementById(id)?.classList.contains("hidden");
}

document.addEventListener("keydown", (e) => {
  if (vistaVisible("modal-adjuntos")) return;
  if (vistaVisible("modal-galeria") && e.key === "Escape") {
    cerrarGaleriaAdjuntos();
    return;
  }
  if (vistaVisible("modal-fichas")) {
    if (e.key === "Escape") cerrarVistaFichas();
    else if (e.key === "ArrowLeft") pasarPaginaFicha(-1);
    else if (e.key === "ArrowRight") pasarPaginaFicha(1);
    if (["Escape", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
  }
  // En Windows AltGr llega como Ctrl+Alt: dentro de un campo de texto es una tecla
  // que se está escribiendo (€, @, #, |...), no un atajo
  const destino = e.target as HTMLElement;
  if (e.ctrlKey && e.altKey && destino.closest("input, textarea, select, [contenteditable]")) return;
  const ctrl = e.ctrlKey || e.metaKey;
  const combo = `${ctrl ? "Ctrl+" : ""}${e.altKey ? "Alt+" : ""}${e.shiftKey ? "Shift+" : ""}${e.code}`;
  const enEditor = vistaVisible("view-editor");
  const enFormulario = vistaVisible("view-formulario");

  let accion: (() => void) | null = null;
  switch (combo) {
    // BIBLIOTECA
    case "Ctrl+Alt+KeyN": accion = accionCrearBiblioteca; break;
    case "Ctrl+Alt+KeyO": accion = accionCargarBiblioteca; break;
    case "Ctrl+Alt+KeyE": if (rutaBibliotecaActiva) accion = accionExportarBiblioteca; break;
    // INICIO
    case "Ctrl+Shift+KeyN": if (rutaBibliotecaActiva) accion = accionNuevaCategoria; break;
    case "Ctrl+KeyN": if (rutaBibliotecaActiva) accion = iniciarNuevoFormulario; break;
    case "Ctrl+Shift+KeyA": if (rutaBibliotecaActiva) accion = abrirGaleriaAdjuntos; break;
    case "F5":
      // Evita que F5 recargue la ventana y se pierda la biblioteca abierta
      e.preventDefault();
      if (rutaBibliotecaActiva) accion = recargarExploradorCategorias;
      break;
    // FORMULARIO
    case "F7": if (enFormulario) accion = validarCamposFormulario; break;
    case "Ctrl+Shift+KeyP": if (enFormulario) accion = cargarPlantillaDemo; break;
    case "Ctrl+Shift+KeyF": if (enEditor) accion = editarFichaEnFormulario; break;
    case "Ctrl+Shift+KeyT": if (rutaBibliotecaActiva) accion = abrirVistaFichas; break;
    // EDITAR
    case "Ctrl+KeyB": if (enEditor) accion = ACCIONES_EDITAR.negrita; break;
    case "Ctrl+KeyI": if (enEditor) accion = ACCIONES_EDITAR.cursiva; break;
    case "Ctrl+KeyU": if (enEditor) accion = ACCIONES_EDITAR.subrayado; break;
    case "Ctrl+Shift+KeyX": if (enEditor) accion = ACCIONES_EDITAR.tachado; break;
    case "Ctrl+Shift+KeyH": if (enEditor) accion = ACCIONES_EDITAR["resaltado-amarillo"]; break;
    case "Ctrl+Space": if (enEditor) accion = ACCIONES_EDITAR["limpiar-formato"]; break;
    case "Ctrl+Shift+Digit8": if (enEditor) accion = ACCIONES_EDITAR.vinetas; break;
    case "Ctrl+Shift+Digit7": if (enEditor) accion = ACCIONES_EDITAR.numerada; break;
    case "Ctrl+Shift+Digit9": if (enEditor) accion = ACCIONES_EDITAR.tareas; break;
    case "Ctrl+Digit0": case "Ctrl+Digit1": case "Ctrl+Digit2": case "Ctrl+Digit3":
    case "Ctrl+Digit4": case "Ctrl+Digit5": case "Ctrl+Digit6":
      if (enEditor) accion = ACCIONES_EDITAR[`titulo-${e.code.slice(-1)}`];
      break;
    case "Ctrl+Shift+Period": if (enEditor) accion = ACCIONES_EDITAR.cita; break;
    case "Ctrl+Shift+KeyI": if (enEditor) accion = () => insertarFormatoMarkdown("![[adjuntos/", ".jpg]]", "imagen"); break;
  }
  if (!accion) return;
  e.preventDefault();
  document.querySelectorAll(".menu-container > div").forEach(m => m.classList.add("hidden"));
  void accion();
});

// ============================================================================
// SOPORTE PARA EL TUTORIAL (solo memoria, sin tocar el disco)
// ============================================================================
export function getEstadoApp() {
  const editorVisible = !document.getElementById("view-editor")?.classList.contains("hidden");
  const formVisible = !document.getElementById("view-formulario")?.classList.contains("hidden");
  const currentMode = formVisible ? "form" : editorVisible ? "editor" : "dashboard";
  return {
    rutaBibliotecaActiva,
    totalCategorias: bovedaCategorias.length,
    totalArchivos: bovedaCategorias.reduce((n, c) => n + c.archivos.length, 0),
    currentMode
  };
}

export function tutorialSimularGuardado(): { categoria: string; nombre: string } | null {
  if (!rutaBibliotecaActiva) return null;

  const form = document.getElementById("active-catalog-form") as HTMLFormElement | null;
  const datos: Record<string, string> = {};
  if (form) {
    new FormData(form).forEach((v, k) => { datos[k] = String(v).trim(); });
  }

  const catNom = datos.categoria || bovedaCategorias[0]?.nombre || "01_Documentos_Tecnicos";
  const cod = datos.cod_referencia || "AR-SBA-PI-TUT-0001";
  const tit = datos.titulo || "[Práctica] Bien patrimonial de ejemplo";
  const prod = datos.productor || "Compañía Calera Sierras Bayas";

  const adjuntos = ["adjuntos/ejemplo_tutorial.jpg"];

  const yaml = AREAS_ISAD.flatMap(a => a.campos)
    .map(([k]) => k === "archivo_adjunto"
      ? `${k}:${adjuntos.length ? adjuntos.map(r => `\n  - ${yamlQuote(r)}`).join("") : " []"}`
      : `${k}: ${yamlQuote(datos[k] ?? "")}`)
    .join("\n");

  const cuerpo = AREAS_ISAD.map(a => {
    const lineas = a.campos
      .filter(([k]) => k !== "archivo_adjunto")
      .map(([k, etiqueta]) => {
        const v = datos[k] || "—";
        return v.includes("\n") ? `**${etiqueta}:**\n${v}\n` : `- **${etiqueta}:** ${v}`;
      });
    if (a.campos.some(([k]) => k === "archivo_adjunto")) {
      lineas.push(adjuntos.length
        ? `- **Archivos digitales asociados:**\n\n${adjuntos.map(r => `![[${r}]]`).join("\n\n")}`
        : "- **Archivos digitales asociados:** —");
    }
    return `## ${a.titulo}\n${lineas.join("\n")}`;
  }).join("\n\n");

  const md = `---
${yaml}
tags:
  - isad-g
  - tutorial
---

# ${tit}
> **Código:** \`${cod}\` | **Productor:** ${prod}

${cuerpo}

Ficha creada en modo tutorial (simulada en memoria, no se escribió en disco).
`;

  let cat = bovedaCategorias.find(c => c.nombre === catNom);
  if (!cat) {
    cat = { nombre: catNom, archivos: [] };
    bovedaCategorias.push(cat);
  }

  const nombre = `${cod}.md`;
  const elem = { nombre, ruta_relativa: `${catNom}/${nombre}`, contenido: md };
  const idx = cat.archivos.findIndex(a => a.nombre === nombre);
  if (idx >= 0) cat.archivos[idx] = elem;
  else cat.archivos.push(elem);

  categoriaExpandida = catNom;
  renderizarArbol();
  mostrarToast("[Tutorial] Ficha simulada creada en memoria (sin escribir en disco)");
  return { categoria: catNom, nombre };
}

function iniciarTutorial() {
  (window as any).tutorial?.iniciar?.();
}

function iniciarTutorialRapido() {
  (window as any).tutorial?.iniciarRapido?.();
}

function reiniciarTutorialProgreso() {
  (window as any).tutorial?.reiniciarProgreso?.();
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
  accionExportarBiblioteca,
  cargarBibliotecaDemo,
  accionNuevaCategoria,
  recargarExploradorCategorias,
  abrirGaleriaAdjuntos,
  abrirVistaFichas,
  iniciarNuevoFormulario,
  editarFichaEnFormulario,
  cerrarFormulario,
  guardarFichaDesdeFormulario,
  seleccionarAdjuntos,
  guardarEdicionArchivoActual,
  abrirArchivo,
  insertarFormatoMarkdown,
  formato: (accion: string) => ACCIONES_EDITAR[accion]?.(),
  actualizarPrevisualizacionMarkdown,
  toggleCat: (idx: string) => {
    // Acordeón: abrir una categoría cierra la que estaba abierta
    const nombre = bovedaCategorias[Number(idx)]?.nombre ?? null;
    categoriaExpandida = categoriaExpandida === nombre ? null : nombre;
    renderizarArbol();
  },
  colapsarCategorias: () => {
    categoriaExpandida = null;
    renderizarArbol();
  },
  getEstadoApp,
  tutorialSimularGuardado
};

// ============================================================================
// DESPACHADOR DE ACCIONES DEL HTML
// La app compilada aplica una política de seguridad (CSP) que bloquea los
// onclick="..." escritos en el HTML. En su lugar, los elementos llevan
// data-click="window.ui.funcion('arg'); toggleMenu('id')" y acá se interpretan
// esas llamadas simples (sin eval): solo funciones conocidas y argumentos de texto.
// ============================================================================
const FUNCIONES_HTML: Record<string, (...args: string[]) => unknown> = {
  ...(window as any).ui,
  toggleMenu,
  openModal,
  closeModal,
  validarCamposFormulario,
  cargarPlantillaDemo,
  iniciarTutorial,
  iniciarTutorialRapido,
  reiniciarTutorialProgreso,
};

function ejecutarAcciones(codigo: string) {
  for (const llamada of codigo.split(";").map(s => s.trim()).filter(Boolean)) {
    const m = llamada.match(/^(?:window\.ui\.)?(\w+)\((.*)\)$/);
    const fn = m ? FUNCIONES_HTML[m[1]] : undefined;
    if (!m || !fn) {
      console.warn("Acción desconocida en data-click:", llamada);
      continue;
    }
    const args = [...m[2].matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(a => a[1].replace(/\\(.)/g, "$1"));
    void fn(...args);
  }
}

document.addEventListener("click", (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>("[data-click]");
  // El contenido de las fichas (vista previa) nunca dispara acciones de la app
  if (!el || el.closest("#rendered-markdown-content") || (el as HTMLButtonElement).disabled) return;
  ejecutarAcciones(el.dataset.click!);
});

document.getElementById("active-catalog-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  void guardarFichaDesdeFormulario();
});
document.getElementById("raw-markdown-input")?.addEventListener("input", actualizarPrevisualizacionMarkdown);

// El tutorial se registra al final para poder usar window.ui sin problemas.
import("./tutorial");