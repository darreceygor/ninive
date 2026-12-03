// src/wiki.ts
// ============================================================================
// GENERADOR DE LA WIKI PÚBLICA
// Convierte las fichas .md de la biblioteca en un sitio estilo Wikipedia: un
// único index.html (plantilla + datos JSON incrustados) que funciona abriéndolo
// directamente en el navegador o subiéndolo a cualquier hosting estático.
//
// Solo se publica el contenido descriptivo de cada ficha: se omiten códigos de
// referencia, localización física, datos de control/catalogación y de gestión.
//
// Este módulo no toca el disco: main.ts le pasa las fichas leídas y escribe el
// resultado con el comando Rust `publicar_wiki`.
// ============================================================================
import plantillaIncorporada from "./wiki-plantilla.html?raw";
import motorJuegos from "./juegos/motor.js?raw";

export const NOMBRE_SITIO_WIKI = "Calera 1888 — Patrimonio";
export const RUTA_PLANTILLA_WIKI = "_wiki/plantilla.html";
export const RUTA_DESCRIPCIONES_WIKI = "_wiki/descripciones_adjuntos.json";
export const RUTA_SITIO_WIKI = "_wiki/sitio/index.html";

export interface FichaFuente {
  carpeta: string;   // nombre de la carpeta de categoría, p. ej. "01_Documentos_Tecnicos"
  archivo: string;   // nombre del .md
  contenido: string; // texto completo de la ficha
}

export interface DescripcionAdjunto {
  titulo?: string;
  descripcion?: string;
}

export interface EntradaWiki {
  fichas: FichaFuente[];
  adjuntos: string[]; // rutas relativas existentes, p. ej. "adjuntos/cat_2/foto.jpg"
  descripciones?: Record<string, DescripcionAdjunto>;
  plantilla?: string | null; // plantilla personalizada de la biblioteca (opcional)
  nombreSitio?: string;
  fecha?: Date;
}

export interface ResultadoWiki {
  html: string;
  adjuntosUsados: string[];
  totalArticulos: number;
  sinDescripcion: string[];
}

interface Medio {
  src: string;
  imagen: boolean;
  ext: string;
  nombre?: string;
  descripcion?: string;
}

export interface Articulo {
  id: string;
  titulo: string;
  categoria: string;
  lead: string;
  html: string;
  infobox: [string, string][];
  coords: [number, number] | null;
  medios: Medio[];
  relacionados: string[];
  enlazado_desde: string[];
  resumen: string;
  texto: string;
  fechas: string;       // tal como está en la ficha ("c. 1925", "1890-1950")
  anio: number | null;  // primer año de 4 cifras, para los juegos
  juego?: string;       // solo fichas de juegos/: id del juego en el motor (src/juegos/motor.js)
  /** Solo para la app (abrir la ficha desde un juego). No se publica en la wiki. */
  origen?: { carpeta: string; archivo: string };
}

/** Carpeta de la biblioteca con las fichas de los juegos (no es una categoría ISAD(G)). */
export const CARPETA_JUEGOS = "juegos";

/** Primer año de 4 cifras de un texto de fechas: "c. 1925" → 1925, "1890-1950" → 1890. */
export function anioDeFechas(fechas: string): number | null {
  const m = (fechas || "").match(/\b(1[5-9]\d\d|20\d\d)\b/);
  return m ? Number(m[1]) : null;
}

type Valor = string | string[];
interface Ficha extends FichaFuente {
  datos: Record<string, Valor>;
  cuerpo: string;
  id: string;
  titulo: string;
}

const IMAGENES = new Set(["png", "jpg", "jpeg", "gif", "webp", "svg"]);
const CORRECCIONES: Record<string, string> = {
  Tecnicos: "Técnicos", Cartografia: "Cartografía", Categoria: "Categoría",
  categoria: "categoría", Fotografias: "Fotografías",
};
const COORD_RE = /(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/;
const VACIO = new Set(["", "—", "-"]);

// ---------------------------------------------------------------- utilidades

const escapar = (s: string) =>
  s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const sinAcentos = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{Mn}/gu, "");

