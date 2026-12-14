import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';
import { mensajeError } from '../../services/ui';
import { UsuarioDemo } from '../../models/models';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);

  username = '';
  password = '';
  verClave = signal(false);
  cargando = signal(false);
  error = signal('');
  demo = signal<UsuarioDemo[]>([]);
  anio = new Date().getFullYear();

  constructor() {
    this.auth.usuariosDemo().subscribe({ next: (u) => this.demo.set(u), error: () => {} });
  }

  /** Atajo de la demo: llena el usuario y la clave de prueba. */
  elegir(u: UsuarioDemo) {
    this.username = u.username;
    this.password = 'Textil2026!';
    this.iniciarSesion();
  }

  iniciarSesion() {
    this.error.set('');
    if (!this.username.trim() || !this.password) {
      this.error.set('Ingresa tu usuario y contraseña.');
      return;
    }
    this.cargando.set(true);
    this.auth.login(this.username.trim(), this.password).subscribe({
      next: () => this.router.navigate([this.auth.rutaInicio()]),
      error: (e) => { this.error.set(mensajeError(e, 'No se pudo iniciar sesión')); this.cargando.set(false); },
    });
  }
}
