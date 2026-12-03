use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::{Component, Path, PathBuf};

use serde::{Deserialize, Serialize};
use walkdir::WalkDir;
use zip::write::SimpleFileOptions;
use zip::CompressionMethod;
use zip::ZipWriter;

#[derive(Serialize, Deserialize, Clone)]
pub struct ElementoArchivo {
    pub nombre: String,
    pub ruta_relativa: String,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct CategoriaNodo {
    pub nombre: String,
    pub archivos: Vec<ElementoArchivo>,
}

fn error_io(ctx: &str, e: impl ToString) -> String {
    format!("{ctx}: {}", e.to_string())
}

fn sanitizar_segmento(nombre: &str, etiqueta: &str) -> Result<String, String> {
    let t = nombre.trim();
    if t.is_empty() {
        return Err(format!("{etiqueta} vacío"));
    }
    if t.contains('\0') {
        return Err(format!("{etiqueta} inválido"));
    }
    let path = Path::new(t);
    if path.is_absolute() {
        return Err(format!("{etiqueta} no puede ser una ruta absoluta"));
    }
    for c in path.components() {
        match c {
            Component::Normal(s) => {
                let s = s.to_string_lossy();
                if s == ".." || s == "." {
                    return Err(format!("{etiqueta} no puede contener '..'"));
                }
            }
            _ => return Err(format!("{etiqueta} contiene segmentos no permitidos")),
        }
    }
    Ok(t.replace('\\', "/"))
}

fn canonical_raiz(ruta_raiz: &str) -> Result<PathBuf, String> {
    let raiz = Path::new(ruta_raiz);
    if !raiz.exists() {
        return Err("La ruta de la biblioteca no existe en el disco.".into());
    }
    fs::canonicalize(raiz).map_err(|e| error_io("No se pudo resolver la raíz", e))
}

fn asegurar_dentro(raiz_can: &Path, candidato: &Path) -> Result<PathBuf, String> {
    let parent = candidato.parent().unwrap_or(candidato);
    if !parent.exists() {
        fs::create_dir_all(parent).map_err(|e| error_io("No se pudo crear el directorio", e))?;
    }
    let dest_can = if candidato.exists() {
        fs::canonicalize(candidato).map_err(|e| error_io("No se pudo resolver el destino", e))?
    } else {
        let parent_can =
            fs::canonicalize(parent).map_err(|e| error_io("No se pudo resolver el directorio", e))?;
        parent_can.join(candidato.file_name().unwrap_or_default())
    };
    if !dest_can.starts_with(raiz_can) {
        return Err("La ruta destino queda fuera de la biblioteca.".into());
    }
    Ok(dest_can)
}

#[tauri::command]
fn crear_biblioteca(ruta_raiz: String) -> Result<String, String> {
    let raiz = Path::new(&ruta_raiz);
    if !raiz.exists() {
        fs::create_dir_all(raiz).map_err(|e| error_io("No se pudo crear la raíz", e))?;
    }
    let dir_adjuntos = raiz.join("adjuntos");
    if !dir_adjuntos.exists() {
        fs::create_dir_all(&dir_adjuntos).map_err(|e| error_io("No se pudo crear adjuntos", e))?;
    }
    Ok(format!(
        "Biblioteca inicializada correctamente en: {}",
        raiz.display()
    ))
}

#[tauri::command]
fn crear_categoria(ruta_raiz: String, nombre_categoria: String) -> Result<String, String> {
    let nombre = sanitizar_segmento(&nombre_categoria, "Categoría")?;
    let raiz_can = canonical_raiz(&ruta_raiz)?;
    let carpeta = raiz_can.join(&nombre);
    let dest = asegurar_dentro(&raiz_can, &carpeta)?;
    if dest.exists() {
        return Err("La categoría ya existe en esta biblioteca.".into());
    }
    fs::create_dir_all(&dest).map_err(|e| error_io("Error al crear categoría", e))?;
    Ok(format!("Categoría física creada: {nombre}"))
}

#[tauri::command]
fn leer_biblioteca_completa(ruta_raiz: String) -> Result<Vec<CategoriaNodo>, String> {
    let raiz_can = canonical_raiz(&ruta_raiz)?;
    let mut categorias = Vec::new();
    let entries = fs::read_dir(&raiz_can).map_err(|e| error_io("No se pudo leer la biblioteca", e))?;

    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_dir() {
            continue;
        }
        let nombre_cat = path
            .file_name()
            .unwrap_or_default()
            .to_string_lossy()
            .to_string();
        // `adjuntos/`, `juegos/` (menú JUEGOS) y las carpetas internas (`.algo`, `_wiki`) no son categorías
        if nombre_cat == "adjuntos"
            || nombre_cat.eq_ignore_ascii_case(CARPETA_JUEGOS)
            || nombre_cat.starts_with('.')
            || nombre_cat.starts_with('_')
        {
            continue;
        }

        let mut archivos = Vec::new();
        if let Ok(archivos_cat) = fs::read_dir(&path) {
            for item in archivos_cat.flatten() {
                let arch_path = item.path();
                if arch_path.is_file() && arch_path.extension().and_then(|s| s.to_str()) == Some("md")
                {
                    let nombre = arch_path
                        .file_name()
                        .unwrap_or_default()
                        .to_string_lossy()
                        .to_string();
                    archivos.push(ElementoArchivo {
                        nombre: nombre.clone(),
                        ruta_relativa: format!("{nombre_cat}/{nombre}"),
                    });
                }
            }
        }
        archivos.sort_by(|a, b| a.nombre.cmp(&b.nombre));
        categorias.push(CategoriaNodo {
            nombre: nombre_cat,
            archivos,
        });
    }
    categorias.sort_by(|a, b| a.nombre.cmp(&b.nombre));
    Ok(categorias)
}

