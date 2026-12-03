import type { VistaActiva } from "../types";
import { estado } from "./estado";
import { actualizarMenusPorModo } from "./menus";

export function mostrarVista(vista: VistaActiva): void {
  estado.currentMode = vista;
  document.getElementById("view-dashboard")?.classList.toggle("hidden", vista !== "dashboard");
  document.getElementById("view-formulario")?.classList.toggle("hidden", vista !== "form");
  document.getElementById("view-editor")?.classList.toggle("hidden", vista !== "editor");

  const badge = document.getElementById("active-mode-badge");
  if (badge) {
    const labels: Record<VistaActiva, string> = {
      dashboard: estado.rutaBibliotecaActiva ? "Modo: Biblioteca" : "Modo: Esperando Biblioteca",
      form: "Modo: Formulario ISAD(G)",
      editor: "Modo: Editor Markdown",
    };
    badge.textContent = labels[vista];
    badge.className =
      vista === "dashboard"
        ? "px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-slate-800 text-slate-300 border border-slate-700"
        : vista === "form"
          ? "px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-amber-500/15 text-amber-300 border border-amber-500/30"
          : "px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-blue-500/15 text-blue-300 border border-blue-500/30";
  }

  const sel = document.getElementById("status-selection");
  if (sel && vista === "dashboard" && !estado.archivoSeleccionadoRuta) {
    sel.textContent = estado.rutaBibliotecaActiva ? "Biblioteca activa" : "Ningún archivo activo";
  }

  actualizarMenusPorModo();
}

export function actualizarStatusRepo(): void {
  const el = document.getElementById("status-repo-indicator");
  if (!el) return;
  if (estado.rutaBibliotecaActiva) {
    el.innerHTML = `<i class="ph-fill ph-circle text-[8px] text-emerald-500"></i> Biblioteca activa`;
  } else {
    el.innerHTML = `<i class="ph-fill ph-circle text-[8px] text-amber-500"></i> Esperando biblioteca raíz`;
  }
}

export function actualizarCabeceraBiblioteca(): void {
  const subtext = document.getElementById("window-subtext");
  if (subtext) {
    subtext.textContent = estado.rutaBibliotecaActiva
      ? `Bóveda: ${estado.rutaBibliotecaActiva}`
      : "Biblioteca: Ninguna seleccionada";
  }

  const badge = document.getElementById("badge-vault-status");
  if (badge) {
    if (estado.rutaBibliotecaActiva) {
      badge.className =
        "text-[11px] px-2 py-0.5 rounded bg-desktop-menubar text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5";
      badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Bóveda Conectada`;
    } else {
      badge.className =
        "text-[11px] px-2 py-0.5 rounded bg-desktop-menubar text-amber-400 border border-amber-500/30 flex items-center gap-1.5";
      badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span> Sin Biblioteca Raíz`;
    }
  }

  const rootTitle = document.getElementById("sidebar-root-title");
  if (rootTitle) {
    rootTitle.textContent = estado.rutaBibliotecaActiva
      ? estado.rutaBibliotecaActiva.split(/[\\/]/).pop() || "Biblioteca"
      : "Sin Biblioteca";
  }

  actualizarStatusRepo();
}

export function openModal(id: string): void {
  document.getElementById(id)?.classList.remove("hidden");
}

export function closeModal(id: string): void {
  document.getElementById(id)?.classList.add("hidden");
}
