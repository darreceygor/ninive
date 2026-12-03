import type { CategoriaNodo, VistaActiva } from "../types";

export const LAST_VAULT_KEY = "ninive.lastVaultPath";

export const estado = {
  rutaBibliotecaActiva: null as string | null,
  categoriaSeleccionada: null as string | null,
  archivoSeleccionadoRuta: null as string | null,
  bovedaCategorias: [] as CategoriaNodo[],
  currentMode: "dashboard" as VistaActiva,
  dirty: false,
  filtro: "",
  tauriListo: false,
};

export function guardarUltimaBoveda(ruta: string): void {
  localStorage.setItem(LAST_VAULT_KEY, ruta);
}

export function leerUltimaBoveda(): string | null {
  return localStorage.getItem(LAST_VAULT_KEY);
}

export function borrarUltimaBoveda(): void {
  localStorage.removeItem(LAST_VAULT_KEY);
}

export function marcarDirty(valor: boolean): void {
  estado.dirty = valor;
  const tab = document.getElementById("editor-tab-filename");
  if (tab && estado.archivoSeleccionadoRuta) {
    const nom = estado.archivoSeleccionadoRuta.split("/").pop() || "";
    tab.textContent = valor ? `${nom} •` : nom;
  }
}

export function confirmarSiHayCambios(): boolean {
  if (!estado.dirty) return true;
  return window.confirm("Hay cambios sin guardar. ¿Descartarlos?");
}
