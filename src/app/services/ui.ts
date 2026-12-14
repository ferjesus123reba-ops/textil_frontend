import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  tipo: 'exito' | 'error' | 'info' | 'advertencia';
  titulo: string;
  mensaje?: string;
}

export interface Confirmacion {
  titulo: string;
  mensaje: string;
  textoConfirmar: string;
  textoCancelar: string;
  peligro: boolean;
  resolver: (ok: boolean) => void;
}

/** Toasts y modal de confirmación (mismo servicio que Maxymus). */
@Injectable({ providedIn: 'root' })
export class UiService {
  toasts = signal<Toast[]>([]);
  confirmacion = signal<Confirmacion | null>(null);
  private contador = 0;

  toast(tipo: Toast['tipo'], titulo: string, mensaje?: string, duracion = 4200) {
    const id = ++this.contador;
    this.toasts.update((arr) => [...arr, { id, tipo, titulo, mensaje }]);
    setTimeout(() => this.cerrar(id), duracion);
  }

  exito(titulo: string, mensaje?: string) { this.toast('exito', titulo, mensaje); }
  error(titulo: string, mensaje?: string) { this.toast('error', titulo, mensaje, 6000); }
  info(titulo: string, mensaje?: string) { this.toast('info', titulo, mensaje); }
  advertencia(titulo: string, mensaje?: string) { this.toast('advertencia', titulo, mensaje, 5000); }

  cerrar(id: number) {
    this.toasts.update((arr) => arr.filter((t) => t.id !== id));
  }

  confirmar(opts: { titulo: string; mensaje: string; textoConfirmar?: string; textoCancelar?: string; peligro?: boolean }): Promise<boolean> {
    return new Promise((resolve) => {
      this.confirmacion.set({
        titulo: opts.titulo,
        mensaje: opts.mensaje,
        textoConfirmar: opts.textoConfirmar || 'Confirmar',
        textoCancelar: opts.textoCancelar || 'Cancelar',
        peligro: opts.peligro || false,
        resolver: (ok: boolean) => {
          this.confirmacion.set(null);
          resolve(ok);
        },
      });
    });
  }
}

/** Extrae el mensaje legible de un error HTTP del backend. */
export function mensajeError(err: any, porDefecto = 'Ocurrió un error inesperado'): string {
  if (!err) return porDefecto;
  if (err.status === 0) return 'No hay conexión con el servidor. Verifica que el backend esté encendido.';
  const e = err.error;
  if (e && typeof e === 'object' && (e.message || e.mensaje)) return e.message || e.mensaje;
  if (typeof e === 'string' && e.length < 300) return e;
  return porDefecto;
}