#[tauri::command]
fn leer_ficha(
    ruta_raiz: String,
    categoria: String,
    nombre_archivo: String,
) -> Result<String, String> {
    let cat = sanitizar_segmento(&categoria, "Categoría")?;
    let nom = sanitizar_segmento(&nombre_archivo, "Archivo")?;
    let raiz_can = canonical_raiz(&ruta_raiz)?;
    let dest = asegurar_dentro(&raiz_can, &raiz_can.join(&cat).join(&nom))?;
    if !dest.exists() {
        return Err("La ficha no existe.".into());
    }
    fs::read_to_string(&dest).map_err(|e| error_io("No se pudo leer la ficha", e))
}

#[tauri::command]
fn guardar_ficha_en_categoria(
    ruta_raiz: String,
    categoria: String,
    nombre_archivo: String,
    contenido: String,
) -> Result<String, String> {
    let cat = sanitizar_segmento(&categoria, "Categoría")?;
    let nom = sanitizar_segmento(&nombre_archivo, "Archivo")?;
    if !nom.to_lowercase().ends_with(".md") {
        return Err("El archivo debe ser .md".into());
    }
    let raiz_can = canonical_raiz(&ruta_raiz)?;
    let dest = asegurar_dentro(&raiz_can, &raiz_can.join(&cat).join(&nom))?;
    fs::write(&dest, contenido).map_err(|e| error_io("No se pudo guardar la ficha", e))?;
    Ok(format!("Guardado con éxito en {cat}/{nom}"))
}

/// Copia un archivo externo a `adjuntos/` (o `adjuntos/{categoria}/` si se indica)
/// y devuelve su ruta relativa a la raíz. Si ya existe un archivo con ese nombre,
/// agrega un sufijo `_1`, `_2`, ... para no sobrescribirlo.
#[tauri::command]
fn copiar_adjunto(
    ruta_raiz: String,
    ruta_origen: String,
    categoria: Option<String>,
) -> Result<String, String> {
    let raiz_can = canonical_raiz(&ruta_raiz)?;
    let origen = Path::new(&ruta_origen);
    if !origen.is_file() {
        return Err("El archivo de origen no existe.".into());
    }
    let nombre = origen
        .file_name()
        .and_then(|s| s.to_str())
        .ok_or_else(|| "Nombre de adjunto inválido".to_string())?;
    let nombre = sanitizar_segmento(nombre, "Adjunto")?;

    let carpeta_rel = match categoria.as_deref().map(str::trim) {
        Some(c) if !c.is_empty() => format!("adjuntos/{}", sanitizar_segmento(c, "Categoría")?),
        _ => "adjuntos".to_string(),
    };
    let carpeta = raiz_can.join(&carpeta_rel);

    let base = Path::new(&nombre);
    let stem = base.file_stem().and_then(|s| s.to_str()).unwrap_or(&nombre);
    let ext = base.extension().and_then(|s| s.to_str());
    let mut final_nombre = nombre.clone();
    let mut n = 1;
    while carpeta.join(&final_nombre).exists() {
        final_nombre = match ext {
            Some(e) => format!("{stem}_{n}.{e}"),
            None => format!("{stem}_{n}"),
        };
        n += 1;
    }

    let dest = asegurar_dentro(&raiz_can, &carpeta.join(&final_nombre))?;
    fs::copy(origen, &dest).map_err(|e| error_io("No se pudo copiar el adjunto", e))?;
    Ok(format!("{carpeta_rel}/{final_nombre}"))
}

