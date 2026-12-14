import { Component, input } from '@angular/core';
import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Pedido } from '../../models/models';

/** RF02: estado, ubicación, avance y línea de tiempo por etapa. */
@Component({
  selector: 'app-pedido-detalle',
  imports: [DatePipe, DecimalPipe, CurrencyPipe],
  template: `
    @let p = pedido();
    <div class="cab">
      <div>
        <span class="codigo">{{ p.codigo }}</span>
        <h3>{{ p.producto }}</h3>
        <p class="meta">{{ p.cantidad | number }} prendas · entrega {{ p.fechaEntrega | date: 'dd/MM/yyyy' }}</p>
      </div>
      <span class="estado-pedido" [attr.data-estado]="p.estado">{{ estados[p.estado] }}</span>
    </div>
    <div class="avance">
      <div class="d-flex justify-content-between small fw-semibold mb-1">
        <span><i class="bi bi-geo-alt-fill"></i> {{ p.ubicacion }}</span><span>{{ p.avancePct }}%</span>
      </div>
      <div class="progress" role="progressbar" [attr.aria-valuenow]="p.avancePct" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-bar" [class.bg-danger]="p.estado === 'RETRASADO'" [class.bg-success]="p.estado === 'TERMINADO'" [style.width.%]="p.avancePct"></div>
      </div>
    </div>
    <ol class="etapas">
      @for (e of p.etapas; track e.orden) {
        <li [attr.data-estado]="e.estado">
          <span class="punto">
            @if (e.estado === 'COMPLETADA') { <i class="bi bi-check-lg"></i> } @else { {{ e.orden }} }
          </span>
          <span class="nombre">{{ e.etapa }}</span>
          <small>{{ e.estado === 'EN_CURSO' ? e.avancePct + '%' : e.estado === 'COMPLETADA' ? 'Lista' : 'Pendiente' }}</small>
        </li>
      }
    </ol>
    @if (p.datosComercialesOcultos) {
      <p class="oculto"><i class="bi bi-eye-slash"></i> Cliente y monto ocultos para tu perfil.</p>
    } @else {
      <p class="comercial"><i class="bi bi-briefcase"></i> {{ p.cliente }} · {{ p.montoUsd | currency: 'USD' }}</p>
    }`,
  styles: `
    :host { display: block; padding: .9rem; }
    .cab { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; }
    h3 { font-size: 1.05rem; margin: .1rem 0; } .meta { color: var(--gris); font-size: .85rem; margin: 0; }
    .codigo { font-weight: 800; color: var(--azul); font-size: .85rem; letter-spacing: .02em; }
    .estado-pedido { font-size: .75rem; font-weight: 700; padding: .25rem .6rem; border-radius: 99px; white-space: nowrap; background: var(--azul-50); color: var(--azul);
      &[data-estado='RETRASADO'] { background: var(--rojo-50); color: var(--rojo); }
      &[data-estado='TERMINADO'] { background: var(--verde-50); color: var(--verde); }
      &[data-estado='PENDIENTE'] { background: #f1f1f4; color: var(--gris); } }
    .avance { margin: .9rem 0; } .progress { height: .6rem; }
    .etapas { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(6, 1fr); gap: .25rem; position: relative; }
    .etapas li { display: flex; flex-direction: column; align-items: center; text-align: center; gap: .2rem; position: relative; }
    .etapas li:not(:last-child)::after { content: ''; position: absolute; top: 14px; left: calc(50% + 16px); right: calc(-50% + 16px); height: 2px; background: var(--linea); }
    .etapas li[data-estado='COMPLETADA']:not(:last-child)::after { background: var(--verde); }
    .punto { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; font-size: .8rem; font-weight: 700; background: #eef0f4; color: var(--gris); }
    [data-estado='COMPLETADA'] .punto { background: var(--verde); color: #fff; }
    [data-estado='EN_CURSO'] .punto { background: var(--rojo); color: #fff; box-shadow: 0 0 0 4px rgba(194,65,12,.18); }
    .nombre { font-size: .74rem; font-weight: 600; } small { font-size: .68rem; color: var(--gris); }
    .oculto, .comercial { margin: .8rem 0 0; font-size: .8rem; color: var(--gris); }
    @media (max-width: 575.98px) { .etapas { grid-template-columns: repeat(3, 1fr); row-gap: .8rem; } .etapas li::after { display: none; } }`,
})
export class PedidoDetalle {
  pedido = input.required<Pedido>();
  estados: Record<string, string> = { PENDIENTE: 'Pendiente', EN_PROCESO: 'En proceso', RETRASADO: 'Retrasado', TERMINADO: 'Terminado' };
}
