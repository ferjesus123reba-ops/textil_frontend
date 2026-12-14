import { Routes } from '@angular/router';
import { authGuard, invitadoGuard, nivelGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', canActivate: [invitadoGuard], loadComponent: () => import('./components/login/login').then((m) => m.Login) },
  { path: 'registro', canActivate: [invitadoGuard], loadComponent: () => import('./components/registro/registro').then((m) => m.RegistroPage) },
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () => import('./components/layout/layout').then((m) => m.Layout),
    children: [
      { path: '', redirectTo: 'tablero', pathMatch: 'full' },
      { path: 'tablero', loadComponent: () => import('./components/tablero/tablero').then((m) => m.TableroPage) },
      { path: 'equipo', loadComponent: () => import('./components/equipo/equipo').then((m) => m.Equipo) },
      { path: 'mensajes', loadComponent: () => import('./components/mensajes/mensajes').then((m) => m.Mensajes) },
      { path: 'asistente', loadComponent: () => import('./components/asistente/asistente').then((m) => m.Asistente) },
      { path: 'pedidos', loadComponent: () => import('./components/pedidos/pedidos').then((m) => m.Pedidos) },
      { path: 'mis-derivaciones', loadComponent: () => import('./components/derivaciones/mis-derivaciones').then((m) => m.MisDerivaciones) },
      { path: 'historial', loadComponent: () => import('./components/historial/historial').then((m) => m.Historial) },
      {
        path: 'gestion', canActivate: [nivelGuard], data: { nivelMaximo: 3 },
        loadComponent: () => import('./components/gestion/gestion').then((m) => m.Gestion),
      },
      {
        path: 'panel', canActivate: [nivelGuard], data: { nivelMaximo: 3 },
        loadComponent: () => import('./components/panel/panel').then((m) => m.Panel),
      },
      {
        path: 'derivaciones', canActivate: [nivelGuard], data: { nivelMaximo: 3 },
        loadComponent: () => import('./components/derivaciones/derivaciones').then((m) => m.Derivaciones),
      },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
