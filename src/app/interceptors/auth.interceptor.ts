import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth';
import { UiService, mensajeError } from '../services/ui';

const PUBLICAS = ['/api/auth/login', '/api/auth/usuarios-demo', '/api/auth/roles', '/api/auth/registro'];

/** Adjunta el JWT; 401 cierra sesión y 403 solo avisa (de sis-lab). */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const ui = inject(UiService);
  if (PUBLICAS.some((r) => req.url.includes(r))) return next(req);

  const token = auth.obtenerToken();
  const peticion = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(peticion).pipe(
    catchError((error) => {
      if (error.status === 401 && auth.usuario()) {
        auth.cerrarSesion();
        ui.advertencia('Tu sesión terminó', 'Vuelve a iniciar sesión para continuar.');
      } else if (error.status === 403) {
        ui.error('Sin permiso', mensajeError(error, 'Tu perfil no puede realizar esta acción.'));
      }
      return throwError(() => error);
    }),
  );
};