/// Lista todos los archivos dentro de `adjuntos/` (recursivo) como rutas relativas
/// a la raíz con `/` como separador, p. ej. `adjuntos/01_Documentos/plano.jpg`.
#[tauri::command]
fn listar_adjuntos(ruta_raiz: String) -> Result<Vec<String>, String> {
    let raiz_can = canonical_raiz(&ruta_raiz)?;
    let dir_adjuntos = raiz_can.join("adjuntos");
    if !dir_adjuntos.is_dir() {
        return Ok(Vec::new());
    }
    let mut rutas: Vec<String> = WalkDir::new(&dir_adjuntos)
        .into_iter()
        .filter_map(|e| e.ok())
        .filter(|e| e.file_type().is_file())
        .filter(|e| !e.file_name().to_string_lossy().starts_with('.'))
        .filter_map(|e| {
            e.path()
                .strip_prefix(&raiz_can)
                .ok()
                .map(|rel| rel.to_string_lossy().replace('\\', "/"))
        })
        .collect();
    rutas.sort();
    Ok(rutas)
}

#[tauri::command]
fn eliminar_ficha(
    ruta_raiz: String,
    categoria: String,
    nombre_archivo: String,
) -> Result<String, String> {
    let cat = sanitizar_segmento(&categoria, "Categoría")?;
    let nom = sanitizar_segmento(&nombre_archivo, "Archivo")?;
    let raiz_can = canonical_raiz(&ruta_raiz)?;
    let dest = asegurar_dentro(&raiz_can, &raiz_can.join(&cat).join(&nom))?;
    if !dest.exists() {
        return Err("La ficha no existe.".into());
    }
    fs::remove_file(&dest).map_err(|e| error_io("No se pudo eliminar la ficha", e))?;
    Ok(format!("Eliminada {cat}/{nom}"))
}

#[tauri::command]
fn eliminar_categoria(ruta_raiz: String, nombre_categoria: String) -> Result<String, String> {
    let cat = sanitizar_segmento(&nombre_categoria, "Categoría")?;
    if cat == "adjuntos" {
        return Err("No se puede eliminar la carpeta de adjuntos.".into());
    }
    let raiz_can = canonical_raiz(&ruta_raiz)?;
    let dest = asegurar_dentro(&raiz_can, &raiz_can.join(&cat))?;
    if !dest.exists() {
        return Err("La categoría no existe.".into());
    }
    fs::remove_dir_all(&dest).map_err(|e| error_io("No se pudo eliminar la categoría", e))?;
    Ok(format!("Categoría eliminada: {cat}"))
}

#[tauri::command]
fn renombrar_ficha(
    ruta_raiz: String,
    categoria: String,
    nombre_actual: String,
    nombre_nuevo: String,
) -> Result<String, String> {
    let cat = sanitizar_segmento(&categoria, "Categoría")?;
    let actual = sanitizar_segmento(&nombre_actual, "Archivo")?;
    let nuevo = sanitizar_segmento(&nombre_nuevo, "Archivo nuevo")?;
    if !nuevo.to_lowercase().ends_with(".md") {
        return Err("El archivo debe ser .md".into());
    }
    let raiz_can = canonical_raiz(&ruta_raiz)?;
    let from = asegurar_dentro(&raiz_can, &raiz_can.join(&cat).join(&actual))?;
    let to = asegurar_dentro(&raiz_can, &raiz_can.join(&cat).join(&nuevo))?;
    if !from.exists() {
        return Err("La ficha no existe.".into());
    }
    if to.exists() {
        return Err("Ya existe un archivo con ese nombre.".into());
    }
    fs::rename(&from, &to).map_err(|e| error_io("No se pudo renombrar", e))?;
    Ok(format!("Renombrado a {cat}/{nuevo}"))
}

