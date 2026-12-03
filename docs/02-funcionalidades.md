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

## 6. WIKI → Wiki pública (`Ctrl+Alt+W`)

Genera una página web estilo Wikipedia, para el público general, con el contenido de la biblioteca.

1. **Actualizar wiki pública** lee todas las fichas **desde el disco** (lo no guardado no se publica), arma el sitio y lo escribe en `{biblioteca}/_wiki/sitio/`. Al terminar ofrece abrirlo.
2. **Abrir wiki en el navegador** abre `_wiki/sitio/index.html` con el navegador predeterminado.
3. El sitio es un único `index.html` (datos incrustados) más `archivos/` con los adjuntos usados. Funciona abriéndolo con doble clic y se puede subir tal cual a cualquier hosting estático.
4. Cada ficha es un artículo: introducción (alcance y contenido), ficha lateral (tipo, fecha, productor, soporte, lengua), secciones Historia / Procedencia / Organización / Características físicas / Notas / Bibliografía, texto libre del cuerpo, imágenes, anexo de documentos, "Véase también" (unidades relacionadas) y "Páginas que enlazan aquí". Coordenadas en Notas → enlace a OpenStreetMap.
5. **No se publican**: código de referencia, localización de originales/copias, condiciones de acceso, valoración, nota del archivero ni datos de control.
6. Personalización opcional dentro de la biblioteca:
   - `_wiki/plantilla.html`: si existe (y contiene `/*__DATOS__*/null`), reemplaza la plantilla incorporada (`src/wiki-plantilla.html`).
   - `_wiki/descripciones_adjuntos.json`: título y descripción de los PDF/documentos, por ruta relativa (`"adjuntos/cat/archivo.pdf": {"titulo": "...", "descripcion": "..."}`).
7. Las carpetas que empiezan con `_` o `.` no se muestran como categorías en el explorador.

Código: `src/wiki.ts` (generador, sin acceso a disco), `accionActualizarWiki()` en `src/main.ts`, comandos Rust `leer_texto_opcional`, `publicar_wiki` y `abrir_wiki` en `src-tauri/src/lib.rs`.

## 7. FORMULARIO → Cargar plantilla predeterminada (`Ctrl+Shift+P`)

Antes de cargar los datos de ejemplo se abre un selector con las categorías (carpetas) de la biblioteca.

1. Cada categoría muestra su **sigla**: las 3 primeras letras del nombre de la carpeta, sin números, guiones, guiones bajos, espacios ni acentos (`01_Documentos_Tecnicos` → `DOC`, `02_Maquinaria_e_Instalaciones` → `MAQ`).
2. Al elegir una, se fija la **Categoría destino** y el **código de referencia** pasa a `AR-SBA-PI-{SIGLA}-{número}`, con el siguiente número libre para esa sigla en toda la biblioteca.
3. Si el código ya tenía esa sigla (por ejemplo, al editar una ficha de la misma categoría), se conserva.
4. Luego se cargan los textos de ejemplo. `Esc` o la X cancelan sin cambiar nada.

Código: `elegirCategoriaYCargarPlantilla()`, `aplicarPlantillaEnCategoria()` y `siglaCategoria()` en `src/main.ts`; modal `#modal-plantilla-categoria` en `index.html`.

### Actualización: nuevo formulario

**INICIO → Nuevo formulario** (`Ctrl+N`, botón Formulario y "+" del explorador) también abre primero el selector de categoría. El formulario se abre con la categoría elegida y el código `AR-SBA-PI-{SIGLA}-{siguiente número}`. En una ficha nueva la **Categoría destino (carpeta física) queda fija** en esa categoría (desplegable bloqueado con un aviso); para usar otra, se crea un nuevo formulario. Al **editar** una ficha existente sí se puede cambiar. Con la categoría fija, **Cargar plantilla** ya no vuelve a preguntar: usa la de la ficha. Durante el tutorial el selector se omite para no interrumpir los pasos.

### Actualización: estilo de la wiki

La plantilla incorporada (`src/wiki-plantilla.html`) usa la misma paleta oscura y tipografía que la app (colores `desktop` de `tailwind.config.js`, texto slate, títulos de sección en ámbar como las áreas del formulario, botones y selección en azul; fuente Inter / Segoe UI y JetBrains Mono). Ojo: si la biblioteca tiene `_wiki/plantilla.html`, esa tiene prioridad y no toma estos cambios. En `Calera_1888_Patrimonio` la plantilla vieja se renombró a `_wiki/plantilla_original.html` para que se use la de la app.

### Actualización: foto de portada

La portada de la wiki usa de fondo `_wiki/sitio/img/fondo.jpeg` (encuadrada sobre los hornos, con un velo oscuro para leer el texto). Para cambiarla, reemplazar ese archivo con el mismo nombre. Si no existe, se ve el degradado de antes. "Actualizar wiki pública" ya no borra toda la carpeta `sitio/`: solo regenera `index.html` y `archivos/`, así que `img/` (y cualquier otro archivo agregado a mano) se conserva. Para subir la wiki a internet hay que subir la carpeta `sitio/` completa, incluida `img/`.

### Actualización: sección Recursos

En el menú lateral de la wiki, entre Portada y Juegos, está la sección **Recursos** (`#/recursos`, ícono de libro abierto). Por ahora muestra el cartel "EN CONSTRUCCIÓN". Código: `vistaRecursos()` en `src/wiki-plantilla.html`.

