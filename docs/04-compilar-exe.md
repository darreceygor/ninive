# 04 — Compilar el `.exe` y los instaladores

## Paso a paso

1. Abrir una terminal en la carpeta `ninive`.
2. (Opcional) Cambiar el número de versión en `src-tauri/tauri.conf.json` → `"version"`.
3. Ejecutar:
   ```
   npm run tauri build
   ```
   La primera vez tarda varios minutos (compila Rust en modo release y descarga WiX y NSIS). Las siguientes, bastante menos.
4. Los resultados quedan en `src-tauri\target\release\`:

| Archivo | Uso |
|---|---|
| `ninive.exe` | Ejecutable directo, sin instalar. Para probar o uso propio. |
| `bundle\nsis\NÍNIVE_0.1.0_x64-setup.exe` | **Instalador recomendado.** Crea acceso en el menú Inicio y desinstalador. |
| `bundle\msi\NÍNIVE_0.1.0_x64_en-US.msi` | Instalador MSI, para instalaciones centralizadas en red. |

**Requisito en otras PC:** WebView2 (Microsoft Edge). Windows 10/11 actualizados ya lo tienen; el instalador `-setup.exe` lo descarga si falta, el `ninive.exe` suelto no.

## Problemas que hubo que resolver

### 1. El build se detenía en el chequeo de TypeScript

`npm run tauri build` ejecuta antes `tsc && vite build`, y `tsc` fallaba por:
- `currentMode` en `main.ts`: se asignaba pero nunca se leía → **se eliminó**.
- `src/lib/markdown.ts` (versión modular sin uso) importaba `marked` y `dompurify`, no instalados → **se excluyeron** `src/features`, `src/ui` y `src/lib` en `tsconfig.json` (no se borraron).

### 2. La app compilada se veía con fondo blanco y botones básicos

**Causa:** el `.exe` aplica la política de seguridad de Tauri (CSP, en `tauri.conf.json`), que solo permite código empaquetado dentro de la app (`script-src 'self'`). En modo desarrollo no se aplica, por eso ahí se veía bien. Bloqueaba:
- **Tailwind**, que se descargaba de `cdn.tailwindcss.com` y genera todos los colores y el diseño;
- **los íconos Phosphor**, que se descargaban de `unpkg.com`;
- **los `onclick="..."`** escritos en el HTML (36) y el `<script>` interno.

**Solución (sin aflojar la seguridad):**

1. **Tailwind local.** Se instaló `tailwindcss@3` (la misma versión que servía el CDN), `postcss` y `autoprefixer`:
   - `tailwind.config.js`: el mismo tema que estaba dentro del HTML (colores `desktop-*`, tipografías) y `content: ["./index.html", "./src/**/*.ts"]` para detectar las clases usadas también en `main.ts`.
   - `postcss.config.js`: activa Tailwind al compilar.
   - `src/app.css`: directivas `@tailwind` + estilos de barras de desplazamiento (antes en un `<style>` del HTML).
2. **Íconos locales.** Se instaló `@phosphor-icons/web` y se importan los pesos usados (regular, bold, fill) en `main.ts`. Vite copia las fuentes dentro de la app.
3. **`src/vite-env.d.ts`** permite que TypeScript acepte `import "./app.css"`.
4. **Sin código en el HTML:**
   - `onclick="..."` pasó a `data-click="..."` (mismo contenido).
   - En `main.ts`, un despachador escucha los clicks, lee `data-click` e interpreta llamadas simples (`window.ui.funcion('arg'); toggleMenu('id')`) **sin `eval`**: solo funciones conocidas de la app y argumentos de texto. Nunca se ejecuta desde el contenido de una ficha (vista previa).
   - `onsubmit` del formulario y `oninput` del editor se registran con `addEventListener`.
   - El `<script>` del HTML (menús, ventanas, validar, plantilla) se mudó a `src/ui-base.ts`.
5. Se verificó que el CSS generado incluye las clases dinámicas (submenús, galería, paginador, colores propios) y que `dist/index.html` no tiene scripts ni manejadores en línea.

**Resultado:** la app no depende de internet. El `.exe` pasó de 4,7 a 7,1 MB por las fuentes de íconos incluidas.

## Al modificar la interfaz en el futuro

- **No usar** `onclick="..."` ni `<script>` en el HTML: usar `data-click="window.ui.funcion('arg')"` (la función tiene que estar en `window.ui` en `main.ts` o en `FUNCIONES_HTML`) o `addEventListener` desde `main.ts`.
- **No cargar** scripts ni estilos desde internet: instalarlos con `npm` e importarlos.
- Las clases de Tailwind escritas en `index.html` o en `src/*.ts` se generan solas; no armar nombres de clase concatenando pedazos (Tailwind no los detecta).
