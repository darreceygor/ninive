# 07 — Pendientes, ideas y pruebas a realizar

Lista viva: tachar o borrar cada punto al resolverlo, y anotar el cambio en [bitacora.md](bitacora.md).

## Probar dentro de la app (todavía no se probó en Tauri)

Para probar, cerrar NÍNIVE y volver a abrirla: hay comandos Rust nuevos, así que con recargar la ventana no alcanza.

- [ ] **Última biblioteca:** abrir `Calera_1888_Patrimonio`, cerrar NÍNIVE y volver a abrirla. Debe cargarse sola, con el aviso "Se abrió la última biblioteca".
- [ ] **Última biblioteca que ya no existe:** renombrar la carpeta de la biblioteca, abrir NÍNIVE y comprobar el aviso. Después, volver a ponerle el nombre original.
- [ ] **WIKI → Actualizar wiki pública:** termina sin errores y ofrece abrir el sitio.
- [ ] **El sitio:** se ve el menú Portada · Recursos · Juegos · Categorías, la foto de portada y los dos juegos.
- [ ] **JUEGOS:** aparecen "¿Antes o después?" y "Trivia de la calera". Se juegan en la ventana, "Leer" abre la ficha y `Esc` cierra.
- [ ] **EDITAR → Insertar adjunto/imagen…**, con una ficha abierta en el editor:
  - [ ] elegir una imagen que ya esté en `adjuntos/`;
  - [ ] elegir una imagen de otra carpeta (por ejemplo, Descargas): se copia a `adjuntos/{categoría}/`;
  - [ ] elegir varias a la vez;
  - [ ] `Ctrl+Z` deshace la inserción.
- [ ] **Vista previa:** las imágenes se ven; un `![[adjuntos/no-existe.jpg]]` muestra el aviso rojo; clic en una imagen abre el visor.
- [ ] **Nuevo formulario:** pide la categoría, el código sale con la sigla correcta y la categoría queda fija.
- [ ] **AYUDA → Asur:** preguntar "cómo funciona la trivia" y "cómo inserto una imagen".
- [ ] **Instalador:** compilar el `.exe` con `npm run tauri build` (ver [04-compilar-exe.md](04-compilar-exe.md)) y repetir lo anterior en la versión instalada.

## Limpieza de datos

- [ ] **Borrar las carpetas de prueba** `cat_1`, `cat_2` y `categoria_3` de `Calera_1888_Patrimonio`. Aparecen en la wiki como categorías y se cuelan en los juegos (por ejemplo, la ficha "pase" de 2026, o "Cat 2", "balanza" y "tesla" como opciones de la trivia).
- [ ] Revisar las fichas con campos genéricos ("No identificado") o sin fecha: no entran en algunos tipos de preguntas.
- [ ] Completar `_wiki/descripciones_adjuntos.json` para los PDF nuevos. Actualizar la wiki muestra cuáles faltan.

## Decisiones abiertas (requieren al equipo)

- [ ] **Contenido de Recursos:** qué va en la sección (guías docentes, línea de tiempo, glosario, mapas, descargas en PDF…) y en qué formato. Una opción coherente con Juegos: una carpeta `recursos/` en la biblioteca, con un `.md` por recurso.
- [ ] **Publicación en internet:** dónde alojar la carpeta `_wiki/sitio/` (GitHub Pages, Netlify, servidor de la institución). Hay que subir la carpeta completa, incluida `img/`.
- [ ] **No publicar una ficha:** agregar una casilla "No publicar en wiki" en el formulario, para fichas en borrador o con datos sensibles.
- [ ] **Más juegos:** por ejemplo, una línea de tiempo para ordenar 5 piezas, un memotest con imágenes de `adjuntos/` o "¿Quién lo hizo?" con productores.
- [ ] **TIFF:** decidir si se generan copias JPG de las imágenes TIFF para que se vean en la vista previa y en la wiki.

## Mejoras técnicas sugeridas

- [ ] `src/main.ts` supera las 2900 líneas: separar en módulos (wiki, juegos, editor, Asur) cuando haya tiempo.
- [ ] Borrar o archivar `src/features`, `src/ui` y `src/lib` (versión modular vieja, sin uso).
- [ ] Pruebas automáticas: los scripts de prueba de la wiki, los juegos y Asur se armaron durante la sesión en una carpeta temporal. Conviene recrearlos dentro del proyecto (por ejemplo `scripts/` o `tests/`) para que no se pierdan.
- [ ] Control de versiones: el proyecto no está en git. Inicializar un repositorio facilitaría seguir los cambios y volver atrás.