const slug = (s: string) => sinAcentos(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "articulo";

const extension = (ruta: string) => {
  const nombre = ruta.split("/").pop() || "";
  const i = nombre.lastIndexOf(".");
  return i > 0 ? nombre.slice(i + 1).toLowerCase() : "";
};

const nombreBase = (ruta: string) => {
  const nombre = ruta.split("/").pop() || ruta;
  const i = nombre.lastIndexOf(".");
  return i > 0 ? nombre.slice(0, i) : nombre;
};

const mayuscula = (s: string) => s.slice(0, 1).toUpperCase() + s.slice(1);

function limpio(v: Valor | undefined): string {
  if (Array.isArray(v)) return "";
  const t = (v ?? "").trim();
  return VACIO.has(t) ? "" : t;
}

function tituloLimpio(t: string): string {
  t = (t || "").trim();
  if (t.startsWith("[") && t.endsWith("]") && !t.startsWith("[[")) t = t.slice(1, -1).trim();
  return t || "Sin título";
}

export function nombreCategoria(carpeta: string): string {
  const nombre = carpeta.replace(/^\d+[_\-\s]*/, "").replace(/[_-]/g, " ").trim();
  return mayuscula(nombre.split(/\s+/).map(p => CORRECCIONES[p] ?? p).join(" "));
}

// ---------------------------------------------------------------- frontmatter YAML (subconjunto que escribe NÍNIVE)

function valorYaml(v: string): string {
  v = v.trim();
  if (v.length >= 2 && v[0] === '"' && v.endsWith('"')) return v.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, "\\");
  if (v.length >= 2 && v[0] === "'" && v.endsWith("'")) return v.slice(1, -1).replace(/''/g, "'");
  return v;
}

function parsearFrontmatter(texto: string): { datos: Record<string, Valor>; cuerpo: string } {
  texto = texto.replace(/^﻿/, "").replace(/\r\n/g, "\n");
  if (!texto.startsWith("---")) return { datos: {}, cuerpo: texto };
  const fin = texto.indexOf("\n---", 3);
  if (fin === -1) return { datos: {}, cuerpo: texto };
  const datos: Record<string, Valor> = {};
  let clave: string | null = null;
  for (const linea of texto.slice(3, fin).split("\n")) {
    if (!linea.trim()) continue;
    const item = linea.match(/^\s+-\s*(.*)$/);
    if (item && clave) {
      if (!Array.isArray(datos[clave])) datos[clave] = [];
      (datos[clave] as string[]).push(valorYaml(item[1]));
      continue;
    }
    const par = linea.match(/^([\w-]+):\s*(.*)$/);
    if (par) {
      clave = par[1];
      const valor = par[2].trim();
      datos[clave] = valor === "[]" ? [] : valorYaml(valor);
    }
  }
  return { datos, cuerpo: texto.slice(fin + 4) };
}

// ---------------------------------------------------------------- markdown mínimo

type Resolver = (clave: string) => Ficha | undefined;

function formato(s: string): string {
  return s
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/__(.+?)__/g, "<b>$1</b>")
    .replace(/(?<![\p{L}\p{N}_*])\*(?!\s)(.+?)(?<!\s)\*(?![\p{L}\p{N}_])/gu, "<i>$1</i>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*/g, "");
}

function enLinea(texto: string, resolver: Resolver): string {
  const partes: string[] = [];
  let pos = 0;
  // enlaces internos [[COD]] o [[COD|alias]]; los embebidos ![[...]] se descartan
  for (const m of texto.matchAll(/!?\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)) {
    partes.push(formato(escapar(texto.slice(pos, m.index))));
    if (!m[0].startsWith("!")) {
      const destino = resolver(m[1].trim());
      if (destino) partes.push(`<a href="#/a/${destino.id}">${escapar(m[2] || destino.titulo)}</a>`);
    }
    pos = m.index! + m[0].length;
  }
  partes.push(formato(escapar(texto.slice(pos))));
  return partes.join("");
}

