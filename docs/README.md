# NÍNIVE — Registro de cambios y guía técnica

Esta carpeta documenta, paso a paso, los cambios hechos a NÍNIVE (aplicación de escritorio Tauri para catalogar patrimonio industrial con fichas ISAD(G) en Markdown).

| Documento | Contenido |
|---|---|
| [01-correcciones.md](01-correcciones.md) | Errores corregidos: fichas que se veían como `undefined`, atajos que no andaban, AltGr, exportar, guardado silencioso, error de HTML |
| [02-funcionalidades.md](02-funcionalidades.md) | Funciones nuevas: editar ficha en formulario, galería de adjuntos, menú EDITAR (Formato / Párrafo), "Ver todos" paginado, explorador en acordeón, wiki pública, selector de categoría, juegos, última biblioteca, insertar adjunto, imágenes en la vista previa |
| [03-datos-de-ejemplo.md](03-datos-de-ejemplo.md) | Categorías y 27 fichas de ejemplo creadas en `Calera_1888_Patrimonio`, y cómo se generaron |
| [04-compilar-exe.md](04-compilar-exe.md) | Cómo generar el `.exe` y los instaladores, y por qué la app compilada se veía en blanco |
| [05-atajos-de-teclado.md](05-atajos-de-teclado.md) | Referencia completa de atajos |
| [06-sesion-2026-11-23.md](06-sesion-2026-11-23.md) | Sesión del 23/11/2026: wiki pública, selector de categoría, juegos, Asur, última biblioteca, insertar adjunto e imágenes en la vista previa (con problemas, pruebas y archivos tocados) |
| [07-pendientes.md](07-pendientes.md) | Pruebas pendientes en la app, limpieza de datos, decisiones abiertas y mejoras técnicas |
| [bitacora.md](bitacora.md) | Bitácora de trabajo: una fila por tarea, con fecha |

## Estructura del proyecto (lo que importa)

```
ninive/
├── index.html              Interfaz: menús, explorador, formulario, editor, ventanas (galería, fichas, visor)
├── src/
│   ├── main.ts             Toda la lógica de la app que se ejecuta (es el único punto de entrada)
│   ├── ui-base.ts          Menús desplegables, ventanas emergentes, validar formulario, plantilla
│   ├── tutorial.ts         Tutorial guiado con XP, niveles e insignias
│   ├── wiki.ts             Generador de la wiki pública (sin acceso a disco)
│   ├── wiki-plantilla.html Plantilla de la wiki (estilos, menú, secciones, router)
│   ├── juegos/motor.js     Motor de juegos compartido por la app y la wiki
│   ├── app.css             Tailwind + estilos propios (barras de desplazamiento)
│   ├── vite-env.d.ts       Tipos de Vite (permite importar .css desde TypeScript)
│   └── features/, ui/, lib/  Versión modular anterior: NO la usa la app (ver nota abajo)
├── src-tauri/
│   ├── src/lib.rs          Comandos Rust: leer/guardar/renombrar/eliminar fichas, adjuntos, ZIP, wiki, juegos
│   └── tauri.conf.json     Configuración de la ventana, seguridad (CSP) e instaladores
├── avatar/preguntas.json   Respuestas del asistente Asur
├── tailwind.config.js      Tema de colores "desktop" y tipografías
├── postcss.config.js       Procesa Tailwind al compilar
└── docs/                   Esta documentación
```

> **Nota sobre `src/features`, `src/ui` y `src/lib`:** son una versión modular anterior de la app. `index.html` carga solo `src/main.ts`, que no importa nada de esas carpetas. Se excluyeron del chequeo de TypeScript en `tsconfig.json` (dependen de paquetes no instalados) pero no se borraron.

## Formato de una ficha

Cada ficha es un archivo `.md` dentro de la carpeta de su categoría, con:

1. **Encabezado YAML** (entre `---`): un campo por cada elemento ISAD(G) (`cod_referencia`, `titulo`, `fechas`, …, `archivo_adjunto` como lista).
2. **Cuerpo Markdown**: título, línea de código/productor y las 7 áreas ISAD(G) como listas `- **Etiqueta:** valor`.

El YAML es la fuente de verdad: el formulario de edición y la vista "Ver todos" leen de ahí. Los adjuntos se guardan en `adjuntos/{categoría}/` y se enlazan con `![[ruta]]`.