#[tauri::command]
fn renombrar_categoria(
    ruta_raiz: String,
    nombre_actual: String,
    nombre_nuevo: String,
) -> Result<String, String> {
    let actual = sanitizar_segmento(&nombre_actual, "Categoría")?;
    let nuevo = sanitizar_segmento(&nombre_nuevo, "Categoría nueva")?;
    let raiz_can = canonical_raiz(&ruta_raiz)?;
    let from = asegurar_dentro(&raiz_can, &raiz_can.join(&actual))?;
    let to = asegurar_dentro(&raiz_can, &raiz_can.join(&nuevo))?;
    if !from.exists() {
        return Err("La categoría no existe.".into());
    }
    if to.exists() {
        return Err("Ya existe una categoría con ese nombre.".into());
    }
    fs::rename(&from, &to).map_err(|e| error_io("No se pudo renombrar la categoría", e))?;
    Ok(format!("Categoría renombrada a {nuevo}"))
}

#[tauri::command]
fn exportar_biblioteca_zip(ruta_raiz: String, ruta_destino_zip: String) -> Result<String, String> {
    let raiz_can = canonical_raiz(&ruta_raiz)?;
    let dest = PathBuf::from(&ruta_destino_zip);
    if dest
        .extension()
        .and_then(|s| s.to_str())
        .map(|e| e.eq_ignore_ascii_case("zip"))
        != Some(true)
    {
        return Err("El destino debe ser un archivo .zip".into());
    }
    if let Some(parent) = dest.parent() {
        if !parent.exists() {
            fs::create_dir_all(parent).map_err(|e| error_io("No se pudo crear el destino", e))?;
        }
    }

    let file = File::create(&dest).map_err(|e| error_io("No se pudo crear el ZIP", e))?;
    let mut zip = ZipWriter::new(file);
    let options = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);

    for entry in WalkDir::new(&raiz_can).into_iter().filter_map(|e| e.ok()) {
        let path = entry.path();
        let rel = path.strip_prefix(&raiz_can).unwrap_or(path);
        if rel.as_os_str().is_empty() {
            continue;
        }
        let name = rel.to_string_lossy().replace('\\', "/");
        if path.is_dir() {
            zip.add_directory(format!("{name}/"), options)
                .map_err(|e| error_io("ZIP directorio", e))?;
        } else if path.is_file() {
            zip.start_file(&name, options)
                .map_err(|e| error_io("ZIP archivo", e))?;
            let mut f = File::open(path).map_err(|e| error_io("Leyendo para ZIP", e))?;
            let mut buf = Vec::new();
            f.read_to_end(&mut buf)
                .map_err(|e| error_io("Leyendo para ZIP", e))?;
            zip.write_all(&buf)
                .map_err(|e| error_io("Escribiendo ZIP", e))?;
        }
    }
    zip.finish().map_err(|e| error_io("Cerrando ZIP", e))?;
    Ok(format!("Bóveda exportada en: {}", dest.display()))
}

// ============================================================================
// WIKI PÚBLICA
// El frontend arma el sitio (un único index.html con los datos incrustados) y
// acá se escribe en `{biblioteca}/_wiki/sitio/`, copiando los adjuntos que usa.
// ============================================================================

const CARPETA_SITIO_WIKI: &str = "_wiki/sitio";

/// Lee un archivo de texto de la biblioteca; devuelve `None` si no existe.
/// Se usa para la plantilla y las descripciones personalizadas de `_wiki/`.
#[tauri::command]
fn leer_texto_opcional(ruta_raiz: String, ruta_relativa: String) -> Result<Option<String>, String> {
    let rel = sanitizar_segmento(&ruta_relativa, "Ruta")?;
    let raiz_can = canonical_raiz(&ruta_raiz)?;
    let ruta = raiz_can.join(&rel);
    if !ruta.is_file() {
        return Ok(None);
    }
    let dest = asegurar_dentro(&raiz_can, &ruta)?;
    let texto = fs::read_to_string(&dest).map_err(|e| error_io("No se pudo leer el archivo", e))?;
    Ok(Some(texto.trim_start_matches('\u{feff}').to_string()))
}

