import { Component, inject, signal } from '@angular/core';
import { DatePipe, PercentPipe } from '@angular/common';
import { AsistenteService } from '../../services/asistente';
import { AuthService } from '../../services/auth';
import { mensajeError } from '../../services/ui';
import { Consulta, Resumen } from '../../models/models';

/** RN01: trazabilidad. Supervisor o superior ve todas las consultas; el operario solo las suyas. */
@Component({
  selector: 'app-historial',
  imports: [DatePipe, PercentPipe],
  template: `
    <div class="page-head">
      <div>
        <h1>{{ auth.esSupervisorOMas() ? 'Trazabilidad de consultas' : 'Mis consultas' }}</h1>
        <p>Cada pregunta queda registrada con su resultado, el registro usado y la fuente citada.</p>
      </div>
    </div>
    @if (resumen(); as r) {
      <div class="cifras">
        <div class="cifra"><span class="valor">{{ r.consultas }}</span><span class="etiqueta">Consultas</span></div>
        <div class="cifra"><span class="valor text-success">{{ r.respondidas }}</span><span class="etiqueta">Respondidas con fuente</span></div>
        <div class="cifra"><span class="valor" style="color: var(--ambar)">{{ r.derivadas }}</span><span class="etiqueta">Derivadas por falta de datos</span></div>
        <div class="cifra"><span class="valor text-danger">{{ r.criticas }}</span><span class="etiqueta">Decisiones críticas derivadas</span></div>
        <div class="cifra"><span class="valor">{{ r.derivacionesPendientes }}</span><span class="etiqueta">Derivaciones pendientes</span></div>
      </div>
    }
    @if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
    <div class="panel panel-flush tabla-scroll">
      <table class="tabla mb-0">
        <thead><tr><th>Fecha</th>@if (auth.esSupervisorOMas()) {<th>Usuario</th>}<th>Consulta</th><th>Intención</th><th>Resultado</th><th>Registro</th><th>Puntaje</th><th>Fuente</th><th title="Feedback de la persona">Útil</th></tr></thead>
        <tbody>
          @for (c of lista(); track c.id) {
            <tr>
              <td class="text-nowrap">{{ c.creadoEn | date: 'dd/MM HH:mm' }}</td>
              @if (auth.esSupervisorOMas()) { <td>{{ c.usuario }}<br><small class="text-secondary">{{ c.rol }}</small></td> }
              <td>{{ c.texto }}</td><td><small>{{ c.intencion }}</small></td>
              <td><span class="res" [attr.data-r]="c.resultado">{{ c.resultado }}</span></td>
              <td><small>{{ c.registro ?? '—' }}</small></td>
              <td>{{ c.puntaje !== null ? (c.puntaje | percent: '1.0-0') : '—' }}</td>
              <td><small>{{ c.fuente ?? '—' }}</small></td>
              <td class="text-center">{{ c.valoracion === 1 ? '👍' : c.valoracion === -1 ? '👎' : '—' }}</td>
            </tr>
          } @empty { <tr><td colspan="9" class="text-center text-secondary py-4">Aún no hay consultas</td></tr> }
        </tbody>
      </table>
    </div>`,
  styles: `
    .cifra .valor { display: block; }
    .res { font-size: .7rem; font-weight: 700; padding: .15rem .5rem; border-radius: 99px; background: #eef0f4; white-space: nowrap;
      &[data-r='RESPONDIDA'] { background: var(--verde-50); color: var(--verde); }
      &[data-r='DERIVADA'], &[data-r='SIN_RESPUESTA'] { background: #fff6e0; color: #8a5a00; }
      &[data-r='CRITICA'] { background: var(--rojo-50); color: var(--rojo); } }`,
})
export class Historial {
  private api = inject(AsistenteService);
  auth = inject(AuthService);
  lista = signal<Consulta[]>([]);
  resumen = signal<Resumen | null>(null);
  error = signal('');

  constructor() {
    this.api.historial().subscribe({ next: (l) => this.lista.set(l), error: (e) => this.error.set(mensajeError(e)) });
    if (this.auth.esSupervisorOMas()) this.api.resumen().subscribe({ next: (r) => this.resumen.set(r), error: () => {} });
  }
}
