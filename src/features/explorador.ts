import { escapeHtml } from "../lib/html";
import { estado } from "../ui/estado";
import { mostrarToast } from "../ui/toast";

type TreeHandlers = {
  abrirArchivo: (cat: string, archivo: string) => void | Promise<void>;
  eliminarFichaUi: (cat: string, archivo: string) => void | Promise<void>;
  renombrarFichaUi: (cat: string, archivo: string) => void | Promise<void>;
  eliminarCategoriaUi: (cat: string) => void | Promise<void>;
  renombrarCategoriaUi: (cat: string) => void | Promise<void>;
};

let handlers: TreeHandlers | null = null;

export function setTreeHandlers(h: TreeHandlers): void {
  handlers = h;
}

export function poblarSelectorCategorias(): void {
  const sel = document.getElementById("f-categoria") as HTMLSelectElement | null;
  if (!sel) return;
  if (estado.bovedaCategorias.length === 0) {
    sel.replaceChildren();
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "(Crea primero una categoría)";
    sel.appendChild(opt);
    return;
  }
  sel.replaceChildren();
  for (const c of estado.bovedaCategorias) {
    const opt = document.createElement("option");
    opt.value = c.nombre;
    opt.textContent = c.nombre;
    sel.appendChild(opt);
  }
}

export function renderizarArbol(): void {
  const cont = document.getElementById("categories-tree-container");
  if (!cont) return;
  cont.replaceChildren();

  if (!estado.rutaBibliotecaActiva) {
    const empty = document.createElement("div");
    empty.className = "p-4 text-center text-slate-500 text-xs space-y-2 mt-4";
    empty.innerHTML = `<i class="ph ph-folder-dashed text-3xl block text-slate-600 mx-auto"></i>`;
    const p = document.createElement("p");
    p.textContent = "No hay ninguna biblioteca abierta.";
    empty.appendChild(p);
    cont.appendChild(empty);
    return;
  }

  const q = estado.filtro.trim().toLowerCase();
  let totalDocs = 0;

  estado.bovedaCategorias.forEach((cat, idx) => {
    const archivos = q
      ? cat.archivos.filter(
          (a) =>
            a.nombre.toLowerCase().includes(q) ||
            a.ruta_relativa.toLowerCase().includes(q) ||
            cat.nombre.toLowerCase().includes(q),
        )
      : cat.archivos;
    if (q && archivos.length === 0 && !cat.nombre.toLowerCase().includes(q)) return;

    totalDocs += archivos.length;
    const catDiv = document.createElement("div");
    catDiv.className = "rounded-md overflow-hidden mb-1";

    const header = document.createElement("div");
    header.className =
      "flex items-center justify-between px-2 py-1.5 rounded hover:bg-slate-800 cursor-pointer text-xs text-slate-300 font-semibold group";
    header.innerHTML = `
      <div class="flex items-center space-x-2 truncate min-w-0">
        <i class="ph-bold ph-caret-down text-[10px] text-slate-400" data-toggle="${idx}"></i>
        <i class="ph-bold ph-folder text-amber-400"></i>
        <span class="truncate">${escapeHtml(cat.nombre)}</span>
      </div>
      <div class="flex items-center gap-1">
        <button type="button" class="hidden group-hover:inline-flex p-0.5 text-slate-500 hover:text-amber-300" data-ren-cat="${escapeHtml(cat.nombre)}" title="Renombrar categoría"><i class="ph ph-pencil-simple"></i></button>
        <button type="button" class="hidden group-hover:inline-flex p-0.5 text-slate-500 hover:text-rose-400" data-del-cat="${escapeHtml(cat.nombre)}" title="Eliminar categoría"><i class="ph ph-trash"></i></button>
        <span class="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400 font-mono">${archivos.length}</span>
      </div>`;
    header.addEventListener("click", (ev) => {
      const t = ev.target as HTMLElement;
      if (t.closest("[data-ren-cat]") || t.closest("[data-del-cat]")) return;
      document.getElementById(`cat-body-${idx}`)?.classList.toggle("hidden");
    });
    header.querySelector("[data-ren-cat]")?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      void handlers?.renombrarCategoriaUi(cat.nombre);
    });
    header.querySelector("[data-del-cat]")?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      void handlers?.eliminarCategoriaUi(cat.nombre);
    });

    const body = document.createElement("div");
    body.id = `cat-body-${idx}`;
    body.className = "pl-4 pr-1 py-0.5 space-y-0.5 border-l border-slate-700 ml-3";

    if (archivos.length === 0) {
      const empty = document.createElement("div");
      empty.className = "text-[11px] text-slate-500 py-1 italic";
      empty.textContent = "Sin fichas";
      body.appendChild(empty);
    } else {
      for (const a of archivos) {
        const row = document.createElement("div");
        const active = estado.archivoSeleccionadoRuta === a.ruta_relativa;
        row.className = `flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer text-slate-300 hover:bg-slate-800 group ${active ? "bg-blue-600/30 text-blue-200" : ""}`;
        const left = document.createElement("div");
        left.className = "flex items-center space-x-1.5 truncate min-w-0";
        left.innerHTML = `<i class="ph ph-file-text text-slate-400"></i>`;
        const span = document.createElement("span");
        span.className = "truncate text-[11px]";
        span.textContent = a.nombre;
        left.appendChild(span);
        const actions = document.createElement("div");
        actions.className = "hidden group-hover:flex items-center gap-0.5";
        actions.innerHTML = `
          <button type="button" class="p-0.5 text-slate-500 hover:text-amber-300" title="Renombrar"><i class="ph ph-pencil-simple"></i></button>
          <button type="button" class="p-0.5 text-slate-500 hover:text-rose-400" title="Eliminar"><i class="ph ph-trash"></i></button>`;
        const [renBtn, delBtn] = Array.from(actions.querySelectorAll("button"));
        renBtn?.addEventListener("click", (ev) => {
          ev.stopPropagation();
          void handlers?.renombrarFichaUi(cat.nombre, a.nombre);
        });
        delBtn?.addEventListener("click", (ev) => {
          ev.stopPropagation();
          void handlers?.eliminarFichaUi(cat.nombre, a.nombre);
        });
        row.appendChild(left);
        row.appendChild(actions);
        row.addEventListener("click", () => {
          void handlers?.abrirArchivo(cat.nombre, a.nombre);
        });
        body.appendChild(row);
      }
    }

    catDiv.appendChild(header);
    catDiv.appendChild(body);
    cont.appendChild(catDiv);
  });

  const stat = document.getElementById("stat-total-docs");
  if (stat) {
    stat.innerHTML = `<i class="ph ph-files text-slate-500"></i> `;
    const t = document.createTextNode(`${totalDocs} documentos`);
    stat.appendChild(t);
  }
  poblarSelectorCategorias();
}

