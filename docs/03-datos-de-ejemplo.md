# 03 — Datos de ejemplo

Biblioteca: `C:\Users\darreceygor\Desktop\DMA\CREA\Calera_1888_Patrimonio`

> **Los datos de estas fichas son inventados**, para probar la aplicación. No describen documentos ni personas reales. No hay nombres de personas: solo roles (picapedrero, capataz, encargado de usina).

## 1. Categorías creadas

Basadas en las tipologías del formulario. Las categorías previas (`cat_1`, `cat_2`, `categoria_3`, `otra_categ`) no se tocaron.

| Carpeta | Serie de código | Tipología | Fichas |
|---|---|---|---|
| `01_Documentos_Tecnicos` | `AR-SBA-PI-DOC-0001` a `0005` | Documento técnico | 5 |
| `02_Maquinaria_e_Instalaciones` | `AR-SBA-PI-MAQ-0001` a `0010` | Elemento industrial / Maquinaria | 10 |
| `03_Personal_y_Directivos` | `AR-SBA-PI-PER-0001` a `0004` | Personal / Directivos | 4 |
| `04_Planos_y_Cartografia` | `AR-SBA-PI-PLA-0001` a `0004` | Cartografía / Plano | 4 |
| `05_Entrevistas_Orales` | `AR-SBA-PI-ENT-0001` a `0004` | Testimonio / Archivo oral | 4 |

Total: **27 fichas**, sin adjuntos.

## 2. Contenido

- Algunos campos opcionales quedaron vacíos a propósito, como en fichas reales.
- Las fichas se enlazan entre sí en "Unidades de descripción relacionadas" con `[[código]]`. Ejemplos:
  - la trituradora (MAQ-0003) ↔ su folleto técnico (DOC-0003);
  - la usina (MAQ-0004) ↔ su libro de mantenimiento (DOC-0004) ↔ la entrevista al operario (ENT-0002) ↔ la credencial (PER-0004).
- La libreta de jornales y las entrevistas tienen acceso **restringido** (datos personales / consentimiento).

## 3. Cómo se generaron (para repetirlo)

Para que los archivos fueran idénticos a los que guarda la app, no se escribieron a mano:

1. Se extrajeron de `src/main.ts` la lista `AREAS_ISAD`, la función `yamlQuote` y el armado del `.md` de `guardarFichaDesdeFormulario()`.
2. Un script (TypeScript, ejecutado con `npx tsx`) combinó ese código con un archivo de datos por categoría y escribió cada ficha. Si el archivo ya existía, no lo tocaba.
3. Verificación: otro script leyó cada ficha con `parsearFrontmatter()` (el mismo lector que usa "Editar en formulario") y comparó campo por campo con los datos originales. Las 27 dieron sin diferencias.

Para ver las fichas en NÍNIVE: abrir la biblioteca o, si ya está abierta, presionar **F5**.
