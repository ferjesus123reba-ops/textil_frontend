import { Component, HostListener, inject } from '@angular/core';
import { UiService } from '../../services/ui';

/** Toasts + modal de confirmación global (igual que en Maxymus). */
@Component({
  selector: 'app-ui',
  templateUrl: './ui.html',
  styleUrl: './ui.scss',
})
export class Ui {
  ui = inject(UiService);

  icono(tipo: string): string {
    switch (tipo) {
      case 'exito': return 'bi-check-circle-fill';
      case 'error': return 'bi-x-circle-fill';
      case 'advertencia': return 'bi-exclamation-triangle-fill';
      default: return 'bi-info-circle-fill';
    }
  }

  @HostListener('document:keydown.escape')
  escape() {
    this.ui.confirmacion()?.resolver(false);
  }
}