function markdownAHtml(lineas: string[], resolver: Resolver): string {
  const out: string[] = [];
  const parrafo: string[] = [];
  let lista: "ul" | "ol" | null = null;

  const cerrar = () => {
    if (parrafo.length) {
      const contenido = enLinea(parrafo.join(" "), resolver).trim();
      if (contenido) out.push(`<p>${contenido}</p>`);
      parrafo.length = 0;
    }
    if (lista) {
      out.push(`</${lista}>`);
      lista = null;
    }
  };

  for (const linea of lineas) {
    const s = linea.trim();
    if (!s) { cerrar(); continue; }
    const h = s.match(/^(#{2,6})\s+(.*)$/);
    if (h) {
      cerrar();
      const nivel = Math.min(Math.max(h[1].length, 2), 4);
      const txt = enLinea(h[2], resolver).replace(/<[^>]+>/g, "").trim();
      if (txt) out.push(`<h${nivel}>${txt}</h${nivel}>`);
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(s)) { cerrar(); out.push("<hr>"); continue; }
    const li = s.match(/^([-*+]|\d+[.)])\s+(.*)$/);
    if (li) {
      const tipo = /^\d/.test(li[1]) ? "ol" : "ul";
      if (parrafo.length) cerrar();
      if (lista !== tipo) {
        if (lista) out.push(`</${lista}>`);
        out.push(`<${tipo}>`);
        lista = tipo;
      }
      out.push(`<li>${enLinea(li[2], resolver)}</li>`);
      continue;
    }
    if (s.startsWith(">")) {
      cerrar();
      out.push(`<blockquote>${enLinea(s.replace(/^[>\s]+/, ""), resolver)}</blockquote>`);
      continue;
    }
    if (lista) cerrar();
    parrafo.push(s);
  }
  cerrar();

  // limpiar separadores sobrantes al inicio/fin y duplicados
  while (out[0] === "<hr>") out.shift();
  while (out[out.length - 1] === "<hr>") out.pop();
  return out.filter((b, i) => !(b === "<hr>" && out[i - 1] === "<hr>")).join("\n");
}

// ---------------------------------------------------------------- texto libre del cuerpo

/** Devuelve las líneas escritas a mano, sin el formulario ISAD(G) que NÍNIVE repite en el cuerpo. */
function contenidoLibre(cuerpo: string): { lineas: string[]; embebidos: string[] } {
  const embebidos: string[] = [];
  const lineas: string[] = [];
  let encabezadoPendiente: string | null = null;
  for (const linea of cuerpo.split("\n")) {
    const s = linea.trim();
    for (const m of s.matchAll(/!\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)) embebidos.push(m[1].trim());
    if (/^#\s/.test(s)) continue;
    if (s.startsWith(">") && s.includes("Código:")) continue;
    if (/^[-*]\s+\*\*[^*]+:\*\*/.test(s)) continue;
    if (/^(!\[\[[^\]]+\]\]\s*)+$/.test(s)) continue;
    const area = s.match(/^##\s+(\d+\.\s*)?(Área de\s+)?(.*)$/);
    if (area && (area[1] || area[2])) {
      encabezadoPendiente = mayuscula(area[3].trim());
      continue;
    }
    if (s && encabezadoPendiente !== null) {
      if (!/^(-{3,}|#)/.test(s)) lineas.push(`## ${encabezadoPendiente}`);
      encabezadoPendiente = null;
    }
    lineas.push(linea);
  }
  return { lineas, embebidos };
}

const primerParrafo = (html: string) =>
  [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m => m[1].replace(/<[^>]+>/g, "").trim()).filter(Boolean).join(" ");

// ---------------------------------------------------------------- construcción

export interface ResultadoArticulos {
  articulos: Articulo[];
  adjuntosUsados: string[];
  sinDescripcion: string[];
}

/**
 * Convierte las fichas en artículos (lo que muestra la wiki y usan los juegos).
 * No toca el disco: la app y la wiki le pasan las fichas ya leídas.
 */
export function construirArticulos(entrada: Pick<EntradaWiki, "fichas" | "adjuntos" | "descripciones">): ResultadoArticulos {
  const descripciones = entrada.descripciones || {};

  const fichas: Ficha[] = entrada.fichas
    .filter(f => !f.carpeta.startsWith("_") && !f.carpeta.startsWith("."))
    .sort((a, b) => `${a.carpeta}/${a.archivo}`.localeCompare(`${b.carpeta}/${b.archivo}`))
    .map(f => ({ ...f, ...parsearFrontmatter(f.contenido), id: "", titulo: "" }));

  // índice de identificadores (código interno → artículo); el código nunca se muestra
  const usados = new Set<string>();
  const porClave = new Map<string, Ficha>();
  for (const f of fichas) {
    const t = tituloLimpio(limpio(f.datos.titulo) || nombreBase(f.archivo));
    const base = slug(t);
    let id = base;
    for (let n = 2; usados.has(id); n++) id = `${base}-${n}`;
    usados.add(id);
    f.id = id;
    f.titulo = t;
    for (const clave of [nombreBase(f.archivo), limpio(f.datos.cod_referencia), t]) {
      if (clave) porClave.set(clave.toLowerCase(), f);
    }
  }
  const resolver: Resolver = clave => porClave.get(clave.toLowerCase());

  // adjuntos disponibles: por ruta relativa y por nombre de archivo
  const archivos = new Map<string, string>();
  for (const rel of entrada.adjuntos) {
    const r = rel.replace(/\\/g, "/");
    if (!archivos.has(r.toLowerCase())) archivos.set(r.toLowerCase(), r);
    const nombre = (r.split("/").pop() || "").toLowerCase();
    if (!archivos.has(nombre)) archivos.set(nombre, r);
  }

  const adjuntosUsados = new Set<string>();
  const sinDescripcion: string[] = [];
  const enlaces = new Map<string, string[]>();
  const articulos: Articulo[] = [];

  for (const f of fichas) {
    const g = (k: string) => limpio(f.datos[k]);
    const { lineas, embebidos } = contenidoLibre(f.cuerpo);

    const adj = f.datos.archivo_adjunto;
    const listaAdj = Array.isArray(adj) ? adj : adj ? [adj] : [];
    const medios: Medio[] = [];
    const vistos = new Set<string>();
    for (const nombre of [...listaAdj, ...embebidos]) {
      const n = nombre.replace(/\\/g, "/");
      const rel = archivos.get(n.toLowerCase()) || archivos.get((n.split("/").pop() || "").toLowerCase());
      if (!rel || vistos.has(rel)) continue;
      vistos.add(rel);
      adjuntosUsados.add(rel);
      const ext = extension(rel);
      const medio: Medio = { src: `archivos/${rel}`, imagen: IMAGENES.has(ext), ext };
      if (!medio.imagen) {
        const info = descripciones[rel] || {};
        medio.nombre = info.titulo || nombreBase(rel).replace(/[_-]/g, " ");
        medio.descripcion = info.descripcion || `Documento ${ext.toUpperCase()} adjunto a esta página.`;
        if (!info.descripcion) sinDescripcion.push(rel);
      }
      medios.push(medio);
    }

    // coordenadas mencionadas en notas
    let notas = g("notas");
    let coords: [number, number] | null = null;
    const mc = notas.match(COORD_RE);
    if (mc) {
      coords = [parseFloat(mc[1]), parseFloat(mc[2])];
      if (/^\s*coordenadas/i.test(notas)) notas = "";
    }

    const relacionados: string[] = [];
    for (const m of String(f.datos.unidades_relacionadas ?? "").matchAll(/\[\[([^\]|]+)/g)) {
      const r = resolver(m[1].trim());
      if (r && r !== f && !relacionados.includes(r.id)) relacionados.push(r.id);
    }
    enlaces.set(f.id, relacionados);

    const secciones: string[] = [];
    const seccion = (titulo: string, ...parrafos: string[]) => {
      const cuerpo = parrafos.filter(Boolean).map(p => `<p>${enLinea(p, resolver)}</p>`).join("");
      if (cuerpo) secciones.push(`<h2>${titulo}</h2>${cuerpo}`);
    };
    const ingreso = g("forma_ingreso");
    seccion("Historia", g("historia_institucional"));
    seccion("Procedencia", g("historia_archivistica"),
      ingreso ? `Forma de ingreso: ${ingreso.slice(0, 1).toLowerCase()}${ingreso.slice(1)}.` : "");
    seccion("Organización", g("organizacion"));
    seccion("Características físicas", g("caracteristicas_fisicas"));
    seccion("Notas", notas);
    seccion("Bibliografía", g("nota_publicaciones"));
    const extra = markdownAHtml(lineas, resolver);

    const alcance = g("alcance_contenido");
    let lead = `<b>${escapar(f.titulo)}</b>`;
    if (g("fechas")) lead += ` (${escapar(g("fechas"))})`;
    lead += alcance ? `. ${enLinea(alcance, resolver)}` : ".";

    const texto = [
      alcance, g("historia_institucional"), g("historia_archivistica"), g("organizacion"),
      g("caracteristicas_fisicas"), notas, g("productor"), g("tipologia"), g("fechas"),
      g("volumen_soporte"), g("lengua"), g("nota_publicaciones"), extra.replace(/<[^>]+>/g, " "),
      ...medios.filter(m => !m.imagen).map(m => `${m.nombre} ${m.descripcion}`),
    ].join(" ").replace(/\s+/g, " ").trim();

    const esJuego = f.carpeta.toLowerCase() === CARPETA_JUEGOS;
    const infobox = (esJuego
      ? [["Público", g("publico")], ["Duración", g("duracion")], ["Jugadores", g("jugadores")], ["Datos que usa", g("datos_que_usa")]]
      : [["Tipo", g("tipologia")], ["Fecha", g("fechas")], ["Productor / autor", g("productor")],
         ["Soporte", g("volumen_soporte")], ["Lengua", g("lengua")]]
    ) as [string, string][];

    // Las fichas de juegos no son ISAD(G): la introducción sale de `resumen`
    const resumenJuego = esJuego ? g("resumen") : "";
    // Sin punto después de un título que ya cierra con ? o ! ("¿Antes o después?")
    const cierre = /[.?!]$/.test(f.titulo) ? "" : ".";
    const leadFinal = esJuego
      ? `<b>${escapar(f.titulo)}</b>${cierre}${resumenJuego ? ` ${enLinea(resumenJuego, resolver)}` : ""}`
      : lead;

    articulos.push({
      id: f.id,
      titulo: f.titulo,
      categoria: nombreCategoria(f.carpeta),
      lead: leadFinal,
      html: secciones.join("") + extra,
      infobox: infobox.filter(([, v]) => v),
      coords,
      medios,
      relacionados,
      enlazado_desde: [],
      // El resumen de un juego se muestra completo en la sección Juegos
      resumen: resumenJuego || (alcance || primerParrafo(extra) || g("tipologia")).slice(0, 220),
      texto: esJuego ? `${resumenJuego} ${texto}`.trim() : texto,
      fechas: esJuego ? "" : g("fechas"),
      anio: esJuego ? null : anioDeFechas(g("fechas")),
      ...(esJuego && g("juego") ? { juego: g("juego") } : {}),
      origen: { carpeta: f.carpeta, archivo: f.archivo },
    });
  }

  // "páginas que enlazan aquí"
  for (const a of articulos) {
    a.enlazado_desde = [...enlaces].filter(([o, rel]) => rel.includes(a.id) && !a.relacionados.includes(o)).map(([o]) => o);
  }
  articulos.sort((x, y) => sinAcentos(x.titulo).localeCompare(sinAcentos(y.titulo)));

  return {
    articulos,
    adjuntosUsados: [...adjuntosUsados].sort(),
    sinDescripcion: [...new Set(sinDescripcion)].sort(),
  };
}

export function construirWiki(entrada: EntradaWiki): ResultadoWiki {
  const nombreSitio = entrada.nombreSitio || NOMBRE_SITIO_WIKI;
  const { articulos, adjuntosUsados, sinDescripcion } = construirArticulos(entrada);

  // `origen` (carpeta y archivo = código de referencia) no se publica
  const publicos = articulos.map(({ origen: _origen, ...resto }) => resto);

  const fecha = entrada.fecha || new Date();
  const actualizado = fecha.toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });
  const datosJson = JSON.stringify({ sitio: nombreSitio, actualizado, articulos: publicos }).replace(/<\//g, "<\\/");
  const plantilla = entrada.plantilla?.includes("/*__DATOS__*/null") ? entrada.plantilla : plantillaIncorporada;
  // Motor de juegos incrustado (si la plantilla tiene la marca). `</` se escapa para no cerrar el <script>.
  const motor = motorJuegos.replace(/<\//g, "<\\/");

  return {
    html: plantilla.split("/*__DATOS__*/null").join(datosJson).split("/*__JUEGOS__*/").join(motor),
    adjuntosUsados,
    totalArticulos: articulos.length,
    sinDescripcion,
  };
}
