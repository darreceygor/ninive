# 05 — Atajos de teclado

Implementados en el `keydown` de `src/main.ts`. Se usa la tecla física (`e.code`), así que funcionan igual con teclado en español.

## Biblioteca
| Atajo | Acción | Disponible |
|---|---|---|
| Ctrl+Alt+N | Crear biblioteca | Siempre (fuera de campos de texto) |
| Ctrl+Alt+O | Abrir biblioteca | Siempre (fuera de campos de texto) |
| Ctrl+Alt+E | Exportar biblioteca (.zip) | Con biblioteca abierta (fuera de campos de texto) |

## Wiki
| Atajo | Acción | Disponible |
|---|---|---|
| Ctrl+Alt+W | Actualizar wiki pública | Con biblioteca abierta (fuera de campos de texto) |
| Ctrl+Alt+Shift+W | Abrir wiki en el navegador | Con biblioteca abierta (fuera de campos de texto) |

## Inicio
| Atajo | Acción | Disponible |
|---|---|---|
| Ctrl+Shift+N | Nueva categoría | Con biblioteca abierta |
| Ctrl+N | Nuevo formulario | Con biblioteca abierta |
| F5 | Sincronizar disco (nunca recarga la ventana) | Con biblioteca abierta |
| Ctrl+Shift+A | Abrir adjuntos (galería) | Con biblioteca abierta |

## Formulario
| Atajo | Acción | Disponible |
|---|---|---|
| Ctrl+Shift+T | Ver todos (fichas paginadas) | Con biblioteca abierta |
| Ctrl+Shift+F | Editar ficha abierta en formulario | Con ficha en el editor |
| F7 | Validar campos ISAD(G) | Con formulario abierto |
| Ctrl+Shift+P | Cargar plantilla predeterminada (pide elegir la categoría) | Con formulario abierto |

## Juegos
| Atajo | Acción | Disponible |
|---|---|---|
| Esc | Cerrar la ventana del juego | Con un juego abierto |

## Editar (con una ficha abierta en el editor)
| Atajo | Acción |
|---|---|
| Ctrl+B / Ctrl+I / Ctrl+U | Negrita / Cursiva / Subrayado |
| Ctrl+Shift+X | Tachado |
| Ctrl+Shift+H | Resaltado amarillo |
| Ctrl+Espacio | Limpiar formato |
| Ctrl+Shift+8 / 7 / 9 | Viñetas / Lista numerada / Lista de tareas |
| Ctrl+1 … Ctrl+6 | Título 1 a 6 |
| Ctrl+0 | Texto normal |
| Ctrl+Shift+. | Cita |
| Ctrl+Shift+I | Insertar adjunto/imagen: abre el explorador de archivos y escribe `![[adjuntos/…]]` (en modo desarrollo puede abrir las herramientas de desarrollador) |
| Ctrl+Z | Deshacer (incluye los cambios de formato) |

## Ventanas
| Tecla | Acción |
|---|---|
| Esc | Cierra el visor, la galería o "Ver todos" |
| ← / → | Visor de adjuntos: archivo anterior/siguiente · Ver todos: ficha anterior/siguiente |

> **AltGr:** en Windows se informa como Ctrl+Alt. Dentro de un campo de texto se trata como escritura (€, @, #, |), no como atajo.
