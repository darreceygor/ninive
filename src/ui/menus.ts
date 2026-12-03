import { estado } from "./estado";

export function toggleMenu(menuId: string): void {
  const targetMenu = document.getElementById(menuId);
  if (!targetMenu) return;
  const isAlreadyOpen = !targetMenu.classList.contains("hidden");
  document.querySelectorAll(".menu-container > div").forEach((menu) => menu.classList.add("hidden"));
  if (!isAlreadyOpen) targetMenu.classList.remove("hidden");
}

export function cerrarMenus(): void {
  document.querySelectorAll(".menu-container > div").forEach((menu) => menu.classList.add("hidden"));
}

export function enableButton(id: string, extraOn?: string[], extraOff?: string[]): void {
  const btn = document.getElementById(id) as HTMLButtonElement | null;
  if (!btn) return;
  btn.disabled = false;
  btn.classList.remove("text-slate-500", "cursor-not-allowed", "text-slate-600");
  extraOff?.forEach((c) => btn.classList.remove(c));
  extraOn?.forEach((c) => btn.classList.add(c));
}

export function actualizarMenusPorModo(): void {
  const formBtn = document.getElementById("menu-btn-formulario") as HTMLButtonElement | null;
  const editBtn = document.getElementById("menu-btn-editar") as HTMLButtonElement | null;
  if (formBtn) {
    const on = estado.currentMode === "form";
    formBtn.disabled = !on;
    formBtn.classList.toggle("text-slate-500", !on);
    formBtn.classList.toggle("cursor-not-allowed", !on);
    formBtn.classList.toggle("text-slate-200", on);
    formBtn.classList.toggle("hover:bg-desktop-hover", on);
  }
  if (editBtn) {
    const on = estado.currentMode === "editor";
    editBtn.disabled = !on;
    editBtn.classList.toggle("text-slate-500", !on);
    editBtn.classList.toggle("cursor-not-allowed", !on);
    editBtn.classList.toggle("text-slate-200", on);
    editBtn.classList.toggle("hover:bg-desktop-hover", on);
  }
}

export function habilitarUiBiblioteca(): void {
  enableButton("menu-btn-inicio", ["text-slate-200", "hover:bg-desktop-hover"]);
  enableButton("menu-item-exportar", ["text-slate-200"]);
  enableButton("btn-top-nuevo-form", ["bg-blue-600/80", "text-white", "hover:bg-blue-600"], [
    "bg-blue-600/50",
    "text-slate-400",
    "cursor-not-allowed",
  ]);
  enableButton("btn-side-nueva-cat", ["text-slate-300", "hover:text-amber-400"]);
  enableButton("btn-side-nuevo-doc", ["text-slate-300", "hover:text-blue-400"]);
}

export function initMenuListeners(): void {
  document.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    if (!t.closest(".menu-container")) cerrarMenus();
  });
}