export function aplicarFiltro(valor: string): void {
  estado.filtro = valor;
  renderizarArbol();
}

export function siguienteCodigo(serie = "REG"): string {
  const re = new RegExp(`AR-SBA-PI-${serie}-(\\d+)`, "i");
  let max = 0;
  for (const cat of estado.bovedaCategorias) {
    for (const a of cat.archivos) {
      const m = a.nombre.match(re) || a.nombre.match(/AR-SBA-PI-[A-Z]+-(\d+)/i);
      if (m) {
        const n = parseInt(m[1], 10);
        if (!Number.isNaN(n) && n > max) max = n;
      }
    }
  }
  const next = String(max + 1).padStart(4, "0");
  return `AR-SBA-PI-${serie}-${next}`;
}

export function buscarFichaPorCodigo(codigo: string): { cat: string; archivo: string } | null {
  const needle = codigo.replace(/\.md$/i, "").toLowerCase();
  for (const cat of estado.bovedaCategorias) {
    for (const a of cat.archivos) {
      const base = a.nombre.replace(/\.md$/i, "").toLowerCase();
      if (base === needle || a.nombre.toLowerCase().includes(needle)) {
        return { cat: cat.nombre, archivo: a.nombre };
      }
    }
  }
  mostrarToast(`No se encontró [[${codigo}]]`, "info");
  return null;
}
