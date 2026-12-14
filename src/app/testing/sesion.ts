import { Usuario } from '../models/models';

/** Crea un JWT de prueba (sin firma real) con vencimiento en `segundos`. */
export function tokenFalso(segundos = 3600): string {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${b64({ alg: 'HS256' })}.${b64({ sub: 'prueba', exp: Math.floor(Date.now() / 1000) + segundos })}.firma`;
}

/** Deja una sesión guardada como la deja el login real. */
export function iniciarSesion(nivel: number, segundos = 3600) {
  const usuario = { id: 1, username: 'prueba', nombreCompleto: 'Rosa Prueba', nivel, rolNombre: nivel <= 3 ? 'Supervisor' : 'Operario' } as unknown as Usuario;
  localStorage.setItem('textil_token', tokenFalso(segundos));
  localStorage.setItem('textil_usuario', JSON.stringify(usuario));
}
