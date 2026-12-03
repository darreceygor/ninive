# 01 — Correcciones

## 1. Las fichas `.md` aparecían como `undefined` al cargar una biblioteca

**Síntoma:** al abrir una biblioteca existente y hacer click en una ficha, el editor y la vista previa mostraban `undefined`.

**Causa:** `abrirArchivo()` en `src/main.ts` mostraba `arch.contenido`, pero el comando Rust `leer_biblioteca_completa` solo devuelve `nombre` y `ruta_relativa` de cada archivo (no el contenido). Con la demo funcionaba porque esas fichas ya tenían el contenido en memoria.

**Solución (paso a paso):**
1. `abrirArchivo()` pasó a ser `async`.
2. Si la ficha no tiene contenido en memoria, lo lee del disco con el comando Rust `leer_ficha` (ya existía pero no se usaba).
3. Lo guarda en memoria para no volver a leerlo.
4. Si falla la lectura, muestra un aviso.

## 2. Los atajos de teclado de los menús no funcionaban

**Causa:** los atajos (`Ctrl+N`, `F5`, etc.) estaban escritos como texto en los menús, pero no había ningún código que escuchara el teclado.

**Solución:**
1. Se agregó un único `keydown` en `main.ts` que arma la combinación (`Ctrl+Shift+KeyN`, `F5`…) con `e.code` (tecla física, no el carácter).
2. Cada atajo se activa solo cuando su menú estaría habilitado (por ejemplo, los de EDITAR solo con una ficha abierta en el editor).
3. `F5` siempre se intercepta para que no recargue la ventana (antes se perdía la biblioteca abierta).

La lista completa está en [05-atajos-de-teclado.md](05-atajos-de-teclado.md).

## 3. AltGr disparaba atajos (teclado en español)

**Síntoma:** en Windows AltGr se informa como `Ctrl+Alt`. Escribir `€` (AltGr+E) disparaba "Exportar biblioteca" (`Ctrl+Alt+E`).

**Solución:** si se presiona `Ctrl+Alt` mientras el foco está en un campo de texto, se trata como escritura y no como atajo. Consecuencia: `Ctrl+Alt+N/O/E` funcionan solo fuera de los campos de texto.

## 4. "Exportar biblioteca" no hacía nada

**Causa:** el menú llamaba a `window.ui.accionExportarBiblioteca`, que no existía en `main.ts`.

**Solución:** se implementó `accionExportarBiblioteca()`: abre el diálogo para elegir dónde guardar el `.zip` y llama al comando Rust `exportar_biblioteca_zip` (ya existía).

## 5. El formulario decía "Ficha guardada" aunque fallara la escritura

**Causa:** el error del comando `guardar_ficha_en_categoria` solo se escribía en la consola.

**Solución:** ahora muestra el error y corta el proceso. Es importante porque, al editar una ficha cambiándole el código o la categoría, la ficha original se borra **después** de escribir la nueva.

## 6. Error de HTML al compilar con Vite

**Síntoma:** `missing-whitespace-between-attributes` en `index.html`.

**Causa:** al agregar la galería de adjuntos se perdió el espacio entre `id="modal-adjuntos"` y `class`.

**Solución:** se restituyó el espacio y se verificó que no hubiera otros atributos pegados.
