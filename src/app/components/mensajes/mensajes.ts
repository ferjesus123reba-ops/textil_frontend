import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableroService } from '../../services/tablero';
import { AuthService } from '../../services/auth';
import { UiService, mensajeError } from '../../services/ui';
import { Mensaje, UsuarioPiramide } from '../../models/models';

/**
 * Conversaciones con @. "Hola, ¿saben a qué hora termina corte? @juan @perez" crea un hilo
 * que solo ven y responden quien escribe y los mencionados.
 */
@Component({
  selector: 'app-mensajes',
  imports: [DatePipe, FormsModule],
  host: { '[class.compacto]': 'compacto()' },
  template: `
    @if (!compacto()) {
      <div class="page-head"><div><h1>Mensajes</h1><p>Menciona con &#64;apodo a las personas involucradas: solo ellas verán y responderán el mensaje.</p></div></div>
    }
    <form class="nuevo" (ngSubmit)="enviar()">
      <div class="position-relative">
        <textarea class="form-control" name="texto" rows="2" maxlength="500" [(ngModel)]="texto" (ngModelChange)="detectar($event)"
                  placeholder="Ej: Hola, ¿a qué hora termina el corte? @juan @perez" aria-label="Nuevo mensaje"></textarea>
        @if (sugerencias().length) {
          <ul class="sugerencias">
            @for (u of sugerencias(); track u.id) {
              <li><button type="button" (click)="completar(u)"><strong>&#64;{{ u.apodo }}</strong> {{ u.nombreCompleto }} <small>{{ u.rolNombre }}</small></button></li>
            }
          </ul>
        }
      </div>
      <div class="d-flex justify-content-between align-items-center mt-2">
        <small class="text-secondary">Escribe &#64; para elegir a quién va dirigido</small>
        <button class="btn btn-primary btn-sm" [disabled]="!texto.trim() || enviando()"><i class="bi bi-send"></i> Enviar</button>
      </div>
    </form>

    <div class="hilos">
      @for (h of hilos(); track h.id) {
        <article class="hilo" [class.mio]="h.autorId === yo()">
          <header>
            <strong>{{ h.autor }}</strong> <small>&#64;{{ h.autorApodo }} · {{ h.creadoEn | date: 'dd/MM HH:mm' }}</small>
            <span class="privado" title="Solo estas personas ven el mensaje"><i class="bi bi-lock-fill"></i>
              @for (a of h.involucrados; track a) { <span>&#64;{{ a }}</span> }</span>
          </header>
          <p class="texto" [innerHTML]="resaltar(h.texto)"></p>
          @for (r of h.respuestas; track r.id) {
            <div class="respuesta"><strong>{{ r.autor }}</strong>&nbsp;<small>{{ r.creadoEn | date: 'HH:mm' }}</small><p [innerHTML]="resaltar(r.texto)"></p></div>
          }
          <form class="responder" (ngSubmit)="responder(h)">
            <input class="form-control form-control-sm" [name]="'r' + h.id" [(ngModel)]="respuestas[h.id]" maxlength="500" placeholder="Responder…" aria-label="Responder">
            <button class="btn btn-sm btn-light" [disabled]="!respuestas[h.id]?.trim()" aria-label="Enviar respuesta"><i class="bi bi-reply"></i></button>
          </form>
        </article>
      } @empty {
        <div class="vacio"><i class="bi bi-chat-square-dots"></i><p>No tienes conversaciones. Menciona a alguien con &#64; para empezar.</p></div>
      }
    </div>`,
  styles: `
    :host { display: block; } :host(.compacto) { height: 100%; min-height: 0; display: flex; flex-direction: column; }
    :host(.compacto) .hilos { flex: 1 1 0; min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
    .nuevo { background: #fff; border: 1px solid var(--linea); border-radius: .75rem; padding: .75rem; margin-bottom: 1rem; textarea { resize: none; } }
    .sugerencias { position: absolute; left: 0; right: 0; top: 100%; z-index: 20; list-style: none; margin: .2rem 0 0; padding: .3rem; background: #fff;
      border: 1px solid var(--linea); border-radius: .5rem; box-shadow: 0 8px 24px rgba(20,36,74,.15);
      button { width: 100%; text-align: left; border: 0; background: none; padding: .35rem .5rem; border-radius: .35rem; font-size: .85rem; &:hover { background: var(--azul-50); } }
      small { color: var(--gris); } }
    .hilos { display: grid; gap: .75rem; align-content: start; }
    .hilo { background: #fff; border: 1px solid var(--linea); border-radius: .75rem; padding: .8rem .9rem; &.mio { border-left: 4px solid var(--azul); }
      header { display: flex; flex-wrap: wrap; gap: .3rem .5rem; align-items: baseline; small { color: var(--gris); } } }
    .privado { margin-left: auto; font-size: .72rem; color: var(--gris); display: inline-flex; gap: .25rem; align-items: center;
      span { background: var(--azul-50); color: var(--azul); border-radius: 99px; padding: 0 .4rem; font-weight: 600; } }
    .texto { margin: .4rem 0 .5rem; }
    .respuesta { border-left: 3px solid var(--linea); padding: .2rem 0 .2rem .7rem; margin: .3rem 0; font-size: .9rem; p { margin: 0; } small { color: var(--gris); } }
    .responder { display: flex; gap: .4rem; margin-top: .5rem; }
    :host ::ng-deep .mencion { color: var(--azul); font-weight: 700; }
    .vacio { text-align: center; padding: 2rem 1rem; color: var(--gris); i { font-size: 1.8rem; } }`,
})
export class Mensajes {
  private api = inject(TableroService);
  private ui = inject(UiService);
  private auth = inject(AuthService);
  compacto = input(false);

