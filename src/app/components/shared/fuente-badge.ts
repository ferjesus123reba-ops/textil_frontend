import { Component, input } from '@angular/core';
import { DatePipe, PercentPipe } from '@angular/common';
import { Fuente } from '../../models/models';

/** RF04: fuente, versión y fecha de la información, más el nivel de confianza. */
@Component({
  selector: 'app-fuente-badge',
  imports: [DatePipe, PercentPipe],
  template: `
    <div class="fuente">
      <i class="bi bi-patch-check-fill"></i>
      <span><strong>Fuente:</strong> {{ fuente().nombre }}</span>
      <span class="sep">·</span><span>v{{ fuente().version }}</span>
      <span class="sep">·</span><span>vigente desde {{ fuente().fechaVigencia | date: 'dd/MM/yyyy' }}</span>
      @if (confianza() !== null && confianza() !== undefined) {
        <span class="sep">·</span><span>confianza {{ confianza() | percent: '1.0-0' }}</span>
      }
    </div>`,
  styles: `.fuente { display: flex; flex-wrap: wrap; gap: .1rem .4rem; align-items: center; font-size: .78rem; color: #3d5a3f;
    background: var(--verde-50); border-top: 1px solid #cfe7da; padding: .45rem .9rem; }
    i { color: var(--verde); } .sep { opacity: .5; }`,
})
export class FuenteBadge {
  fuente = input.required<Fuente>();
  confianza = input<number | null>(null);
}
