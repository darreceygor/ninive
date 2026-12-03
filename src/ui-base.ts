// src/ui-base.ts
// Funciones de interfaz que antes estaban en un <script> dentro de index.html.
// En la app compilada la política de seguridad (CSP) no permite scripts ni
// onclick escritos en el HTML, así que viven acá y se enlazan desde main.ts.

export function toggleMenu(menuId: string) {
  const targetMenu = document.getElementById(menuId);
  if (!targetMenu) return;
  const isAlreadyOpen = !targetMenu.classList.contains("hidden");
  document.querySelectorAll(".menu-container > div").forEach(menu => menu.classList.add("hidden"));
  if (!isAlreadyOpen) {
    targetMenu.classList.remove("hidden");
  }
}

document.addEventListener("click", (e) => {
  if (!(e.target as HTMLElement).closest(".menu-container")) {
    document.querySelectorAll(".menu-container > div").forEach(menu => menu.classList.add("hidden"));
  }
});

export function openModal(id: string) { document.getElementById(id)?.classList.remove("hidden"); }
export function closeModal(id: string) { document.getElementById(id)?.classList.add("hidden"); }

function formularioVisible(): boolean {
  if (document.getElementById("view-formulario")?.classList.contains("hidden")) {
    alert("Abrí un formulario (nuevo o en edición) para usar esta opción.");
    return false;
  }
  return true;
}

export function validarCamposFormulario() {
  if (!formularioVisible()) return;
  const form = document.getElementById("active-catalog-form") as HTMLFormElement;
  const faltantes = [...form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("[required]")]
    .filter(el => !el.value.trim())
    .map(el => el.closest("div")?.querySelector("label")?.textContent?.replace("*", "").trim() ?? el.name);
  if (faltantes.length) {
    alert("⚠️ Faltan campos obligatorios ISAD(G):\n- " + faltantes.join("\n- "));
    form.reportValidity();
  } else {
    alert("✅ Campos obligatorios ISAD(G) validados con éxito.");
  }
}

export function cargarPlantillaDemo() {
  if (!formularioVisible()) return;
  const form = document.getElementById("active-catalog-form") as HTMLFormElement;
  const valores: Record<string, string> = {
    titulo: "[Hornos continuos de calcinación tipo tonel]",
    fechas: "c. 1910 - 1955",
    nivel_descripcion: "Unidad documental simple",
    tipologia: "Elemento industrial / Maquinaria",
    volumen_soporte: "1 fotografía digital / JPG 4000x3000 px",
    productor: "Compañía Calera Sierras Bayas",
    forma_ingreso: "Relevamiento fotográfico in situ",
    alcance_contenido: "Batería de hornos construidos en mampostería de piedra caliza con chimeneas de ventilación y rampa de tolvas superiores.",
    condiciones_acceso: "Consulta libre",
    localizacion_originales: "In situ en Sierras Bayas",
    unidades_relacionadas: "[[AR-SBA-PI-PLA-0001]]",
    notas: "Relevamiento in situ Laboratorio 3 — CREA.",
  };
  for (const [nombre, valor] of Object.entries(valores)) {
    const campo = form.elements.namedItem(nombre) as HTMLInputElement | null;
    if (campo) campo.value = valor;
  }
}