## 8. JUEGOS

Juegos armados con los datos de las fichas. Hoy hay dos: **¿Antes o después?** (público general) y **Trivia de la calera** (estudiantes de secundaria).

1. **Menú JUEGOS** (se habilita con una biblioteca abierta): un ítem por cada `.md` de `{biblioteca}/juegos/`. Al elegirlo se juega en una ventana dentro de la app, con las fichas **guardadas en disco**. "Leer" en el juego abre esa ficha en el editor. `Esc` cierra la ventana.
2. **Carpeta `juegos/`** de la biblioteca: un `.md` por juego con frontmatter `titulo`, `juego` (id en el motor), `resumen`, `publico`, `duracion`, `jugadores`, `datos_que_usa` y secciones libres (De qué se trata, Cómo se juega, Puntaje e insignias, Qué se aprende, Ideas para guías y docentes). Sus imágenes van en `adjuntos/juegos/` y se insertan con `![[adjuntos/juegos/archivo.png]]`. La carpeta **no** aparece en el explorador de categorías ni en el selector de Nuevo formulario.
3. **Wiki**: los `.md` de `juegos/` forman la **sección Juegos** (`#/juegos`), ubicada en el menú lateral entre Portada y Categorías; **no** es una categoría (no figura en la lista de categorías ni en los conteos). También hay un panel "Jugá y aprendé" en la portada. El menú lateral y las categorías llevan íconos SVG incrustados (funcionan sin internet). Cada artículo muestra su ficha (público, duración, jugadores, datos que usa), las imágenes y el botón **▶ Jugar ahora**, que abre el juego en `#/jugar/<id>`.
4. **Motor compartido** `src/juegos/motor.js` (JS plano, sin dependencias): la app lo importa y `wiki.ts` lo incrusta en el `index.html` (marca `/*__JUEGOS__*/` de la plantilla), así el juego es el mismo en los dos lados y la wiki sigue funcionando sin internet. Los datos salen de `construirArticulos()` en `src/wiki.ts`, que agrega a cada artículo `anio` (primer año de 4 cifras de Fecha(s)).
5. **¿Antes o después?**: 10 rondas con dos fichas al azar; hay que elegir la más antigua. Nunca hay empates (años distintos, preferentemente 3 o más de diferencia). Al final: insignia según los aciertos (Aprendiz 0–4, Picapedrero 5–7, Hornero 8–9, Archivista de la calera 10) y récord guardado en el navegador o el equipo. Las fichas sin año y las de `juegos/` no entran.
6. **Trivia de la calera** (`juego: "trivia"`): 10 preguntas de opción múltiple (hasta 4 opciones) armadas al azar con cinco tipos: *descripción* (¿a qué pieza corresponde?), *serie* (¿en qué serie está catalogada?, con el Soporte como pista), *década*, *productor* (campo Productor / autor; se descartan los genéricos como «no identificado» y nunca compiten dos productores internos de la compañía) y *más antigua* (entre cuatro, sin empates). Nunca repite la pieza protagonista en una partida. Cada respuesta muestra una explicación, un dato didáctico y enlaces «Leer». Un **comodín 50/50** por partida. Al final: insignia (Visitante curioso 0–4, Explorador 5–7, Investigador del archivo 8–9, Experto en patrimonio 10), lista **Para repasar** con las falladas y récord en el equipo. Necesita al menos 3 preguntas posibles; si no, muestra un aviso.
7. **Agregar un juego**: programarlo en `src/juegos/motor.js` (sumarlo a `REGISTRO`) y crear su `.md` en `juegos/` con `juego: "<id>"`. Un `.md` con un id que la app no conoce aparece en el menú como "próximamente".

## 9. Inicio: se abre la última biblioteca

Al abrir o crear una biblioteca, su ruta se guarda en el almacenamiento local de la app (clave `ninive:ultimaBiblioteca`). Al iniciar NÍNIVE, `cargarUltimaBiblioteca()` en `src/main.ts` la vuelve a cargar automáticamente y avisa con un mensaje. Si la carpeta ya no existe o no se puede leer, se olvida la ruta, se avisa y la app arranca sin biblioteca (como antes). La biblioteca demostrativa no se recuerda.

## 10. EDITAR → Insertar adjunto/imagen (`Ctrl+Shift+I`)

Con una ficha abierta en el editor, abre el explorador de archivos (arranca en `{biblioteca}/adjuntos`, permite elegir varios archivos).

1. Si el archivo ya está dentro de `adjuntos/`, se usa su ruta.
2. Si está en otro lugar, se copia a `adjuntos/{categoría de la ficha}/` (si el nombre existe, agrega `_1`, `_2`…).
3. En el cursor se escribe `![[adjuntos/…]]` por cada archivo. Se deshace con `Ctrl+Z`. La ficha queda con cambios sin guardar.

Código: `insertarAdjuntoEnEditor()` en `src/main.ts` (usa el comando Rust `copiar_adjunto`).

## 11. Imágenes en la vista previa del editor

La vista previa muestra las imágenes de `![[…]]` (jpg, png, gif, webp, bmp, svg, avif) con la ruta debajo; clic abre el visor. Los demás adjuntos (PDF, audio, video) siguen como botón. Si el archivo no existe aparece un aviso rojo "No se encontró". Los TIFF no se pueden mostrar (limitación de WebView2). Código: `adjuntoEnVistaPrevia()` y `markdownEnLinea()` en `src/main.ts`.
