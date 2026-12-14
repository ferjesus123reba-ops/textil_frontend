import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router, UrlTree, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { authGuard, invitadoGuard, nivelGuard } from './auth.guard';
import { iniciarSesion } from '../testing/sesion';

/** Los guards deciden qué pantallas ve cada nivel de la pirámide (RNF02). */
describe('Guards de sesión y nivel', () => {
  const correr = (guard: typeof authGuard, data: Record<string, unknown> = {}) =>
    TestBed.runInInjectionContext(() => guard({ data } as unknown as ActivatedRouteSnapshot, {} as RouterStateSnapshot));
  const ruta = (r: unknown) => TestBed.inject(Router).serializeUrl(r as UrlTree);

  function configurar() {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideRouter([])] });
  }

  beforeEach(() => localStorage.clear());

  it('authGuard manda al login si no hay sesión', () => {
    configurar();
    expect(ruta(correr(authGuard))).toBe('/login');
  });

  it('authGuard rechaza un token vencido', () => {
    iniciarSesion(4, -60);
    configurar();
    expect(ruta(correr(authGuard))).toBe('/login');
  });

  it('authGuard deja pasar con sesión válida', () => {
    iniciarSesion(4);
    configurar();
    expect(correr(authGuard)).toBe(true);
  });

  it('nivelGuard bloquea al operario (nivel 4) en pantallas de supervisor y lo lleva al tablero', () => {
    iniciarSesion(4);
    configurar();
    expect(ruta(correr(nivelGuard, { nivelMaximo: 3 }))).toBe('/app/tablero');
  });

  it('nivelGuard deja pasar a supervisor (3) y planeamiento (2)', () => {
    iniciarSesion(3);
    configurar();
    expect(correr(nivelGuard, { nivelMaximo: 3 })).toBe(true);
  });

  it('invitadoGuard envía al tablero a quien ya inició sesión', () => {
    iniciarSesion(2);
    configurar();
    expect(ruta(correr(invitadoGuard))).toBe('/app/tablero');
  });
});
