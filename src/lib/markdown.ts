import { marked } from "marked";
import DOMPurify from "dompurify";
import { escapeHtml } from "./html";
import { urlArchivoLocal } from "./tauri";
import { estado } from "../ui/estado";

marked.setOptions({ gfm: true, breaks: true });

function joinVault(rel: string): string | null {
  if (!estado.rutaBibliotecaActiva) return null;
  const clean = rel.replace(/^\/+/, "").replace(/\\/g, "/");
  return `${estado.rutaBibliotecaActiva.replace(/[\\/]$/, "")}\\${clean.replace(/\//g, "\\")}`;
}

export function renderMarkdown(raw: string): string {
  const withWiki = raw
    .replace(/!\[\[([^\]]+)\]\]/g, (_m, p1: string) => {
      const rel = String(p1).trim();
      const abs = joinVault(rel);
      if (abs && /\.(png|jpe?g|gif|webp|tif|tiff)$/i.test(rel)) {
        const src = urlArchivoLocal(abs);
        return `<p><img src="${src}" alt="${escapeHtml(rel)}" class="max-w-full rounded border border-slate-700" /></p>`;
      }
      return `<div class="p-2 border border-slate-700 rounded bg-slate-900 text-xs text-emerald-400 font-mono">Archivo: ${escapeHtml(rel)}</div>`;
    })
    .replace(/\[\[([^\]]+)\]\]/g, (_m, p1: string) => {
      const code = String(p1).trim();
      return `<a href="#" class="wiki-link px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono text-xs border border-indigo-500/30" data-wiki="${escapeHtml(code)}">${escapeHtml(code)}</a>`;
    });

  const html = marked.parse(withWiki, { async: false }) as string;
  return DOMPurify.sanitize(html, {
    ADD_ATTR: ["data-wiki", "class"],
    ADD_TAGS: ["img"],
  });
}
