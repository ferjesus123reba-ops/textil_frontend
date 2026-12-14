import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AsistenteService } from '../../services/asistente';
import { mensajeError } from '../../services/ui';
import { Pedido } from '../../models/models';
import { PedidoDetalle } from '../shared/pedido-detalle';
import { FuenteBadge } from '../shared/fuente-badge';

/** Consulta directa de pedidos (RF02) con filtro y detalle. */
@Component({
  selector: 'app-pedidos',
  imports: [DatePipe, FormsModule, PedidoDetalle, FuenteBadge],
  template: `
    <div class="page-head">
      <div><h1>Pedidos</h1><p>Ubicación y avance de cada pedido según el sistema de producción simulado.</p></div>
      <div class="busqueda"><i class="bi bi-search"></i>
        <input class="form-control" placeholder="Buscar código o producto" [ngModel]="filtro()" (ngModelChange)="filtro.set($event)" aria-label="Buscar pedido">
      </div>
    </div>
    @if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
    <div class="md">
      <div class="panel panel-flush">
        <table class="tabla mb-0">
          <thead><tr><th>Código</th><th>Producto</th><th>Entrega</th><th>Avance</th></tr></thead>
          <tbody>
            @for (p of filtrados(); track p.codigo) {
              <tr (click)="sel.set(p)" [class.sel]="sel()?.codigo === p.codigo" tabindex="0" (keydown.enter)="sel.set(p)">
                <td class="codigo">{{ p.codigo }}</td><td>{{ p.producto }}</td><td>{{ p.fechaEntrega | date: 'dd/MM' }}</td>
                <td><span class="mini" [attr.data-estado]="p.estado"><span [style.width.%]="p.avancePct"></span></span> {{ p.avancePct }}%</td>
              </tr>
            } @empty { <tr><td colspan="4" class="text-center text-secondary py-4">Sin pedidos para mostrar</td></tr> }
          </tbody>
        </table>
      </div>
      <div class="panel panel-flush detalle">
        @if (sel(); as p) {
          <app-pedido-detalle [pedido]="p" />
          <app-fuente-badge [fuente]="p.fuente" />
        } @else {
          <div class="vacio-detalle"><i class="bi bi-box-seam"></i><p>Elige un pedido para ver su avance por etapa.</p></div>
        }
      </div>
    </div>`,
  styles: `
    .busqueda { position: relative; min-width: 260px; i { position: absolute; left: .8rem; top: 50%; transform: translateY(-50%); color: var(--gris); } input { padding-left: 2.2rem; } }
    .md { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 1rem; align-items: start; }
    .tabla { width: 100%; } tr { cursor: pointer; } tr.sel td { background: var(--azul-50) !important; }
    .mini { display: inline-block; width: 70px; height: 6px; background: #e8ebf1; border-radius: 9px; vertical-align: middle; overflow: hidden;
      span { display: block; height: 100%; background: var(--azul); } &[data-estado='RETRASADO'] span { background: var(--rojo); } &[data-estado='TERMINADO'] span { background: var(--verde); } }
    .detalle { position: sticky; top: 4.5rem; }
    .vacio-detalle { text-align: center; padding: 3rem 1rem; color: var(--gris); i { font-size: 2rem; } }
    @media (max-width: 991.98px) { .md { grid-template-columns: 1fr; } .detalle { position: static; } }`,
})
export class Pedidos {
  private api = inject(AsistenteService);
  pedidos = signal<Pedido[]>([]);
  sel = signal<Pedido | null>(null);
  filtro = signal('');
  error = signal('');
  filtrados = computed(() => {
    const f = this.filtro().trim().toLowerCase();
    return this.pedidos().filter((p) => !f || p.codigo.toLowerCase().includes(f) || p.producto.toLowerCase().includes(f));
  });

  constructor() {
    this.api.pedidos().subscribe({ next: (p) => this.pedidos.set(p), error: (e) => this.error.set(mensajeError(e)) });
  }
}
