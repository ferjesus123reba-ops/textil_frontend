import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth';

/** Exige sesión válida. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.sesionValida()) return true;
  auth.cerrarSesion(false);
  return inject(Router).createUrlTree(['/login']);
};

/**
 * Compara NIVELES de la pirámide en lugar de un rol exacto: { data: { nivelMaximo: 3 } }
 * deja pasar a Supervisor (3), Planeamiento (2) y Gerencia (1).
 */
export const nivelGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const maximo = (route.data['nivelMaximo'] as number) ?? 4;
  if (auth.sesionValida() && auth.nivel() <= maximo) return true;
  return inject(Router).createUrlTree([auth.sesionValida() ? auth.rutaInicio() : '/login']);
};

/** Login: si ya hay sesión, va directo al asistente. */
export const invitadoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.sesionValida() ? inject(Router).createUrlTree([auth.rutaInicio()]) : true;
};