  hilos = signal<Mensaje[]>([]);
  usuarios = signal<UsuarioPiramide[]>([]);
  filtroMencion = signal<string | null>(null);
  enviando = signal(false);
  texto = '';
  respuestas: Record<number, string> = {};
  yo = computed(() => this.auth.usuario()?.id);

  sugerencias = computed(() => {
    const f = this.filtroMencion();
    if (f === null) return [];
    return this.usuarios().filter((u) => u.activo && u.id !== this.yo() && (u.apodo.toLowerCase().startsWith(f) || u.nombreCompleto.toLowerCase().includes(f))).slice(0, 5);
  });

  constructor() {
    this.cargar();
    this.api.usuarios().subscribe({ next: (u) => this.usuarios.set(u), error: () => {} });
    const t = setInterval(() => this.cargar(), 6000); // nuevas respuestas sin recargar
    inject(DestroyRef).onDestroy(() => clearInterval(t));
  }

  cargar() { this.api.mensajes().subscribe({ next: (h) => this.hilos.set(h), error: () => {} }); }

  detectar(v: string) {
    const m = /@([A-Za-z0-9_.]*)$/.exec(v);
    this.filtroMencion.set(m ? m[1].toLowerCase() : null);
  }

  completar(u: UsuarioPiramide) {
    this.texto = this.texto.replace(/@([A-Za-z0-9_.]*)$/, '@' + u.apodo + ' ');
    this.filtroMencion.set(null);
  }

  enviar() {
    const t = this.texto.trim();
    if (!t) return;
    if (!/@[A-Za-z0-9_.]{3,}/.test(t)) { this.ui.advertencia('Falta a quién va dirigido', 'Menciona al menos a una persona con @apodo.'); return; }
    this.enviando.set(true);
    this.api.enviarMensaje(t).subscribe({
      next: () => { this.texto = ''; this.enviando.set(false); this.cargar(); },
      error: (e) => { this.enviando.set(false); this.ui.error('No se envió', mensajeError(e)); },
    });
  }

  responder(h: Mensaje) {
    const t = this.respuestas[h.id]?.trim();
    if (!t) return;
    this.api.enviarMensaje(t, h.id).subscribe({
      next: () => { this.respuestas[h.id] = ''; this.cargar(); },
      error: (e) => this.ui.error('No se envió', mensajeError(e)),
    });
  }

  /** Escapa el HTML y resalta las menciones. */
  resaltar(t: string) {
    const seguro = t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
    return seguro.replace(/@([A-Za-z0-9_.]{3,20})/g, '<span class="mencion">@$1</span>');
  }
}
