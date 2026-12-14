import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AvisosService } from '../../services/avisos';
import { AuthService } from '../../services/auth';
import { UiService } from '../../services/ui';

interface ItemMenu { ruta: string; texto: string; icono: string; aviso?: number; }

/** Marco común de sis-lab: menú lateral según el NIVEL del usuario y barra superior. */
@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './layout.html',
  styleUrl: './layout.scss',
  host: { '(document:keydown.escape)': 'menuAbierto.set(false)' },
})
export class Layout {
  auth = inject(AuthService);
  private ui = inject(UiService);
  private router = inject(Router);
  private avisos = inject(AvisosService);
  menuAbierto = signal(false);

  menu = computed<ItemMenu[]>(() => {
    const items: ItemMenu[] = [
      { ruta: '/app/tablero', texto: 'Tablero', icono: 'bi-bullseye' },
      { ruta: '/app/asistente', texto: 'Asistente', icono: 'bi-chat-dots' },
      { ruta: '/app/mensajes', texto: 'Mensajes', icono: 'bi-at' },
      { ruta: '/app/pedidos', texto: 'Pedidos', icono: 'bi-box-seam' },
      { ruta: '/app/mis-derivaciones', texto: 'Mis derivadas', icono: 'bi-send-check', aviso: this.avisos.nuevas().length },
    ];
    if (this.auth.esSupervisorOMas()) {
      items.push({ ruta: '/app/panel', texto: 'Panel', icono: 'bi-speedometer2' });
      items.push({ ruta: '/app/derivaciones', texto: 'Derivaciones', icono: 'bi-inbox' });
      items.push({ ruta: '/app/gestion', texto: 'Gestión', icono: 'bi-database-gear' });
    }
    items.push({ ruta: '/app/equipo', texto: 'Equipo', icono: 'bi-triangle' });
    items.push({ ruta: '/app/historial', texto: this.auth.esSupervisorOMas() ? 'Trazabilidad' : 'Mis consultas', icono: 'bi-clock-history' });
    return items;
  });

  iniciales = computed(() =>
    (this.auth.usuario()?.nombreCompleto ?? '').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase());

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.menuAbierto.set(false));
    this.auth.refrescarPerfil().subscribe({ error: () => {} });
    // Aviso de respuestas de responsables a consultas derivadas (RF05)
    this.avisos.refrescar();
    const reloj = setInterval(() => this.avisos.refrescar(), 20000);
    inject(DestroyRef).onDestroy(() => clearInterval(reloj));
  }

  async salir() {
    const ok = await this.ui.confirmar({ titulo: 'Cerrar sesión', mensaje: '¿Quieres salir del asistente?', textoConfirmar: 'Cerrar sesión' });
    if (ok) this.auth.cerrarSesion();
  }
}
