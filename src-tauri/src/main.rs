#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use serde::{Serialize, Deserialize};

#[derive(Serialize, Deserialize)]
struct ElementoArchivo {
    nombre: String,
    ruta_relativa: String,
    contenido: String,
}

#[derive(Serialize, Deserialize)]
struct CategoriaNodo {
    nombre: String,
    archivos: Vec<ElementoArchivo>,
}

// 1. Inicializar una biblioteca creando la carpeta raíz y subdirectorios base
#[tauri::command]
fn crear_biblioteca(ruta_raiz: String) -> Result<String, String> {
    let raiz = Path::new(&ruta_raiz);
    if !raiz.exists() {
        fs::create_dir_all(raiz).map_err(|e| format!("No se pudo crear la raíz: {}", e))?;
    }
    
    // Subcarpeta reservada para adjuntos (fotos, planos, audios)
    let dir_adjuntos = raiz.join("adjuntos");
    if !dir_adjuntos.exists() {
        fs::create_dir_all(&dir_adjuntos).map_err(|e| format!("No se pudo crear adjuntos: {}", e))?;
    }

    Ok(format!("Biblioteca inicializada correctamente en: {}", raiz.display()))
}

// 2. Crear una nueva categoría (subcarpeta física dentro de la biblioteca)
#[tauri::command]
fn crear_categoria(ruta_raiz: String, nombre_categoria: String) -> Result<String, String> {
    let carpeta_cat = Path::new(&ruta_raiz).join(&nombre_categoria);
    if !carpeta_cat.exists() {
        fs::create_dir_all(&carpeta_cat).map_err(|e| format!("Error al crear categoría: {}", e))?;
        Ok(format!("Categoría física creada: {}", nombre_categoria))
    } else {
        Err("La categoría ya existe en esta biblioteca.".into())
    }
}

// 3. Leer la biblioteca completa indexando categorías (directorios) y archivos .md
#[tauri::command]
fn leer_biblioteca_completa(ruta_raiz: String) -> Result<Vec<CategoriaNodo>, String> {
    let raiz = Path::new(&ruta_raiz);
    if !raiz.exists() {
        return Err("La ruta de la biblioteca no existe en el disco.".into());
    }

    let mut categorias = Vec::new();
    let entries = fs::read_dir(raiz).map_err(|e| e.to_string())?;

    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            let nombre_cat = path.file_name().unwrap_or_default().to_string_lossy().to_string();
            
            // Omitir carpetas reservadas u ocultas
            if nombre_cat == "adjuntos" || nombre_cat.starts_with('.') {
                continue;
            }

            let mut archivos = Vec::new();
            if let Ok(archivos_cat) = fs::read_dir(&path) {
                for item in archivos_cat.flatten() {
                    let arch_path = item.path();
                    if arch_path.is_file() && arch_path.extension().and_then(|s| s.to_str()) == Some("md") {
                        let nombre = arch_path.file_name().unwrap_or_default().to_string_lossy().to_string();
                        let contenido = fs::read_to_string(&arch_path).unwrap_or_default();
                        archivos.push(ElementoArchivo {
                            nombre: nombre.clone(),
                            ruta_relativa: format!("{}/{}", nombre_cat, nombre),
                            contenido,
                        });
                    }
                }
            }

            categorias.push(CategoriaNodo {
                nombre: nombre_cat,
                archivos,
            });
        }
    }

    Ok(categorias)
}

// 4. Guardar archivo .md dentro de la carpeta de la categoría
#[tauri::command]
fn guardar_ficha_en_categoria(
    ruta_raiz: String,
    categoria: String,
    nombre_archivo: String,
    contenido: String,
) -> Result<String, String> {
    let carpeta_destino = Path::new(&ruta_raiz).join(&categoria);
    if !carpeta_destino.exists() {
        fs::create_dir_all(&carpeta_destino).map_err(|e| e.to_string())?;
    }

    let ruta_archivo = carpeta_destino.join(&nombre_archivo);
    fs::write(&ruta_archivo, contenido).map_err(|e| e.to_string())?;

    Ok(format!("Guardado con éxito en {}/{}", categoria, nombre_archivo))
}

// 5. Exportar/comprimir biblioteca a un archivo .zip (requiere crate `zip` en Cargo.toml si se usa nativo)
#[tauri::command]
fn exportar_biblioteca_zip(ruta_raiz: String, ruta_destino_zip: String) -> Result<String, String> {
    // Si no tenés el crate zip instalado aún, podés dejar este stub que valida rutas
    let raiz = Path::new(&ruta_raiz);
    if !raiz.exists() {
        return Err("La biblioteca a exportar no existe.".into());
    }
    Ok(format!("Bóveda preparada para exportación en: {}", ruta_destino_zip))
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init()) // <--- AGREGAR ESTA LÍNEA
        .invoke_handler(tauri::generate_handler![
            crear_biblioteca,
            crear_categoria,
            leer_biblioteca_completa,
            guardar_ficha_en_categoria,
            exportar_biblioteca_zip
        ])
        .run(tauri::generate_context!())
        .expect("Error al ejecutar la aplicación Tauri");
}