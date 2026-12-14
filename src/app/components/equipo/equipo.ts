import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TableroService } from '../../services/tablero';
import { AuthService } from '../../services/auth';
import { UiService, mensajeError } from '../../services/ui';
import { UsuarioPiramide } from '../../models/models';

interface Nodo extends UsuarioPiramide { x: number; y: number; }

const NIVELES = ['Gerencia', 'Planeamiento', 'Supervisor', 'Operario'];

/**
 * Usuarios dispersos que se pueden agrupar en una pirámide: cada piso es un nivel de acceso.
 * Arriba (nivel 1) ve más; abajo (nivel 4) ve menos.
 */
@Component({
  selector: 'app-equipo',
  template: `
    <div class="page-head">
      <div><h1>Equipo y niveles de acceso</h1>
        <p>Cada persona ocupa un piso de la pirámide según su rol. Desde un piso se ven los tableros de los pisos de abajo.</p></div>
      <button class="btn btn-primary btn-icon" (click)="piramide.set(!piramide())">
        <i class="bi" [class.bi-triangle]="!piramide()" [class.bi-shuffle]="piramide()"></i>{{ piramide() ? 'Ver dispersos' : 'Agrupar en pirámide' }}
      </button>
    </div>
    @if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
    <div class="lienzo" [class.modo-piramide]="piramide()">
      <div class="triangulo" aria-hidden="true">
        @for (n of niveles; track n; let i = $index) { <div class="piso" [style.top.%]="i * 25"><span>N{{ i + 1 }} · {{ n }}</span></div> }
      </div>
      @for (u of nodos(); track u.id) {
        <button class="persona" [attr.data-nivel]="u.nivel" [class.inactivo]="!u.activo" [class.yo]="u.id === auth.usuario()?.id"
                [style.left.%]="u.x" [style.top.%]="u.y" (click)="abrir(u)"
                [title]="u.nombreCompleto + ' · ' + u.rolNombre + (u.activo ? '' : ' (pendiente de aprobación)')">
          <span class="avatar">{{ iniciales(u.nombreCompleto) }}</span>
          <span class="nombre">&#64;{{ u.apodo }}</span>
          @if (!u.activo) { <span class="pend">Pendiente</span> }
        </button>
      }
    </div>
    @if (pendientes().length && auth.nivel() === 1) {
      <div class="panel mt-3">
        <h2>Cuentas por aprobar</h2>
        @for (u of pendientes(); track u.id) {
          <div class="d-flex align-items-center gap-2 py-1">
            <span class="flex-grow-1"><strong>{{ u.nombreCompleto }}</strong> · {{ u.rolNombre }} (nivel {{ u.nivel }}) · {{ u.area }}</span>
            <button class="btn btn-sm btn-success" (click)="aprobar(u)">Aprobar</button>
          </div>
        }
      </div>
    }
    @if (sel(); as u) {
      <div class="panel mt-3 d-flex align-items-center gap-3 flex-wrap">
        <span class="avatar grande" [attr.data-nivel]="u.nivel">{{ iniciales(u.nombreCompleto) }}</span>
        <div class="flex-grow-1"><strong>{{ u.nombreCompleto }}</strong> &#64;{{ u.apodo }}<br>
          <small class="text-secondary">{{ u.rolNombre }} · nivel {{ u.nivel }} · {{ u.area }} · {{ u.burbujas }} burbuja(s)</small></div>
        @if (puedeVer(u)) {
          <button class="btn btn-outline-primary btn-sm" (click)="verTablero(u)"><i class="bi bi-bullseye"></i> Ver su tablero</button>
        } @else {
          <small class="text-secondary"><i class="bi bi-lock"></i> Su tablero está por encima de tu nivel</small>
        }
      </div>
    }`,
  styles: `
    .lienzo { position: relative; height: 520px; background: #fff; border: 1px solid var(--linea); border-radius: .75rem; overflow: hidden; }
    .triangulo { position: absolute; inset: 4% 6% 2%; clip-path: polygon(50% 0, 100% 100%, 0 100%); opacity: 0; transition: opacity .5s var(--ease); }
    .modo-piramide .triangulo { opacity: 1; }
    .piso { position: absolute; left: 0; right: 0; height: 25%; border-bottom: 2px solid #fff;
      span { position: absolute; left: 50%; bottom: .3rem; transform: translateX(-50%); font-size: .7rem; font-weight: 700; color: rgba(255,255,255,.85); white-space: nowrap; } }
    .piso:nth-child(1) { background: #7c3aed; } .piso:nth-child(2) { background: var(--rojo); }
    .piso:nth-child(3) { background: var(--ambar); } .piso:nth-child(4) { background: var(--verde); }
    .persona { position: absolute; transform: translate(-50%, -50%); border: 0; background: none; display: flex; flex-direction: column; align-items: center; gap: .15rem;
      transition: left .7s var(--ease), top .7s var(--ease); z-index: 2; }
    .avatar { width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; font-weight: 800; color: #fff; background: var(--azul);
      border: 3px solid #fff; box-shadow: 0 2px 8px rgba(20,36,74,.25); }
    .avatar.grande { width: 52px; height: 52px; }
    [data-nivel='1'] .avatar, .avatar[data-nivel='1'] { background: #7c3aed; } [data-nivel='2'] .avatar, .avatar[data-nivel='2'] { background: var(--rojo); }
    [data-nivel='3'] .avatar, .avatar[data-nivel='3'] { background: var(--ambar); } [data-nivel='4'] .avatar, .avatar[data-nivel='4'] { background: var(--verde); }
    .nombre { font-size: .72rem; font-weight: 700; background: #fff; padding: 0 .4rem; border-radius: 99px; }
    .yo .avatar { outline: 3px solid var(--azul); outline-offset: 2px; }
    .inactivo { opacity: .55; } .pend { font-size: .62rem; background: #fff6e0; color: #8a5a00; padding: 0 .35rem; border-radius: 99px; }`,
})
export class Equipo {
  private api = inject(TableroService);
  private ui = inject(UiService);
  private router = inject(Router);
  auth = inject(AuthService);

