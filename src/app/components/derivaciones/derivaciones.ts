import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AsistenteService } from '../../services/asistente';
import { UiService, mensajeError } from '../../services/ui';
import { Derivacion } from '../../models/models';

/** Bandeja de derivaciones (RF05, RN03): solo una persona cierra el caso y debe dejar comentario. */
@Component({
  selector: 'app-derivaciones',
  imports: [DatePipe, FormsModule],
  template: `
    <div class="page-head">
      <div><h1>Derivaciones</h1><p>Consultas que el asistente no respondió o que piden una decisión crítica. Atiéndelas y deja constancia.</p></div>
      <div class="btn-group" role="group" aria-label="Filtrar por estado">
        @for (f of filtros; track f.valor) {
          <button class="btn btn-sm" [class.btn-primary]="estado() === f.valor" [class.btn-light]="estado() !== f.valor" (click)="cambiar(f.valor)">{{ f.texto }}</button>
        }
      </div>
    </div>
    @if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
    <div class="lista">
      @for (d of lista(); track d.id) {
        <article class="caso" [class.critica]="d.critica" [class.atendida]="d.estado === 'ATENDIDA'">
          <header>
            <span class="num">#{{ d.id }}</span>
            @if (d.critica) { <span class="tag rojo"><i class="bi bi-shield-exclamation"></i>Crítica</span> }
            <span class="tag" [class.verde]="d.estado === 'ATENDIDA'" [class.ambar]="d.estado === 'PENDIENTE'">{{ d.estado === 'PENDIENTE' ? 'Pendiente' : 'Atendida' }}</span>
            <small class="ms-auto">{{ d.creadoEn | date: 'dd/MM HH:mm' }}</small>
          </header>
          <p class="consulta">“{{ d.consulta }}”</p>
          <p class="meta"><i class="bi bi-person"></i> {{ d.solicitante }} ({{ d.areaSolicitante }}) → <strong>{{ d.rolDestino }}</strong></p>
          <p class="meta"><i class="bi bi-info-circle"></i> {{ d.motivo }}</p>
          @if (d.estado === 'ATENDIDA') {
            <p class="respuesta"><i class="bi bi-chat-left-quote"></i> {{ d.comentario }} <small>— {{ d.atendidoPor }}, {{ d.atendidoEn | date: 'dd/MM HH:mm' }}</small></p>
            <p class="meta mt-2">
              <i class="bi" [class.bi-eye-fill]="d.vistoSolicitante" [class.bi-eye-slash]="!d.vistoSolicitante"></i> {{ d.vistoSolicitante ? 'El solicitante ya vio la respuesta' : 'Respuesta enviada, aún no vista' }}
              @if (d.compartida) { · <i class="bi bi-journal-bookmark"></i> Citable por el asistente }
            </p>
          } @else if (abierto() === d.id) {
            <form (ngSubmit)="atender(d)" class="atender">
              <textarea class="form-control" name="comentario" [(ngModel)]="comentario" rows="2" maxlength="500"
                        placeholder="Decisión o respuesta para {{ d.solicitante }} (obligatorio)" aria-label="Comentario"></textarea>
              @if (!d.critica) {
                <div class="form-check mt-2">
                  <input class="form-check-input" type="checkbox" id="compartir-{{ d.id }}" name="compartir" [(ngModel)]="compartir">
                  <label class="form-check-label small" for="compartir-{{ d.id }}">Guardar como respuesta para consultas parecidas (el asistente la citará con tu nombre y fecha)</label>
                </div>
              }
              <div class="d-flex gap-2 justify-content-end mt-2">
                <button type="button" class="btn btn-light btn-sm" (click)="abierto.set(null)">Cancelar</button>
                <button class="btn btn-primary btn-sm" [disabled]="!comentario.trim() || guardando()">Marcar como atendida</button>
              </div>
            </form>
          } @else {
            <button class="btn btn-outline-primary btn-sm" (click)="abrir(d)"><i class="bi bi-check2-square"></i> Atender</button>
          }
        </article>
      } @empty {
        <div class="vacio"><i class="bi bi-inbox"></i><p>No hay derivaciones {{ estado() === 'PENDIENTE' ? 'pendientes' : '' }}.</p></div>
      }
    </div>`,
  styles: `
    .lista { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 1rem; }
    .caso { background: #fff; border: 1px solid var(--linea); border-left: 4px solid var(--ambar); border-radius: .75rem; padding: 1rem;
      &.critica { border-left-color: var(--rojo); } &.atendida { border-left-color: var(--verde); }
      header { display: flex; gap: .5rem; align-items: center; margin-bottom: .5rem; small { color: var(--gris); } } }
    .num { font-weight: 800; color: var(--azul); }
    .tag { font-size: .7rem; font-weight: 700; padding: .15rem .55rem; border-radius: 99px; background: #eef0f4; display: inline-flex; gap: .25rem;
      &.rojo { background: var(--rojo-50); color: var(--rojo); } &.ambar { background: #fff6e0; color: #8a5a00; } &.verde { background: var(--verde-50); color: var(--verde); } }
    .consulta { font-weight: 600; margin: 0 0 .4rem; } .meta { font-size: .84rem; color: var(--gris); margin: 0 0 .25rem; }
    .respuesta { background: var(--verde-50); border-radius: .5rem; padding: .5rem .7rem; font-size: .88rem; margin: .6rem 0 0; small { color: var(--gris); } }
    .atender { margin-top: .6rem; } .caso > .btn { margin-top: .6rem; }
    .vacio { grid-column: 1 / -1; text-align: center; padding: 3rem; color: var(--gris); i { font-size: 2rem; } }`,
})
export class Derivaciones {
  private api = inject(AsistenteService);
  private ui = inject(UiService);
  filtros = [{ valor: 'PENDIENTE', texto: 'Pendientes' }, { valor: 'ATENDIDA', texto: 'Atendidas' }, { valor: '', texto: 'Todas' }];
  estado = signal('PENDIENTE');
  lista = signal<Derivacion[]>([]);
  abierto = signal<number | null>(null);
  guardando = signal(false);
  error = signal('');
  comentario = '';
  compartir = true;

  constructor() { this.cargar(); }

  cambiar(e: string) { this.estado.set(e); this.cargar(); }

  cargar() {
    this.api.derivaciones(this.estado()).subscribe({ next: (l) => this.lista.set(l), error: (e) => this.error.set(mensajeError(e)) });
  }

  abrir(d: Derivacion) { this.abierto.set(d.id); this.comentario = ''; this.compartir = !d.critica; }

  atender(d: Derivacion) {
    if (!this.comentario.trim()) return;
    this.guardando.set(true);
    this.api.atender(d.id, this.comentario.trim(), !d.critica && this.compartir).subscribe({
      next: () => { this.ui.exito('Derivación atendida', `${d.solicitante} verá tu respuesta en su asistente`); this.abierto.set(null); this.guardando.set(false); this.cargar(); },
      error: (e) => { this.ui.error('No se pudo atender', mensajeError(e)); this.guardando.set(false); },
    });
  }
}
