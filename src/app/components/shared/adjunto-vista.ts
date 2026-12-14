import { Component, OnDestroy, inject, input, signal, effect } from '@angular/core';
import { TableroService } from '../../services/tablero';
import { Adjunto } from '../../models/models';

/** Muestra una imagen o video: si esta en Cloudinary usa su URL; si esta en el servidor se descarga con el token y se pinta como objectURL. */
@Component({
  selector: 'app-adjunto-vista',
  template: `
    @if (url(); as u) {
      @if (adjunto().tipo === 'VIDEO') { <video [src]="u" controls preload="metadata"></video> }
      @else { <img [src]="u" [alt]="adjunto().nombre"> }
    } @else { <div class="cargando"><span class="spinner-border spinner-border-sm"></span></div> }`,
  styles: `:host { display: block; } img, video { width: 100%; height: 130px; object-fit: cover; border-radius: .5rem; background: #000; display: block; }
    .cargando { height: 130px; display: grid; place-items: center; background: #f3f4f7; border-radius: .5rem; }`,
})
export class AdjuntoVista implements OnDestroy {
  private api = inject(TableroService);
  adjunto = input.required<Adjunto>();
  url = signal<string | null>(null);

  constructor() {
    effect(() => {
      const { id, url } = this.adjunto();
      if (url) { this.liberar(); this.url.set(url); return; }
      this.api.archivo(id).subscribe({ next: (b) => { this.liberar(); this.url.set(URL.createObjectURL(b)); }, error: () => {} });
    });
  }

  private liberar() { const u = this.url(); if (u?.startsWith('blob:')) URL.revokeObjectURL(u); }
  ngOnDestroy() { this.liberar(); }
}
