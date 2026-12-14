import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { GestionService } from '../../services/gestion';
import { mensajeError } from '../../services/ui';
import { Dashboard } from '../../models/models';

/** Panel de planeamiento: dónde están los pedidos, cuáles se atrasan y qué no supo responder el asistente. */
@Component({
  selector: 'app-panel',
  imports: [DatePipe, RouterLink],
  template: `
    <div class="page-head">
      <div><h1>Panel de planeamiento</h1><p>Pedidos por etapa, atrasos y calidad de las respuestas del asistente, para decidir a tiempo.</p></div>
      <button class="btn btn-outline-primary" (click)="cargar()" [disabled]="cargando()"><i class="bi bi-arrow-clockwise"></i> Actualizar</button>
    </div>
    @if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
    @if (cargando() && !d()) { <div class="cargando"><span class="spinner-border spinner-border-sm"></span> Cargando panel…</div> }
    @if (d(); as d) {
      <div class="cifras">
        <div class="cifra"><span class="valor">{{ d.pedidos }}</span><span class="etiqueta">Pedidos activos y cerrados</span></div>
        <div class="cifra"><span class="valor text-danger">{{ d.atrasados.length }}</span><span class="etiqueta">Atrasados</span></div>
        <div class="cifra"><span class="valor" style="color: var(--ambar)">{{ d.porVencer.length }}</span><span class="etiqueta">Vencen en 7 días</span></div>
        <div class="cifra"><span class="valor">{{ d.sinRespuesta }}</span><span class="etiqueta">Consultas sin respuesta</span>
          <span class="detalle">{{ d.derivacionesPendientes }} derivaciones pendientes</span></div>
        <div class="cifra"><span class="valor text-success">{{ utilidad() }}</span><span class="etiqueta">Respuestas útiles</span>
          <span class="detalle">👍 {{ d.utiles }} · 👎 {{ d.noUtiles }}</span></div>
      </div>

      <div class="grid">
        <section class="panel">
          <h2>Pedidos por etapa actual</h2>
          <div class="barras" role="list">
            @for (e of etapas(); track e.nombre) {
              <div class="barra" role="listitem">
                <span class="nombre">{{ e.nombre }}</span>
                <span class="pista"><span class="relleno" [style.width.%]="e.pct"></span></span>
                <span class="n">{{ e.n }}</span>
              </div>
            }
          </div>
          <div class="estados">
            @for (s of estados(); track s.nombre) {
              <span class="estado" [attr.data-estado]="s.nombre">{{ s.nombre.replace('_', ' ') }} <strong>{{ s.n }}</strong></span>
            }
          </div>
        </section>

        <section class="panel">
          <h2>Atrasados y por vencer</h2>
          <table class="tabla mb-0">
            <thead><tr><th>Pedido</th><th>Etapa</th><th>Entrega</th><th>Avance</th></tr></thead>
            <tbody>
              @for (p of d.atrasados; track p.codigo) {
                <tr class="atrasado"><td class="codigo">{{ p.codigo }}<div class="sub">{{ p.cliente }}</div></td><td>{{ p.etapaActual }}</td>
                  <td>{{ p.fechaEntrega | date: 'dd/MM' }} <i class="bi bi-exclamation-circle-fill text-danger" title="Atrasado"></i></td><td>{{ p.avancePct }}%</td></tr>
              }
              @for (p of d.porVencer; track p.codigo) {
                <tr><td class="codigo">{{ p.codigo }}<div class="sub">{{ p.cliente }}</div></td><td>{{ p.etapaActual }}</td>
                  <td>{{ p.fechaEntrega | date: 'dd/MM' }}</td><td>{{ p.avancePct }}%</td></tr>
              }
              @if (!d.atrasados.length && !d.porVencer.length) { <tr><td colspan="4" class="vacio">Sin pedidos en riesgo 🎉</td></tr> }
            </tbody>
          </table>
        </section>

        <section class="panel">
          <h2>Lo que el asistente no supo responder</h2>
          <p class="sub">Pistas de qué procedimiento o responsable falta cargar en <a routerLink="/app/gestion">Gestión de datos</a>.</p>
          <ul class="consultas">
            @for (c of d.ultimasSinRespuesta; track c.id) { <li>“{{ c.texto }}” <span class="sub">{{ c.usuario }} · {{ c.creadoEn | date: 'dd/MM HH:mm' }}</span></li> }
            @empty { <li class="sub">Nada pendiente.</li> }
          </ul>
        </section>

        <section class="panel">
          <h2>Respuestas marcadas como no útiles</h2>
          <ul class="consultas">
            @for (c of d.ultimasNoUtiles; track c.id) { <li>“{{ c.texto }}” <span class="sub">{{ c.registro ?? c.resultado }} · {{ c.usuario }}</span></li> }
            @empty { <li class="sub">Ninguna por ahora.</li> }
          </ul>
        </section>
      </div>
    }`,
  styles: `
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; .panel + .panel { margin-top: 0; } }
    h2 { font-size: 1.05rem; margin-bottom: .8rem; }
    .cargando { padding: 2rem; text-align: center; color: var(--gris); }
    .barra { display: grid; grid-template-columns: 7rem 1fr 2rem; gap: .6rem; align-items: center; padding: .22rem 0; font-size: .88rem; }
    .pista { height: 12px; background: #eef0f5; border-radius: 99px; overflow: hidden; }
    .relleno { display: block; height: 100%; background: var(--azul); border-radius: 99px; min-width: 2px; }
    .n { text-align: right; font-variant-numeric: tabular-nums; font-weight: 600; }
    .estados { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: 1rem; }
    .estado { font-size: .78rem; padding: .2rem .6rem; border-radius: 99px; background: var(--azul-50); color: var(--azul);
      &[data-estado='RETRASADO'] { background: var(--rojo-50); color: var(--rojo); } &[data-estado='TERMINADO'] { background: var(--verde-50); color: var(--verde); }
      &[data-estado='PENDIENTE'] { background: #f1f2f5; color: var(--gris); } }
    .tabla { width: 100%; font-size: .88rem; } tr.atrasado td { background: var(--rojo-50); }
    .sub { font-size: .78rem; color: var(--gris); }
    .vacio { text-align: center; color: var(--gris); padding: 1.5rem !important; }
    .consultas { list-style: none; padding: 0; margin: 0; li { padding: .45rem 0; border-bottom: 1px solid var(--linea); font-size: .9rem; } li:last-child { border: 0; } }
    @media (max-width: 991.98px) { .grid { grid-template-columns: 1fr; } }`,
})
export class Panel {
  private api = inject(GestionService);
  d = signal<Dashboard | null>(null);
  cargando = signal(false);
  error = signal('');

  etapas = computed(() => {
    const e = this.d()?.porEtapa ?? {};
    const max = Math.max(1, ...Object.values(e));
    return Object.entries(e).map(([nombre, n]) => ({ nombre, n, pct: (n / max) * 100 }));
  });
  estados = computed(() => Object.entries(this.d()?.porEstado ?? {}).map(([nombre, n]) => ({ nombre, n })));
  utilidad = computed(() => {
    const d = this.d(); if (!d || d.utiles + d.noUtiles === 0) return '—';
    return Math.round((d.utiles / (d.utiles + d.noUtiles)) * 100) + '%';
  });

  constructor() { this.cargar(); }

  cargar() {
    this.cargando.set(true);
    this.error.set('');
    this.api.dashboard().subscribe({
      next: (d) => { this.d.set(d); this.cargando.set(false); },
      error: (e) => { this.error.set(mensajeError(e)); this.cargando.set(false); },
    });
  }
}
