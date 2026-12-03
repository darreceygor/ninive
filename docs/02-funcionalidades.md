# 02 — Funcionalidades nuevas

## 1. FORMULARIO → Editar ficha abierta en formulario (`Ctrl+Shift+F`)

Pasa de editar el Markdown a mano a editar la ficha con el formulario ISAD(G).

**Cómo funciona:**
1. Toma el texto que está en el editor (incluye cambios sin guardar).
2. Lee el encabezado YAML con `parsearFrontmatter()` (entiende comillas, `\n`, listas y `[]`).
3. Completa cada campo del formulario por su `name`. Si un desplegable tiene un valor que no está entre sus opciones, lo agrega para no perderlo.
4. Los adjuntos ya guardados (del YAML y de los `![[...]]` del cuerpo) se listan en verde; se pueden quitar o sumar nuevos.
5. **Cancelar** vuelve al editor de esa ficha.
6. **Guardar** regenera el `.md` completo. Si cambió el código o la categoría, escribe la ficha nueva y después borra la original (avisa si ya existe una con ese nombre).

**Fichas no creadas con el formulario** (sin `## 1. Área de Identificación`): pide confirmación, porque al guardar se pierde el texto libre que no esté en los campos.

## 2. INICIO → Abrir adjuntos (`Ctrl+Shift+A`)

Galería de los archivos adjuntos por categoría.

**Paso a paso de la implementación:**
1. Comando Rust nuevo `listar_adjuntos` en `src-tauri/src/lib.rs`: recorre `adjuntos/` y devuelve las rutas relativas.
2. En `main.ts`, `abrirGaleriaAdjuntos()` agrupa por la subcarpeta (`adjuntos/{categoría}/…`). Los archivos sueltos en `adjuntos/` van a "(Sin categoría)". Aparecen todas las categorías, aunque no tengan adjuntos.
3. Miniaturas: imágenes (la imagen), videos (primer cuadro), PDF y audio (ícono con extensión).
4. Click en una miniatura → abre el visor existente, recorriendo los archivos de esa categoría.
5. Se agregó soporte de **PDF** en el visor (`<iframe>`), lo que requirió `frame-src` en la CSP de `tauri.conf.json`.

## 3. Menú EDITAR → submenús Formato y Párrafo

Submenús desplegables al pasar el mouse (Tailwind `group/nombre`). Todos los cambios se pueden deshacer con `Ctrl+Z` (usan `execCommand("insertText")`).

### Formato (sobre la selección; si ya tiene el formato, lo quita)

| Opción | Se escribe | Atajo |
|---|---|---|
| Negrita | `**texto**` | Ctrl+B |
| Cursiva | `*texto*` | Ctrl+I |
| Subrayado | `<u>texto</u>` | Ctrl+U |
| Tachado | `~~texto~~` | Ctrl+Shift+X |
| Resaltado amarillo | `==texto==` (compatible con Obsidian) | Ctrl+Shift+H |
| Resaltado verde / rosa / elegir color | `<mark style="background: #…">texto</mark>` | — |
| Limpiar formato | quita todo lo anterior (sin selección: la línea actual) | Ctrl+Espacio |

### Párrafo (sobre las líneas que toca la selección)

| Opción | Se escribe | Atajo |
|---|---|---|
| Viñetas | `- ` | Ctrl+Shift+8 |
| Lista numerada | `1. `, `2. `… | Ctrl+Shift+7 |
| Lista de tareas | `- [ ] ` | Ctrl+Shift+9 |
| Título 1–6 / Texto normal | `#`…`######` / quita | Ctrl+1…6 / Ctrl+0 |
| Alineación | `<div align="center">` (o `right`, `justify`) alrededor del bloque; izquierda lo quita | — |
| Cita | `> ` | Ctrl+Shift+. |

### Vista previa ampliada

`renderizarMarkdown()` se reescribió para procesar por líneas: títulos 1–6, listas, tareas con casilla, citas, bloques de alineación, tachado y resaltado. Las fichas del formulario ahora muestran sus campos como lista con viñetas.

## 4. FORMULARIO → Ver todos (`Ctrl+Shift+T`)

Muestra las fichas de cada categoría **con el formato del formulario** (no como Markdown).

1. Categorías a la izquierda con su cantidad de fichas.
2. A la derecha, **una ficha por vez, como hojas de un libro**:
   - siempre arranca en la primera;
   - botones **Anterior / Siguiente** (deshabilitados en los extremos) y flechas ← →;
   - animación de página que gira sobre el lomo (se desactiva si Windows tiene las animaciones desactivadas).
3. Cada ficha replica el formulario: las 7 áreas con sus leyendas e íconos, etiquetas y bordes de campos obligatorios, texto de las opciones de los desplegables y miniaturas de adjuntos. Todo se toma del formulario real del HTML, así que si el formulario cambia, esta vista también.
4. Botones **Abrir en editor** y **Editar en formulario** en cada ficha.
5. El menú FORMULARIO se habilita apenas se abre una biblioteca. Como consecuencia, **Validar** y **Cargar plantilla** avisan si no hay un formulario abierto.

## 5. Explorador de categorías en acordeón

1. Al cargar una biblioteca, todas las categorías arrancan **colapsadas** (`categoriaExpandida = null` en `actualizarUIBiblioteca()`).
2. Click en el encabezado o en la flecha abre/cierra la categoría.
3. **Solo una abierta a la vez**: abrir otra cierra la anterior.
4. Botón **Colapsar todas** en el pie del explorador.
5. Al abrir una ficha, su categoría queda desplegada.
6. El estado se mantiene al refrescar (F5); antes cada refresco desplegaba todo.
