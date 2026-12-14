import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AsistenteService } from '../../services/asistente';
import { AvisosService } from '../../services/avisos';
import { mensajeError } from '../../services/ui';
import { Derivacion } from '../../models/models';

/** Consultas propias que el asistente derivó a una persona (RF05): estado y respuesta del responsable. */
@Component({
  selector: 'app-mis-derivaciones',
  imports: [DatePipe, RouterLink],
  template: `
    <div class="page-head">
      <div><h1>Mis consultas derivadas</h1><p>Preguntas que el asistente pasó a un responsable. Aquí ves su estado y la respuesta cuando la den.</p></div>
      <button class="btn btn-light btn-sm" (click)="cargar()"><i class="bi bi-arrow-clockwise"></i> Actualizar</button>
    </div>
    @if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
    <div class="lista">
      @for (d of lista(); track d.id) {
        <article class="caso" [class.critica]="d.critica" [class.atendida]="d.estado === 'ATENDIDA'">
          <header>
            <span class="num">#{{ d.id }}</span>
            @if (nuevas.has(d.id)) { <span class="tag azul"><i class="bi bi-bell-fill"></i>Nueva respuesta</span> }
            @if (d.critica) { <span class="tag rojo"><i class="bi bi-shield-exclamation"></i>Crítica</span> }
            <span class="tag" [class.verde]="d.estado === 'ATENDIDA'" [class.ambar]="d.estado === 'PENDIENTE'">{{ d.estado === 'PENDIENTE' ? 'Esperando respuesta' : 'Respondida' }}</span>
            <small class="ms-auto">{{ d.creadoEn | date: 'dd/MM HH:mm' }}</small>
          </header>
          <p class="consulta">“{{ d.consulta }}”</p>
          <p class="meta"><i class="bi bi-send"></i> Derivada a <strong>{{ d.rolDestino }}</strong></p>
          @if (d.estado === 'ATENDIDA') {
            <p class="respuesta"><i class="bi bi-chat-left-quote"></i> {{ d.comentario }} <small>— {{ d.atendidoPor }}, {{ d.atendidoEn | date: 'dd/MM HH:mm' }}</small></p>
          } @else {
            <p class="meta"><i class="bi bi-hourglass-split"></i> Te avisaremos aquí y en el asistente cuando responda.</p>
          }
        </article>
      } @empty {
        <div class="vacio"><i class="bi bi-inbox"></i><p>No tienes consultas derivadas.</p>
          <a routerLink="/app/asistente" class="btn btn-primary btn-sm">Ir al asistente</a></div>
      }
    </div>`,
  styles: `
    .lista { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 1rem; }
    .caso { background: #fff; border: 1px solid var(--linea); border-left: 4px solid var(--ambar); border-radius: .75rem; padding: 1rem;
      &.critica { border-left-color: var(--rojo); } &.atendida { border-left-color: var(--verde); }
      header { display: flex; gap: .5rem; align-items: center; margin-bottom: .5rem; flex-wrap: wrap; small { color: var(--gris); } } }
    .num { font-weight: 800; color: var(--azul); }
    .tag { font-size: .7rem; font-weight: 700; padding: .15rem .55rem; border-radius: 99px; background: #eef0f4; display: inline-flex; gap: .25rem;
      &.rojo { background: var(--rojo-50); color: var(--rojo); } &.ambar { background: #fff6e0; color: #8a5a00; }
      &.verde { background: var(--verde-50); color: var(--verde); } &.azul { background: var(--azul-50); color: var(--azul); } }
    .consulta { font-weight: 600; margin: 0 0 .4rem; } .meta { font-size: .84rem; color: var(--gris); margin: 0 0 .25rem; }
    .respuesta { background: var(--verde-50); border-radius: .5rem; padding: .5rem .7rem; font-size: .9rem; font-weight: 600; margin: .6rem 0 0;
      small { color: var(--gris); font-weight: 400; } }
    .vacio { grid-column: 1 / -1; text-align: center; padding: 3rem; color: var(--gris); i { font-size: 2rem; } }`,
})
export class MisDerivaciones {
  private api = inject(AsistenteService);
  private avisos = inject(AvisosService);
  lista = signal<Derivacion[]>([]);
  error = signal('');
  /** Respuestas que aún no había visto al abrir la pantalla. */
  nuevas = new Set<number>();

  constructor() { this.cargar(); }

  cargar() {
    this.api.misDerivaciones().subscribe({
      next: (l) => {
        l.filter((d) => d.estado === 'ATENDIDA' && !d.vistoSolicitante).forEach((d) => this.nuevas.add(d.id));
        this.lista.set(l);
        if (this.nuevas.size) this.api.marcarVistas().subscribe({ next: () => this.avisos.nuevas.set([]), error: () => {} });
      },
      error: (e) => this.error.set(mensajeError(e)),
    });
  }
}
