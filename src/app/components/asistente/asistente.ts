import { Component, ElementRef, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AsistenteService } from '../../services/asistente';
import { AuthService } from '../../services/auth';
import { UiService, mensajeError } from '../../services/ui';
import { GestionService } from '../../services/gestion';
import { AvisosService } from '../../services/avisos';
import { Derivacion, RespuestaAsistente } from '../../models/models';
import { FuenteBadge } from '../shared/fuente-badge';
import { PedidoDetalle } from '../shared/pedido-detalle';

interface Mensaje {
  de: 'usuario' | 'asistente'; texto: string; respuesta?: RespuestaAsistente; error?: boolean; hora: Date;
  /** Pregunta que origino la respuesta (para reintentar). */ pregunta?: string;
  /** Feedback de la persona: 1 util, -1 no util. */ valoracion?: 1 | -1;
  /** Respuesta del responsable a la consulta derivada (RF05), debajo de la consulta original. */ humana?: Derivacion;
  /** Aviso de una respuesta a una consulta derivada que no está en este chat. */ aviso?: Derivacion;
}

/** Pantalla principal: chat con el asistente (RF01-RF05). */
@Component({
  selector: 'app-asistente',
  imports: [FormsModule, DatePipe, FuenteBadge, PedidoDetalle],
  templateUrl: './asistente.html',
  styleUrl: './asistente.scss',
  host: { '[class.compacto]': 'compacto()' },
})
export class Asistente {
  private api = inject(AsistenteService);
  private gestion = inject(GestionService);
  private ui = inject(UiService);
  private avisos = inject(AvisosService);
  auth = inject(AuthService);
  private lista = viewChild<ElementRef<HTMLElement>>('lista');

  /** Modo panel lateral del tablero. */
  compacto = input(false);
  readonly MAX = 500;
  texto = '';
  enviando = signal(false);
  mensajes = signal<Mensaje[]>([]);

  sugerencias = [
    { icono: 'bi-journal-text', texto: '¿Cómo preparo el baño de teñido reactivo?' },
    { icono: 'bi-box-seam', texto: 'Avance del PED-2026-0003' },
    { icono: 'bi-person-badge', texto: 'Se rompió una aguja en la remalladora' },
    { icono: 'bi-question-circle', texto: '¿Cuál será el precio del algodón mañana?' },
    { icono: 'bi-sign-stop', texto: 'Detén la línea 3 de costura' },
    { icono: 'bi-bullseye', texto: '¿Cuándo es la capacitación de remalladoras?' },
  ];

  criticidad: Record<string, string> = { BAJA: 'Baja', MEDIA: 'Media', ALTA: 'Alta' };
  private mostradas = new Set<number>();

  constructor() {
    this.avisos.refrescar();
    // Cuando un responsable atiende una consulta derivada, su respuesta aparece aquí
    effect(() => {
      const nuevas = this.avisos.nuevas();
      untracked(() => this.mostrarRespuestas(nuevas));
    });
  }

  /** Coloca cada respuesta debajo de su consulta original o, si no está en este chat, como aviso. */
  mostrarRespuestas(nuevas: Derivacion[]) {
    const pendientes = nuevas.filter((d) => !this.mostradas.has(d.id));
    if (!pendientes.length) return;
    pendientes.forEach((d) => this.mostradas.add(d.id));
    this.mensajes.update((lista) => {
      let nueva = [...lista];
      for (const d of pendientes) {
        const i = nueva.findIndex((m) => m.respuesta?.consultaId === d.consultaId);
        if (i >= 0) nueva[i] = { ...nueva[i], humana: d };
        else nueva = [...nueva, { de: 'asistente', texto: d.comentario ?? '', aviso: d, hora: new Date() }];
      }
      return nueva;
    });
    this.avisos.marcarVistas();
    this.bajar();
  }

  enviar(texto = this.texto) {
    const t = texto.trim();
    if (!t || this.enviando()) return;
    if (t.length > this.MAX) return;
    this.mensajes.update((m) => [...m, { de: 'usuario', texto: t, hora: new Date() }]);
    this.texto = '';
    this.enviando.set(true);
    this.bajar();
    this.api.preguntar(t).subscribe({
      next: (r) => {
        this.mensajes.update((m) => [...m, { de: 'asistente', texto: r.mensaje, respuesta: r, pregunta: t, hora: new Date() }]);
        this.enviando.set(false);
        this.bajar();
      },
      error: (e) => {
        this.mensajes.update((m) => [...m, { de: 'asistente', texto: mensajeError(e, 'No pude procesar tu consulta.'), error: true, pregunta: t, hora: new Date() }]);
        this.enviando.set(false);
        this.bajar();
      },
    });
  }

  /** Reintenta una consulta que fallo (sin conexion, sesion vencida, etc.). */
  reintentar(m: Mensaje) {
    if (!m.pregunta) return;
    this.mensajes.update((lista) => lista.filter((x) => x !== m));
    this.enviar(m.pregunta);
  }

  /** Feedback 👍/👎: queda en la trazabilidad y en el panel de planeamiento. */
  valorar(m: Mensaje, util: boolean) {
    const id = m.respuesta?.consultaId;
    if (!id || m.valoracion) return;
    const valor: 1 | -1 = util ? 1 : -1;
    this.mensajes.update((lista) => lista.map((x) => (x === m ? { ...x, valoracion: valor } : x)));
    this.gestion.valorar(id, util).subscribe({
      next: (r) => this.ui.toast('exito', r.mensaje, undefined, 2500),
      error: (e) => {
        this.mensajes.update((lista) => lista.map((x) => (x.respuesta?.consultaId === id ? { ...x, valoracion: undefined } : x)));
        this.ui.toast('error', 'No se guardó tu opinión', mensajeError(e));
      },
    });
  }

  teclado(ev: KeyboardEvent) {
    if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); this.enviar(); }
  }

  limpiar() { this.mensajes.set([]); }

  private bajar() {
    // Dos pasadas: la segunda alcanza a las tarjetas (pedido, pasos) que terminan de pintarse después.
    const ir = () => { const el = this.lista()?.nativeElement; if (el) el.scrollTo?.({ top: el.scrollHeight, behavior: 'smooth' }); };
    setTimeout(ir);
    setTimeout(ir, 180);
  }
}
