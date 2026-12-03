import { guardarFicha, isTauri, leerFicha } from "../lib/tauri";
import { renderMarkdown } from "../lib/markdown";
import { confirmarSiHayCambios, estado, marcarDirty } from "../ui/estado";
import { mostrarToast } from "../ui/toast";
import { mostrarVista } from "../ui/vistas";
import { buscarFichaPorCodigo, renderizarArbol } from "./explorador";

export async function abrirArchivo(catNombre: string, archNombre: string): Promise<void> {
  if (!confirmarSiHayCambios()) return;
  if (!estado.rutaBibliotecaActiva) return;

  let contenido = "";
  try {
    contenido = await leerFicha(estado.rutaBibliotecaActiva, catNombre, archNombre);
  } catch (e) {
    mostrarToast(String(e), "error");
    return;
  }

  estado.categoriaSeleccionada = catNombre;
  estado.archivoSeleccionadoRuta = `${catNombre}/${archNombre}`;
  marcarDirty(false);
  mostrarVista("editor");

  const tab = document.getElementById("editor-tab-filename");
  if (tab) tab.textContent = archNombre;

  const input = document.getElementById("raw-markdown-input") as HTMLTextAreaElement | null;
  if (input) {
    input.value = contenido;
    actualizarPrevisualizacionMarkdown();
  }

  const sel = document.getElementById("status-selection");
  if (sel) sel.textContent = estado.archivoSeleccionadoRuta;
  renderizarArbol();
}

export function actualizarPrevisualizacionMarkdown(): void {
  const ed = document.getElementById("raw-markdown-input") as HTMLTextAreaElement | null;
  const prev = document.getElementById("rendered-markdown-content");
  if (!ed || !prev) return;
  prev.innerHTML = renderMarkdown(ed.value);
  prev.querySelectorAll("a.wiki-link").forEach((el) => {
    el.addEventListener("click", (ev) => {
      ev.preventDefault();
      const code = (el as HTMLElement).dataset.wiki;
      if (!code) return;
      const hit = buscarFichaPorCodigo(code);
      if (hit) void abrirArchivo(hit.cat, hit.archivo);
    });
  });
}

export function insertarFormatoMarkdown(prefix: string, suffix: string, placeholder: string): void {
  const ed = document.getElementById("raw-markdown-input") as HTMLTextAreaElement | null;
  if (!ed) {
    mostrarToast("Abrí una ficha en el editor para aplicar formato.", "info");
    return;
  }
  const s = ed.selectionStart;
  const e = ed.selectionEnd;
  const t = ed.value.substring(s, e) || placeholder;
  ed.value = ed.value.substring(0, s) + prefix + t + suffix + ed.value.substring(e);
  marcarDirty(true);
  actualizarPrevisualizacionMarkdown();
  ed.focus();
}

export async function guardarEdicionArchivoActual(): Promise<void> {
  if (!estado.rutaBibliotecaActiva || !estado.categoriaSeleccionada || !estado.archivoSeleccionadoRuta) {
    return;
  }
  if (!isTauri()) {
    mostrarToast("Guardado solo disponible en la app de escritorio.", "error");
    return;
  }
  const editor = document.getElementById("raw-markdown-input") as HTMLTextAreaElement | null;
  if (!editor) return;
  const nom = estado.archivoSeleccionadoRuta.split("/").pop() || "";
  try {
    await guardarFicha(
      estado.rutaBibliotecaActiva,
      estado.categoriaSeleccionada,
      nom,
      editor.value,
    );
    marcarDirty(false);
    mostrarToast(`Cambios guardados en ${nom}`);
  } catch (e) {
    mostrarToast(String(e), "error");
  }
}

export function onEditorInput(): void {
  marcarDirty(true);
  actualizarPrevisualizacionMarkdown();
}
