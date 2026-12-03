export interface ElementoArchivo {
  nombre: string;
  ruta_relativa: string;
  contenido?: string;
}

export interface CategoriaNodo {
  nombre: string;
  archivos: ElementoArchivo[];
}

export type VistaActiva = "dashboard" | "form" | "editor";
