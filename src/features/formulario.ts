import { copiarAdjunto, elegirArchivo, guardarFicha, isTauri } from "../lib/tauri";
import { yamlQuote } from "../lib/yaml";
import { estado } from "../ui/estado";
import { mostrarToast } from "../ui/toast";
import { mostrarVista } from "../ui/vistas";
import { accionNuevaCategoria, recargarExploradorCategorias } from "./biblioteca";
import { siguienteCodigo } from "./explorador";
import { abrirArchivo } from "./editor";

function val(id: string): string {
  return (document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement)
    .value;
}

function setVal(id: string, value: string): void {
  (document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement).value = value;
}

export async function iniciarNuevoFormulario(): Promise<void> {
  if (!estado.rutaBibliotecaActiva) {
    mostrarToast("Creá o cargá una biblioteca primero.", "error");
    return;
  }
  if (estado.bovedaCategorias.length === 0) {
    mostrarToast("Creá al menos una categoría antes de catalogar.", "info");
    await accionNuevaCategoria();
    return;
  }

  mostrarVista("form");
  setVal("f-cod-ref", siguienteCodigo("REG"));
  setVal("f-titulo", "");
  setVal("f-fechas", String(new Date().getFullYear()));
  setVal("f-productor", "");
  setVal("f-ingreso", "");
  setVal("f-alcance", "");
  setVal("f-adjunto", "");
  setVal("f-relacionados", "");
  setVal("f-acceso", "");
  setVal("f-notas", "");
  setVal("f-control", "");
  ocultarChecklist();
}

export function cargarPlantillaDemo(): void {
  setVal("f-titulo", "[Hornos continuos de calcinación tipo tonel]");
  setVal("f-fechas", "c. 1910 - 1955");
  setVal("f-productor", "Compañía Calera Sierras Bayas");
  setVal("f-alcance", "Batería de hornos construidos en mampostería de piedra caliza.");
  setVal("f-adjunto", "adjuntos/hornos_tonel_1910.jpg");
  setVal("f-relacionados", "[[AR-SBA-PI-PLN-0001]]");
  setVal("f-acceso", "Consulta en sala / reproducción restringida");
  setVal("f-notas", "Relevamiento in situ Laboratorio 3 — CREA.");
  setVal("f-control", `Descripción elaborada ${new Date().toISOString().slice(0, 10)}`);
  mostrarToast("Plantilla predeterminada cargada", "info");
}

function ocultarChecklist(): void {
  document.getElementById("isad-checklist")?.classList.add("hidden");
}

export function validarCamposFormulario(): boolean {
  const checks: { ok: boolean; label: string }[] = [
    { ok: Boolean(val("f-cod-ref").trim()), label: "Código de referencia" },
    { ok: Boolean(val("f-titulo").trim()), label: "Título" },
    { ok: Boolean(val("f-fechas").trim()), label: "Fechas" },
    { ok: Boolean(val("f-categoria").trim()), label: "Categoría destino" },
    { ok: Boolean(val("f-nivel").trim()), label: "Nivel de descripción" },
    { ok: Boolean(val("f-productor").trim()), label: "Productor" },
  ];
  const panel = document.getElementById("isad-checklist");
  if (panel) {
    panel.classList.remove("hidden");
    panel.replaceChildren();
    const title = document.createElement("div");
    title.className = "text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2";
    title.textContent = "Validación ISAD(G)";
    panel.appendChild(title);
    for (const c of checks) {
      const row = document.createElement("div");
      row.className = `text-xs ${c.ok ? "text-emerald-400" : "text-rose-400"}`;
      row.textContent = `${c.ok ? "OK" : "Falta"} — ${c.label}`;
      panel.appendChild(row);
    }
  }
  return checks.every((c) => c.ok);
}

export async function elegirAdjuntoFormulario(): Promise<void> {
  if (!estado.rutaBibliotecaActiva || !isTauri()) {
    mostrarToast("Abrí una biblioteca en escritorio para adjuntar archivos.", "error");
    return;
  }
  try {
    const origen = await elegirArchivo("Seleccionar adjunto");
    if (!origen) return;
    const rel = await copiarAdjunto(estado.rutaBibliotecaActiva, origen);
    setVal("f-adjunto", rel);
    mostrarToast(`Adjunto copiado: ${rel}`);
  } catch (e) {
    mostrarToast(String(e), "error");
  }
}

export async function guardarFichaDesdeFormulario(): Promise<void> {
  if (!estado.rutaBibliotecaActiva) return;
  if (!validarCamposFormulario()) {
    mostrarToast("Completá los campos obligatorios ISAD(G).", "error");
    return;
  }

  const cod = val("f-cod-ref").trim();
  const tit = val("f-titulo").trim();
  const fec = val("f-fechas").trim();
  const catNom = val("f-categoria");
  const niv = val("f-nivel");
  const prod = val("f-productor").trim() || "No identificado";
  const ing = val("f-ingreso").trim();
  const alc = val("f-alcance").trim();
  const adj = val("f-adjunto").trim();
  const rel = val("f-relacionados").trim();
  const acceso = val("f-acceso").trim();
  const notas = val("f-notas").trim();
  const control = val("f-control").trim();

  const md = `---
cod_referencia: ${yamlQuote(cod)}
titulo: ${yamlQuote(tit)}
fechas: ${yamlQuote(fec)}
nivel_descripcion: ${yamlQuote(niv)}
productor: ${yamlQuote(prod)}
forma_ingreso: ${yamlQuote(ing)}
archivo_adjunto: ${yamlQuote(adj)}
unidades_relacionadas: ${yamlQuote(rel)}
condiciones_acceso: ${yamlQuote(acceso)}
notas: ${yamlQuote(notas)}
control_descripcion: ${yamlQuote(control)}
tags:
  - isad-g
  - patrimonio-industrial
---

# ${tit}
> **Código:** \`${cod}\` | **Productor:** ${prod}

## 1. Área de Identificación
- **Fechas:** ${fec}
- **Nivel:** ${niv}

## 2. Área de Contexto
- **Productor:** ${prod}
- **Forma de ingreso:** ${ing || "—"}

## 3. Alcance y Contenido
${alc || "—"}

${adj ? `![[${adj}]]` : ""}

## 4. Condiciones de acceso
${acceso || "—"}

## 6. Notas
${notas || "—"}

## 7. Control de la descripción
${control || "—"}

${rel ? `Unidades relacionadas: ${rel}` : ""}
`;

  try {
    await guardarFicha(estado.rutaBibliotecaActiva, catNom, `${cod}.md`, md);
    await recargarExploradorCategorias(false);
    mostrarToast(`Ficha guardada: ${catNom}/${cod}.md`);
    await abrirArchivo(catNom, `${cod}.md`);
  } catch (e) {
    mostrarToast(String(e), "error");
  }
}

export function cerrarFormulario(): void {
  mostrarVista("dashboard");
}
