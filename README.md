# NÍNIVE

<div align="center">
  <img src="img/capturas/01.jpg" alt="Pantalla de inicio de NÍNIVE" width="720">
</div>

**NÍNIVE** es una aplicación de escritorio para **catalogar, describir y publicar patrimonio industrial** usando fichas con la norma **ISAD(G)**. Está pensada para archivos, museos, centros de documentación y equipos que trabajan con fondos patrimoniales (documentos técnicos, maquinaria, planos, entrevistas orales, etc.) y necesitan una herramienta simple, **sin base de datos ni servidor**: las fichas se guardan como archivos **Markdown con encabezado YAML** dentro de una carpeta-biblioteca.

La aplicación permite crear bibliotecas, organizarlas por categorías, cargar fichas mediante un formulario guiado, adjuntar archivos, generar una **wiki pública** navegable y jugar **juegos educativos** construidos con los datos del propio catálogo.

Versión actual: **0.1.0** · [Ver release en GitHub](https://github.com/darreceygor/ninive/releases/tag/v0.1.0) · Licencia [MIT](LICENSE).

---

### Wiki pública

<https://darreceygor.github.io/ninive/>

---

## Descargas

Los archivos ejecutables e instalables se publican en la sección **[Releases](https://github.com/darreceygor/ninive/releases)** del repositorio.

| Archivo | Tipo | Tamaño | Descarga |
|---|---|---|---|
| **NINIVE_0.1.0_x64-setup.exe** | Instalador recomendado (NSIS) | 4,8 MB | [Descargar](https://github.com/darreceygor/ninive/releases/download/v0.1.0/NINIVE_0.1.0_x64-setup.exe) |
| **NINIVE_0.1.0_x64_en-US.msi** | Instalador MSI (instalaciones centralizadas) | 5,5 MB | [Descargar](https://github.com/darreceygor/ninive/releases/download/v0.1.0/NINIVE_0.1.0_x64_en-US.msi) |
| **ninive.exe** | Ejecutable portátil (sin instalar) | 8,0 MB | [Descargar](https://github.com/darreceygor/ninive/releases/download/v0.1.0/ninive.exe) |

> Requiere **WebView2** (Microsoft Edge). Windows 10/11 actualizado ya lo incluye; el instalador `-setup.exe` lo descarga si falta, pero el `ninive.exe` portátil no.

---

## Capturas de pantalla

**Pantalla de inicio**

![Pantalla de inicio de NÍNIVE](img/capturas/02.jpg)

**Formulario ISAD(G) de una ficha**

![Formulario ISAD(G)](img/capturas/08.jpg)

**Editor Markdown con vista previa**

![Editor Markdown con vista previa](img/capturas/03.jpg)

**Asistente Asur**

![Asistente Asur](img/capturas/09.jpg)

**Selector de categoría para una ficha nueva**

![Selector de categoría](img/capturas/04.jpg)

**Menú de juegos**

![Menú de juegos](img/capturas/05.jpg)

---

## ¿Qué problema resuelve?

- Describe unidades documentales y bienes patrimoniales con los **7 campos de ISAD(G)** de forma consistente.
- Mantiene todo en **archivos de texto abiertos** (`.md`), fáciles de versionar, respaldar o migrar.
- Permite **publicar** el catálogo como un sitio web estático que funciona sin internet.
- Ofrece **actividades didácticas** (juegos) para acercar el patrimonio a públicos escolares y generales.

---

## Características principales

### Bibliotecas y categorías
- Crear, abrir y **exportar** una biblioteca como archivo `.zip`.
- Organización en **categorías** (carpetas físicas) con explorador en acordeón.
- Recordar y **reabrir automáticamente la última biblioteca** utilizada.
- Biblioteca de demostración incluida para explorar la app sin datos propios.
- **Sincronizar con el disco** (`F5`) para reflejar cambios hechos fuera de la app.

### Fichas ISAD(G)
- Formulario completo con las **7 áreas de ISAD(G)** y validación de campos (`F7`).
- Generación automática de **código de referencia** por categoría (`AR-SBA-PI-{SIGLA}-{N}`).
- Edición en dos modos: **formulario guiado** o **Markdown libre** con vista previa en vivo.
- Plantillas de ejemplo para cargar contenido inicial.
- Eliminar, renombrar y recargar fichas y categorías.

### Editor Markdown
- Barra de formato: negrita, cursiva, subrayado, tachado, resaltados y limpieza de formato.
- Párrafos: viñetas, listas numeradas, listas de tareas, títulos, citas y alineación.
- **Vista previa** con títulos, listas, citas, imágenes, tachado y resaltado.
- **Insertar adjuntos** con `Ctrl+Shift+I`: copia el archivo a `adjuntos/` y escribe el enlace `![[...]]`.
- Visor integrado de imágenes, PDF, audio y video, con navegación anterior/siguiente.

### Adjuntos
- Galería de adjuntos agrupada por categoría, con miniaturas.
- Copia automática de archivos externos a la carpeta `adjuntos/{categoría}/`.
- Enlaces en Markdown mediante `![[ruta/relativa]]`.

### Wiki pública
- Genera un **sitio estático** (`_wiki/sitio/`) a partir de las fichas guardadas en disco.
- Artículos por ficha, con ficha lateral, secciones, imágenes, anexos, "Véase también" y enlaces a OpenStreetMap.
- Personalizable con `_wiki/plantilla.html` y `_wiki/descripciones_adjuntos.json`.
- Sección de **Juegos** integrada en la wiki.

### Juegos educativos
- **¿Antes o después?**: comparar la antigüedad de dos piezas.
- **Trivia de la calera**: preguntas de opción múltiple generadas al azar, con comodín 50/50, insignias y récord.
- Motor compartido entre la app y la wiki, sin dependencias ni conexión a internet.

### Asistente Asur
- Ayuda contextual dentro de la app

---

## Cómo usarla

### Instalación
1. Entrar a la sección **[Releases](https://github.com/darreceygor/ninive/releases)** del repositorio.
2. Descargar **`NINIVE_0.1.0_x64-setup.exe`** (instalador recomendado) o el **`.msi`** para instalaciones centralizadas.
3. Alternativamente, descargar y ejecutar **`ninive.exe`** sin instalar (versión portátil).
4. Si se quiere compilar desde el código, ver [Desarrollo](#desarrollo).

> En otras computadoras se requiere **WebView2** (Microsoft Edge). Windows 10/11 actualizado ya lo trae.

### Flujo de trabajo típico
1. **Crear una biblioteca**: `Ctrl+Alt+N` y elegir una carpeta.
2. **Crear categorías** que reflejen las series del fondo: `Ctrl+Shift+N`.
3. **Nueva ficha**: `Ctrl+N`; se elige la categoría y se completa el formulario ISAD(G).
4. **Adjuntar archivos**: `Ctrl+Shift+I` desde el editor o el botón de adjuntos del formulario.
5. **Revisar**: `Ctrl+Shift+T` para ver todas las fichas con formato de formulario.
6. **Publicar**: `Ctrl+Alt+W` para generar la wiki pública.
7. **Exportar/respaldar**: `Ctrl+Alt+E` para obtener un `.zip` de la biblioteca.

### Atajos de teclado (resumen)

| Atajo | Acción |
|---|---|
| `Ctrl+Alt+N` / `Ctrl+Alt+O` | Crear / abrir biblioteca |
| `Ctrl+Alt+E` | Exportar biblioteca (.zip) |
| `Ctrl+Shift+N` | Nueva categoría |
| `Ctrl+N` | Nuevo formulario |
| `F5` | Sincronizar disco |
| `Ctrl+Shift+A` | Galería de adjuntos |
| `Ctrl+Shift+T` | Ver todas las fichas |
| `Ctrl+Shift+F` | Editar ficha abierta en formulario |
| `F7` | Validar campos ISAD(G) |
| `Ctrl+Shift+P` | Cargar plantilla predeterminada |
| `Ctrl+Alt+W` / `Ctrl+Alt+Shift+W` | Actualizar / abrir wiki pública |
| `Ctrl+B` / `Ctrl+I` / `Ctrl+U` | Negrita / Cursiva / Subrayado |
| `Ctrl+Shift+X` / `Ctrl+Shift+H` | Tachado / Resaltado |
| `Ctrl+Shift+8/7/9` | Viñetas / Lista numerada / Tareas |
| `Ctrl+1…6` / `Ctrl+0` | Títulos 1–6 / Texto normal |
| `Ctrl+Shift+I` | Insertar adjunto |
| `Esc` | Cerrar ventanas emergentes |

La referencia completa está en [`docs/05-atajos-de-teclado.md`](docs/05-atajos-de-teclado.md).

---

## Formato de una ficha

Cada ficha es un archivo `.md` dentro de la carpeta de su categoría:

```markdown
---
cod_referencia: "AR-SBA-PI-DOC-0001"
titulo: "Folleto técnico de la trituradora"
fechas: "1925"
nivel_descripcion: "Unidad documental simple"
volumen_soporte: "1 folleto, papel"
tipologia: "Documento técnico"
productor: "Compañía Calera"
...
archivo_adjunto:
  - "adjuntos/01_Documentos_Tecnicos/folleto.pdf"
---

# Folleto técnico de la trituradora

- **1.1 Código de referencia:** AR-SBA-PI-DOC-0001
- **1.2 Título:** Folleto técnico de la trituradora
...
```

El **encabezado YAML es la fuente de verdad**: el formulario y la vista "Ver todos" leen de ahí. La aplicación valida y regenera este formato al guardar.

**Áreas ISAD(G) soportadas:**

1. Área de Identificación (código, título, fechas, nivel, volumen/soporte, tipología)
2. Área de Contexto (productor, historia institucional, historia archivística, forma de ingreso)
3. Área de Contenido y Estructura (alcance, valoración, nuevos ingresos, organización)
4. Área de Condiciones de Acceso y Uso (acceso, reproducción, lengua, características físicas, instrumentos)
5. Área de Documentación Asociada (originales, copias, unidades relacionadas, publicaciones)
6. Área de Notas y Archivo Digital (notas/coordenadas GPS, adjuntos)
7. Área de Control de la Descripción (nota del archivero, reglas, fecha de descripción)

---

## Características técnicas

### Stack
- **Tauri 2** (Rust) para el contenedor de escritorio y los comandos del sistema de archivos.
- **Vanilla TypeScript** + **Vite 8** para la interfaz (sin framework de UI).
- **TailwindCSS 3** (tema propio `desktop-*`) y **PostCSS/Autoprefixer**.
- **@phosphor-icons/web** para íconos empaquetados localmente.
- **@tauri-apps/plugin-dialog** y **@tauri-apps/plugin-opener**.
- Rust: `serde`, `serde_json`, `walkdir`, `zip` (deflate).

### Arquitectura
- Aplicación de una sola ventana (1280×800, mínimo 960×640).
- La lógica de la interfaz vive casi por completo en `src/main.ts`, con módulos auxiliares (`wiki.ts`, `tutorial.ts`, `ui-base.ts`, `juegos/motor.js`).
- El **acceso a disco** se hace exclusivamente a través de **comandos Rust** expuestos por Tauri.
- La wiki es un **generador puro en TypeScript** (sin acceso a disco): produce HTML y lo escribe el backend.
- Los juegos usan un **motor JavaScript plano** compartido entre la app y el sitio publicado.

### Comandos Rust (`src-tauri/src/lib.rs`)
`crear_biblioteca`, `crear_categoria`, `leer_biblioteca_completa`, `leer_ficha`, `guardar_ficha_en_categoria`, `copiar_adjunto`, `listar_adjuntos`, `eliminar_ficha`, `eliminar_categoria`, `renombrar_ficha`, `renombrar_categoria`, `exportar_biblioteca_zip`, `leer_texto_opcional`, `publicar_wiki`, `listar_juegos`, `abrir_wiki`.

### Seguridad
- **CSP estricta** en `tauri.conf.json`: los scripts solo se cargan desde la propia app (`script-src 'self'`), sin CDNs externos.
- Sin `onclick` ni `<script>` inline en el HTML: los eventos se manejan con `data-click` y `addEventListener`, sin `eval`.
- Protocolo de assets habilitado para mostrar adjuntos locales.
- Permisos de ventana y diálogos declarados explícitamente en `src-tauri/capabilities/default.json`.

### Persistencia
- No hay base de datos: **todo son archivos** dentro de la carpeta-biblioteca.
- Estructura típica de una biblioteca:

```
Mi_Biblioteca/
├── 01_Documentos_Tecnicos/
│   ├── AR-SBA-PI-DOC-0001.md
│   └── ...
├── 02_Maquinaria/
│   └── ...
├── adjuntos/
│   └── 01_Documentos_Tecnicos/
│       └── folleto.pdf
├── juegos/
│   └── antes-o-despues.md
└── _wiki/
    ├── plantilla.html
    ├── descripciones_adjuntos.json
    └── sitio/            <- wiki generada (index.html + archivos/)
```

Las carpetas que empiezan con `_` o `.` no se muestran como categorías.

---

## Desarrollo

### Requisitos
- **Node.js** (con npm).
- **Rust** y **Cargo**.
- En Windows: **WebView2** y las *Build Tools* de Visual Studio.

### Comandos

```bash
npm install          # instalar dependencias
npm run dev          # Vite (solo interfaz, sin Tauri)
npm run tauri dev    # aplicación completa en modo desarrollo
npm run build        # tsc + vite build
npm run tauri build  # compilar el .exe y los instaladores
```

Resultados del empaquetado en `src-tauri/target/release/`:
- `ninive.exe` — ejecutable portátil.
- `bundle/nsis/NÍNIVE_0.1.0_x64-setup.exe` — instalador recomendado.
- `bundle/msi/NÍNIVE_0.1.0_x64_en-US.msi` — instalador MSI.

Guía detallada en [`docs/04-compilar-exe.md`](docs/04-compilar-exe.md).

### Estructura del proyecto

```
ninive/
├── index.html                 Interfaz: menús, explorador, formulario, editor, ventanas
├── src/
│   ├── main.ts                Lógica principal de la aplicación
│   ├── ui-base.ts             Menús, ventanas, validación, plantilla
│   ├── tutorial.ts            Tutorial guiado con XP e insignias
│   ├── wiki.ts                Generador de la wiki pública
│   ├── wiki-plantilla.html    Plantilla y estilos de la wiki
│   ├── juegos/motor.js        Motor de juegos compartido
│   ├── app.css                Tailwind + estilos propios
│   ├── tutorial.css
│   └── features/, ui/, lib/   Versión modular anterior (sin uso)
├── src-tauri/
│   ├── src/lib.rs             Comandos Rust
│   ├── src/main.rs            Punto de entrada
│   ├── Cargo.toml
│   ├── tauri.conf.json        Ventana, seguridad (CSP), instaladores
│   └── capabilities/          Permisos de Tauri
├── avatar/preguntas.json      Respuestas del asistente Asur
├── tailwind.config.js
├── vite.config.ts
└── docs/                      Documentación detallada
```

---

## Documentación adicional

| Documento | Contenido |
|---|---|
| [`docs/01-correcciones.md`](docs/01-correcciones.md) | Errores corregidos y sus soluciones |
| [`docs/02-funcionalidades.md`](docs/02-funcionalidades.md) | Detalle de cada funcionalidad nueva |
| [`docs/03-datos-de-ejemplo.md`](docs/03-datos-de-ejemplo.md) | Biblioteca de ejemplo y cómo se generó |
| [`docs/04-compilar-exe.md`](docs/04-compilar-exe.md) | Compilación y empaquetado |
| [`docs/05-atajos-de-teclado.md`](docs/05-atajos-de-teclado.md) | Referencia completa de atajos |
| [`docs/06-sesion-2026-11-23.md`](docs/06-sesion-2026-11-23.md) | Registro de una sesión de trabajo |
| [`docs/07-pendientes.md`](docs/07-pendientes.md) | Pendientes, ideas y mejoras |
| [`docs/bitacora.md`](docs/bitacora.md) | Bitácora de tareas |

---

## Licencia

NÍNIVE se distribuye bajo la **Licencia MIT**. El texto completo está en el archivo [`LICENSE`](LICENSE).

En términos simples, la licencia MIT permite:

- **Usar** la aplicación libremente, con fines personales, institucionales o comerciales.
- **Copiar, modificar y adaptar** el código fuente a las necesidades de cada archivo, museo o centro de documentación.
- **Distribuir** copias, originales o modificadas, e incluso integrarlas en otros proyectos (abiertos o cerrados).

Con una única condición:

- Toda copia o parte sustancial del software debe **conservar el aviso de copyright y el texto de la licencia**.

Y una aclaración importante:

- El software se entrega **"tal cual"**, sin garantías de ningún tipo. Los autores no son responsables por daños o problemas derivados de su uso.

> Nota: la licencia MIT cubre **solo el código de la aplicación**. Las fichas, documentos y adjuntos que cada usuario cargue en sus bibliotecas siguen perteneciendo a sus respectivos titulares y no quedan alcanzados por esta licencia.

### Licencia del contenido de la wiki

El contenido de la wiki pública (textos, fichas e imágenes publicados en [`docs/wiki`](docs/wiki)) se distribuye, salvo indicación en contrario, bajo la licencia **[Creative Commons Atribución-NoComercial-CompartirIgual 4.0 Internacional (CC BY-NC-SA 4.0)](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es)**. Esto significa que se puede compartir y adaptar el contenido siempre que se **cite la fuente**, **no se use con fines comerciales** y las obras derivadas se publiquen **bajo la misma licencia**.

© 2026 Diego Arreceygor