/// Regenera `_wiki/sitio/`: borra la versión anterior, escribe `index.html`
/// y copia a `archivos/` los adjuntos indicados (solo los de `adjuntos/`).
#[tauri::command]
fn publicar_wiki(ruta_raiz: String, html: String, adjuntos: Vec<String>) -> Result<String, String> {
    let raiz_can = canonical_raiz(&ruta_raiz)?;
    // Validar todo antes de borrar la versión anterior
    let mut rels = Vec::new();
    for adj in &adjuntos {
        let rel = sanitizar_segmento(adj, "Adjunto")?;
        if !rel.starts_with("adjuntos/") {
            return Err(format!("Adjunto fuera de la carpeta adjuntos/: {rel}"));
        }
        rels.push(rel);
    }

    // Solo se regenera lo que produce la app (index.html y archivos/). Lo demás que
    // haya en sitio/ —por ejemplo img/ con la foto de portada— se conserva.
    let sitio = raiz_can.join(CARPETA_SITIO_WIKI);
    let archivos_previos = sitio.join("archivos");
    if archivos_previos.exists() {
        fs::remove_dir_all(&archivos_previos)
            .map_err(|e| error_io("No se pudo limpiar la wiki anterior", e))?;
    }
    fs::create_dir_all(sitio.join("archivos"))
        .map_err(|e| error_io("No se pudo crear la carpeta de la wiki", e))?;

    let mut copiados = 0;
    for rel in &rels {
        let origen = raiz_can.join(rel);
        if !origen.is_file() {
            continue;
        }
        let origen = asegurar_dentro(&raiz_can, &origen)?;
        let destino = asegurar_dentro(&raiz_can, &sitio.join("archivos").join(rel))?;
        fs::copy(&origen, &destino).map_err(|e| error_io(&format!("No se pudo copiar {rel}"), e))?;
        copiados += 1;
    }

    let indice = sitio.join("index.html");
    fs::write(&indice, html).map_err(|e| error_io("No se pudo escribir la wiki", e))?;
    Ok(format!("Wiki actualizada: {copiados} adjuntos copiados."))
}

// ============================================================================
// JUEGOS
// Cada juego tiene un .md en `{biblioteca}/juegos/` (qué es, cómo se juega...).
// La app arma el menú JUEGOS con ellos y la wiki los publica en la categoría Juegos.
// ============================================================================

const CARPETA_JUEGOS: &str = "juegos";

#[derive(Serialize)]
pub struct FichaJuego {
    pub nombre: String,
    pub contenido: String,
}

/// Lee los `.md` de `juegos/` (ordenados por nombre). Sin carpeta: lista vacía.
#[tauri::command]
fn listar_juegos(ruta_raiz: String) -> Result<Vec<FichaJuego>, String> {
    let raiz_can = canonical_raiz(&ruta_raiz)?;
    let carpeta = raiz_can.join(CARPETA_JUEGOS);
    if !carpeta.is_dir() {
        return Ok(Vec::new());
    }
    let mut juegos = Vec::new();
    let entradas = fs::read_dir(&carpeta).map_err(|e| error_io("No se pudo leer la carpeta de juegos", e))?;
    for item in entradas.flatten() {
        let ruta = item.path();
        if !ruta.is_file() || ruta.extension().and_then(|s| s.to_str()) != Some("md") {
            continue;
        }
        let ruta = asegurar_dentro(&raiz_can, &ruta)?;
        let contenido = fs::read_to_string(&ruta).map_err(|e| error_io("No se pudo leer un juego", e))?;
        juegos.push(FichaJuego {
            nombre: ruta.file_name().unwrap_or_default().to_string_lossy().to_string(),
            contenido: contenido.trim_start_matches('\u{feff}').to_string(),
        });
    }
    juegos.sort_by(|a, b| a.nombre.cmp(&b.nombre));
    Ok(juegos)
}

/// Abre la wiki generada en el navegador predeterminado.
#[tauri::command]
fn abrir_wiki(app: tauri::AppHandle, ruta_raiz: String) -> Result<(), String> {
    use tauri_plugin_opener::OpenerExt;
    let raiz_can = canonical_raiz(&ruta_raiz)?;
    let indice = raiz_can.join(CARPETA_SITIO_WIKI).join("index.html");
    if !indice.is_file() {
        return Err("Todavía no se generó la wiki. Usá «Actualizar wiki pública» primero.".into());
    }
    // canonicalize en Windows agrega el prefijo \\?\, que el navegador no entiende
    let ruta = indice.to_string_lossy().trim_start_matches(r"\\?\").to_string();
    app.opener()
        .open_path(ruta, None::<&str>)
        .map_err(|e| error_io("No se pudo abrir la wiki", e))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            crear_biblioteca,
            crear_categoria,
            leer_biblioteca_completa,
            leer_ficha,
            guardar_ficha_en_categoria,
            copiar_adjunto,
            listar_adjuntos,
            eliminar_ficha,
            eliminar_categoria,
            renombrar_ficha,
            renombrar_categoria,
            exportar_biblioteca_zip,
            leer_texto_opcional,
            publicar_wiki,
            abrir_wiki,
            listar_juegos
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
