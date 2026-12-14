import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';
import { UiService, mensajeError } from '../../services/ui';
import { Registro, Rol } from '../../models/models';

/** Registro en 3 etapas: 1) nombres, apellidos y apodo; 2) correo y celular; 3) rol (nivel en la pirámide) y clave. */
@Component({
  selector: 'app-registro',
  imports: [FormsModule, RouterLink],
  templateUrl: './registro.html',
  styleUrl: '../login/login.scss',
  styles: `
    .pasos { display: flex; gap: .4rem; margin: 0 0 1.5rem; padding: 0; list-style: none; }
    .pasos li { flex: 1; font-size: .75rem; font-weight: 600; color: var(--gris); border-top: 4px solid var(--linea); padding-top: .4rem; }
    .pasos li.hecho { border-color: var(--verde); color: var(--verde); } .pasos li.actual { border-color: var(--azul); color: var(--azul); }
    .roles { display: grid; gap: .5rem; }
    .rol { display: flex; align-items: center; gap: .75rem; border: 1px solid var(--linea); border-radius: .6rem; padding: .6rem .8rem; cursor: pointer; background: #fff; text-align: left;
      &.sel { border-color: var(--azul); background: var(--azul-50); box-shadow: 0 0 0 2px rgba(36,64,122,.15); }
      .tri { width: 34px; text-align: center; font-weight: 800; color: var(--azul); } small { display: block; color: var(--gris); } }
    .invalido { color: var(--rojo); font-size: .8rem; margin-top: .25rem; }`,
})
export class RegistroPage {
  private auth = inject(AuthService);
  private ui = inject(UiService);
  private router = inject(Router);

  paso = signal(1);
  roles = signal<Rol[]>([]);
  enviando = signal(false);
  error = signal('');
  intento = signal(false);
  anio = new Date().getFullYear();
  d: Registro = { nombres: '', apellidos: '', apodo: '', email: '', celular: '', rolId: null, area: '', password: '', confirmar: '' };

  etapas = ['Datos personales', 'Contacto', 'Rol y acceso'];
  areas = ['Tejeduría', 'Tintorería', 'Corte', 'Costura', 'Acabados', 'Empaque', 'Planeamiento', 'Gerencia'];

  constructor() {
    this.auth.roles().subscribe({ next: (r) => this.roles.set([...r].sort((a, b) => b.nivel - a.nivel)), error: (e) => this.error.set(mensajeError(e)) });
  }

  rolElegido = computed(() => this.roles().find((r) => r.id === this.d.rolId));

  /** El @ lo pone el sistema: se quita (también si lo pegan) junto con espacios y símbolos no permitidos. */
  limpiarApodo(el: HTMLInputElement) {
    const limpio = el.value.replace(/[^a-zA-Z0-9_.]/g, '').slice(0, 20);
    if (limpio !== el.value) el.value = limpio;
    this.d.apodo = limpio;
  }

  // ---- validaciones por etapa (las mismas reglas que el backend) ----
  e = {
    nombres: () => (/^[\p{L} '.-]{2,60}$/u.test(this.d.nombres.trim()) ? '' : 'Ingresa tus nombres (solo letras)'),
    apellidos: () => (/^[\p{L} '.-]{2,60}$/u.test(this.d.apellidos.trim()) ? '' : 'Ingresa tus apellidos (solo letras)'),
    apodo: () => (/^[a-zA-Z0-9_.]{3,20}$/.test(this.d.apodo.trim()) ? '' : 'De 3 a 20 letras, números, punto o guion bajo, sin @ ni espacios. Te mencionarán como @apodo'),
    email: () => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.d.email.trim()) ? '' : 'Ingresa un correo válido'),
    celular: () => (/^9\d{8}$/.test(this.d.celular.trim()) ? '' : 'Debe tener 9 dígitos y empezar con 9'),
    rol: () => (this.d.rolId ? '' : 'Elige tu rol'),
    password: () => (/^(?=.*[A-Za-z])(?=.*\d).{8,60}$/.test(this.d.password) ? '' : 'Mínimo 8 caracteres, con letras y números'),
    confirmar: () => (this.d.confirmar && this.d.confirmar === this.d.password ? '' : 'Las contraseñas no coinciden'),
  };

  private validoPaso(p: number): boolean {
    const campos = p === 1 ? ['nombres', 'apellidos', 'apodo'] : p === 2 ? ['email', 'celular'] : ['rol', 'password', 'confirmar'];
    return campos.every((c) => !(this.e as any)[c]());
  }

  siguiente() {
    this.intento.set(true);
    if (!this.validoPaso(this.paso())) return;
    this.intento.set(false);
    if (this.paso() < 3) this.paso.update((p) => p + 1);
    else this.enviar();
  }

  atras() { this.intento.set(false); this.paso.update((p) => Math.max(1, p - 1)); }

  private enviar() {
    this.enviando.set(true);
    this.error.set('');
    this.auth.registrar({ ...this.d, apodo: this.d.apodo.trim(), email: this.d.email.trim(), celular: this.d.celular.trim() }).subscribe({
      next: (r) => {
        this.enviando.set(false);
        if (r.requiereAprobacion) this.ui.advertencia('Cuenta pendiente de aprobación', r.mensaje);
        else this.ui.exito('Cuenta creada', r.mensaje);
        this.router.navigate(['/login']);
      },
      error: (e) => { this.enviando.set(false); this.error.set(mensajeError(e, 'No se pudo registrar')); },
    });
  }
}
