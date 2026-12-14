import { Injectable, inject, signal } from '@angular/core';
import { AsistenteService } from './asistente';
import { UiService } from './ui';
import { Derivacion } from '../models/models';

/**
 * Respuestas de responsables a consultas derivadas que el solicitante aún no vio (RF05).
 * El layout consulta cada 20 s; el chat y "Mis derivadas" las muestran y las marcan como vistas.
 */
@Injectable({ providedIn: 'root' })
export class AvisosService {
  private api = inject(AsistenteService);
  private ui = inject(UiService);
  readonly nuevas = signal<Derivacion[]>([]);
  private avisadas = new Set<number>();

  refrescar() {
    this.api.respuestasNuevas().subscribe({
      next: (lista) => {
        const recientes = lista.filter((d) => !this.avisadas.has(d.id));
        recientes.forEach((d) => this.avisadas.add(d.id));
        if (recientes.length) {
          const d = recientes[0];
          this.ui.toast('info', recientes.length === 1 ? `${d.atendidoPor} respondió tu consulta` : `${recientes.length} respuestas nuevas a tus consultas`,
            recientes.length === 1 ? `“${d.consulta}”: ${d.comentario}` : 'Revísalas en el asistente o en Mis derivadas.', 8000);
        }
        this.nuevas.set(lista);
      },
      error: () => {},
    });
  }

  marcarVistas() {
    if (!this.nuevas().length) return;
    this.api.marcarVistas().subscribe({ next: () => this.nuevas.set([]), error: () => {} });
  }
}
