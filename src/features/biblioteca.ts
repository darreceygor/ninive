import {
  crearBiblioteca,
  crearCategoria,
  elegirCarpeta,
  elegirDestinoZip,
  eliminarCategoria,
  eliminarFicha,
  exportarZip,
  isTauri,
  leerBiblioteca,
  renombrarCategoria,
  renombrarFicha,
  guardarFicha,
} from "../lib/tauri";
import {
  borrarUltimaBoveda,
  estado,
  guardarUltimaBoveda,
  leerUltimaBoveda,
  marcarDirty,
} from "../ui/estado";
import { habilitarUiBiblioteca } from "../ui/menus";
import { mostrarToast } from "../ui/toast";
import { actualizarCabeceraBiblioteca, mostrarVista } from "../ui/vistas";
import { renderizarArbol } from "./explorador";

const DEMO_FICHAS: { categoria: string; archivo: string; contenido: string }[] = [
  {
    categoria: "01_Documentos_Tecnicos",
    archivo: "AR-SBA-PI-DOC-0001.md",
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
![[adjuntos/manual_krupp.jpg]]
`,
  },
  {
    categoria: "02_Maquinaria_e_Instalaciones",
    archivo: "AR-SBA-PI-MAQ-0001.md",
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
![[adjuntos/motor_deutz.jpg]]
`,
  },
];

function requireDesktop(): boolean {
  if (!isTauri()) {
    mostrarToast("Abrí NÍNIVE con npm run tauri dev (no funciona en el navegador solo).", "error");
    return false;
  }
  return true;
}

export function aplicarBibliotecaCargada(): void {
  habilitarUiBiblioteca();
  actualizarCabeceraBiblioteca();
  renderizarArbol();
  mostrarVista("dashboard");
}

export async function cargarDesdeRuta(
  ruta: string,
  opts?: { persistir?: boolean; toast?: boolean },
): Promise<void> {
  const cats = await leerBiblioteca(ruta);
  estado.rutaBibliotecaActiva = ruta;
  estado.bovedaCategorias = cats;
  estado.archivoSeleccionadoRuta = null;
  estado.categoriaSeleccionada = null;
  marcarDirty(false);
  if (opts?.persistir !== false) guardarUltimaBoveda(ruta);
  aplicarBibliotecaCargada();
  if (opts?.toast !== false) mostrarToast(`Biblioteca cargada: ${ruta}`);
}

export async function restaurarUltimaBovedaAlIniciar(): Promise<void> {
  const path = leerUltimaBoveda();
  if (!path || !isTauri()) return;
  try {
    await cargarDesdeRuta(path, { persistir: false, toast: false });
    mostrarToast("Se restauró la última biblioteca", "info");
  } catch {
    borrarUltimaBoveda();
    mostrarToast("No se encontró la última biblioteca", "error");
  }
}

export async function accionCrearBiblioteca(): Promise<void> {
  if (!requireDesktop()) return;
  try {
    const base = await elegirCarpeta("Seleccionar carpeta para la Biblioteca");
    if (!base) return;
    const nombreBoveda = window.prompt("Nombre de la nueva biblioteca:", "Calera_1888_Patrimonio");
    if (!nombreBoveda) return;
    const rutaCompleta = `${base.replace(/[\\/]$/, "")}\\${nombreBoveda.trim()}`;
    await crearBiblioteca(rutaCompleta);
    estado.rutaBibliotecaActiva = rutaCompleta;
    estado.bovedaCategorias = [];
    guardarUltimaBoveda(rutaCompleta);
    aplicarBibliotecaCargada();
    mostrarToast(`Biblioteca creada en: ${rutaCompleta}`);
  } catch (e) {
    mostrarToast(String(e), "error");
  }
}

export async function accionCargarBiblioteca(): Promise<void> {
  if (!requireDesktop()) return;
  try {
    const ruta = await elegirCarpeta("Abrir Biblioteca existente");
    if (!ruta) return;
    await cargarDesdeRuta(ruta);
  } catch (e) {
    mostrarToast(String(e), "error");
  }
}

export async function cargarBibliotecaDemo(): Promise<void> {
  if (!requireDesktop()) return;
  try {
    const base = await elegirCarpeta("Carpeta donde crear la demo Calera 1888");
    if (!base) return;
    const rutaCompleta = `${base.replace(/[\\/]$/, "")}\\Calera_1888_Sierras_Bayas`;
    await crearBiblioteca(rutaCompleta);
    const cats = new Set(DEMO_FICHAS.map((d) => d.categoria));
    for (const cat of cats) {
      try {
        await crearCategoria(rutaCompleta, cat);
      } catch {
        /* ya existe */
      }
    }
    for (const f of DEMO_FICHAS) {
      await guardarFicha(rutaCompleta, f.categoria, f.archivo, f.contenido);
    }
    await cargarDesdeRuta(rutaCompleta);
    mostrarToast("Biblioteca demostrativa Calera 1888 escrita en disco");
  } catch (e) {
    mostrarToast(String(e), "error");
  }
}