  niveles = NIVELES;
  usuarios = signal<UsuarioPiramide[]>([]);
  piramide = signal(false);
  sel = signal<UsuarioPiramide | null>(null);
  error = signal('');
  pendientes = computed(() => this.usuarios().filter((u) => !u.activo));

  nodos = computed<Nodo[]>(() => {
    const lista = this.usuarios();
    if (!this.piramide()) {
      // Dispersos: posición pseudoaleatoria estable según el id
      return lista.map((u) => ({ ...u, x: 8 + ((u.id * 37) % 84), y: 12 + ((u.id * 53) % 76) }));
    }
    const porNivel = new Map<number, UsuarioPiramide[]>();
    lista.forEach((u) => porNivel.set(u.nivel, [...(porNivel.get(u.nivel) ?? []), u]));
    return lista.map((u) => {
      const fila = porNivel.get(u.nivel)!;
      const i = fila.indexOf(u);
      const ancho = 15 * u.nivel - 5; // el piso se ensancha hacia la base
      const x = fila.length === 1 ? 50 : 50 - ancho / 2 + (ancho * i) / (fila.length - 1);
      return { ...u, x, y: 4 + (u.nivel - 1) * 23.5 + 13 };
    });
  });

  constructor() { this.cargar(); }

  cargar() { this.api.usuarios().subscribe({ next: (u) => this.usuarios.set(u), error: (e) => this.error.set(mensajeError(e)) }); }

  iniciales(n: string) { return n.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase(); }

  puedeVer(u: UsuarioPiramide) { return u.activo && (u.id === this.auth.usuario()?.id || u.nivel > this.auth.nivel()); }

  abrir(u: UsuarioPiramide) { this.sel.set(u); }

  verTablero(u: UsuarioPiramide) { this.router.navigate(['/app/tablero'], { queryParams: { usuario: u.id } }); }

  aprobar(u: UsuarioPiramide) {
    this.api.aprobar(u.id).subscribe({
      next: () => { this.ui.exito('Cuenta aprobada', u.nombreCompleto + ' ya puede ingresar'); this.cargar(); },
      error: (e) => this.ui.error('No se pudo aprobar', mensajeError(e)),
    });
  }
}
