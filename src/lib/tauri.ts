import { convertFileSrc, invoke as tauriInvoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import { getCurrentWindow } from "@tauri-apps/api/window";
import type { CategoriaNodo } from "../types";

export type DialogOpenFn = typeof open;
export type DialogSaveFn = typeof save;

let ready = false;

export async function initTauri(): Promise<boolean> {
  ready = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
  return ready;
}

export function isTauri(): boolean {
  return ready;
}

function requireTauri(): void {
  if (!ready) {
    throw new Error("NÍNIVE necesita ejecutarse como aplicación de escritorio (Tauri).");
  }
}

export async function invokeCmd<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  requireTauri();
  return tauriInvoke<T>(cmd, args);
}

export async function elegirCarpeta(title: string): Promise<string | null> {
  requireTauri();
  const res = await open({ directory: true, multiple: false, title });
  return typeof res === "string" ? res : null;
}

export async function elegirArchivo(title: string): Promise<string | null> {
  requireTauri();
  const res = await open({
    multiple: false,
    title,
    filters: [{ name: "Multimedia", extensions: ["jpg", "jpeg", "png", "gif", "webp", "pdf", "tif", "tiff"] }],
  });
  return typeof res === "string" ? res : null;
}

export async function elegirDestinoZip(defaultName: string): Promise<string | null> {
  requireTauri();
  const res = await save({
    title: "Exportar biblioteca",
    defaultPath: defaultName,
    filters: [{ name: "ZIP", extensions: ["zip"] }],
  });
  return typeof res === "string" ? res : null;
}

export function ventanaActual() {
  requireTauri();
  return getCurrentWindow();
}

export function urlArchivoLocal(rutaAbsoluta: string): string {
  return convertFileSrc(rutaAbsoluta);
}

export async function crearBiblioteca(rutaRaiz: string): Promise<string> {
  return invokeCmd("crear_biblioteca", { rutaRaiz });
}

export async function crearCategoria(rutaRaiz: string, nombreCategoria: string): Promise<string> {
  return invokeCmd("crear_categoria", { rutaRaiz, nombreCategoria });
}

export async function leerBiblioteca(rutaRaiz: string): Promise<CategoriaNodo[]> {
  return invokeCmd("leer_biblioteca_completa", { rutaRaiz });
}

export async function leerFicha(
  rutaRaiz: string,
  categoria: string,
  nombreArchivo: string,
): Promise<string> {
  return invokeCmd("leer_ficha", { rutaRaiz, categoria, nombreArchivo });
}

export async function guardarFicha(
  rutaRaiz: string,
  categoria: string,
  nombreArchivo: string,
  contenido: string,
): Promise<string> {
  return invokeCmd("guardar_ficha_en_categoria", {
    rutaRaiz,
    categoria,
    nombreArchivo,
    contenido,
  });
}

export async function copiarAdjunto(rutaRaiz: string, rutaOrigen: string): Promise<string> {
  return invokeCmd("copiar_adjunto", { rutaRaiz, rutaOrigen });
}

export async function eliminarFicha(
  rutaRaiz: string,
  categoria: string,
  nombreArchivo: string,
): Promise<string> {
  return invokeCmd("eliminar_ficha", { rutaRaiz, categoria, nombreArchivo });
}

export async function eliminarCategoria(rutaRaiz: string, nombreCategoria: string): Promise<string> {
  return invokeCmd("eliminar_categoria", { rutaRaiz, nombreCategoria });
}

export async function renombrarFicha(
  rutaRaiz: string,
  categoria: string,
  nombreActual: string,
  nombreNuevo: string,
): Promise<string> {
  return invokeCmd("renombrar_ficha", { rutaRaiz, categoria, nombreActual, nombreNuevo });
}

export async function renombrarCategoria(
  rutaRaiz: string,
  nombreActual: string,
  nombreNuevo: string,
): Promise<string> {
  return invokeCmd("renombrar_categoria", { rutaRaiz, nombreActual, nombreNuevo });
}

export async function exportarZip(rutaRaiz: string, rutaDestinoZip: string): Promise<string> {
  return invokeCmd("exportar_biblioteca_zip", { rutaRaiz, rutaDestinoZip });
}