export async function accionNuevaCategoria(): Promise<void> {
  if (!estado.rutaBibliotecaActiva) {
    mostrarToast("Primero abrí o creá una biblioteca.", "error");
    return;
  }
  if (!requireDesktop()) return;
  const nombre = window.prompt("Nombre de la nueva categoría (subcarpeta):");
  if (!nombre) return;
  const catSanitizada = nombre.trim().replace(/[\\/:*?"<>| ]/g, "_");
  try {
    await crearCategoria(estado.rutaBibliotecaActiva, catSanitizada);
    await recargarExploradorCategorias(false);
    mostrarToast(`Categoría "${catSanitizada}" lista.`);
  } catch (e) {
    mostrarToast(String(e), "error");
  }
}

export async function recargarExploradorCategorias(toast = true): Promise<void> {
  if (!estado.rutaBibliotecaActiva || !requireDesktop()) return;
  try {
    estado.bovedaCategorias = await leerBiblioteca(estado.rutaBibliotecaActiva);
    renderizarArbol();
    if (toast) mostrarToast("Directorio sincronizado", "info");
  } catch (e) {
    mostrarToast(String(e), "error");
  }
}

export async function accionExportarBiblioteca(): Promise<void> {
  if (!estado.rutaBibliotecaActiva) {
    mostrarToast("No hay biblioteca para exportar.", "error");
    return;
  }
  if (!requireDesktop()) return;
  try {
    const nombre = `${estado.rutaBibliotecaActiva.split(/[\\/]/).pop() || "biblioteca"}.zip`;
    const dest = await elegirDestinoZip(nombre);
    if (!dest) return;
    const msg = await exportarZip(estado.rutaBibliotecaActiva, dest);
    mostrarToast(msg);
  } catch (e) {
    mostrarToast(String(e), "error");
  }
}

export async function eliminarFichaUi(cat: string, archivo: string): Promise<void> {
  if (!estado.rutaBibliotecaActiva || !requireDesktop()) return;
  if (!window.confirm(`¿Eliminar ${archivo}?`)) return;
  try {
    await eliminarFicha(estado.rutaBibliotecaActiva, cat, archivo);
    if (estado.archivoSeleccionadoRuta?.endsWith(archivo)) {
      estado.archivoSeleccionadoRuta = null;
      marcarDirty(false);
      mostrarVista("dashboard");
    }
    await recargarExploradorCategorias(false);
    mostrarToast(`Eliminada ${archivo}`);
  } catch (e) {
    mostrarToast(String(e), "error");
  }
}

export async function renombrarFichaUi(cat: string, archivo: string): Promise<void> {
  if (!estado.rutaBibliotecaActiva || !requireDesktop()) return;
  const nuevo = window.prompt("Nuevo nombre de archivo:", archivo);
  if (!nuevo || nuevo === archivo) return;
  const nom = nuevo.endsWith(".md") ? nuevo : `${nuevo}.md`;
  try {
    await renombrarFicha(estado.rutaBibliotecaActiva, cat, archivo, nom);
    await recargarExploradorCategorias(false);
    mostrarToast(`Renombrado a ${nom}`);
  } catch (e) {
    mostrarToast(String(e), "error");
  }
}

export async function eliminarCategoriaUi(cat: string): Promise<void> {
  if (!estado.rutaBibliotecaActiva || !requireDesktop()) return;
  if (!window.confirm(`¿Eliminar la categoría "${cat}" y todas sus fichas?`)) return;
  try {
    await eliminarCategoria(estado.rutaBibliotecaActiva, cat);
    await recargarExploradorCategorias(false);
    mostrarToast(`Categoría "${cat}" eliminada`);
  } catch (e) {
    mostrarToast(String(e), "error");
  }
}

export async function renombrarCategoriaUi(cat: string): Promise<void> {
  if (!estado.rutaBibliotecaActiva || !requireDesktop()) return;
  const nuevo = window.prompt("Nuevo nombre de categoría:", cat);
  if (!nuevo || nuevo === cat) return;
  const nom = nuevo.trim().replace(/[\\/:*?"<>| ]/g, "_");
  try {
    await renombrarCategoria(estado.rutaBibliotecaActiva, cat, nom);
    await recargarExploradorCategorias(false);
    mostrarToast(`Categoría renombrada a ${nom}`);
  } catch (e) {
    mostrarToast(String(e), "error");
  }
}
