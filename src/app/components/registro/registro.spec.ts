import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { RegistroPage } from './registro';
import { AuthService } from '../../services/auth';
import { UiService } from '../../services/ui';

/** Registro en 3 etapas: no avanza con datos inválidos y envía lo mismo que valida el backend. */
describe('Registro en 3 etapas', () => {
  const registrar = vi.fn();

  function crear() {
    registrar.mockReset().mockReturnValue(of({ username: 'atorres', requiereAprobacion: false, mensaje: 'ok' }));
    TestBed.configureTestingModule({
      imports: [RegistroPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { roles: () => of([{ id: 4, codigo: 'OPERARIO', nombre: 'Operario', nivel: 4 }]), registrar } },
        { provide: UiService, useValue: { exito: vi.fn(), advertencia: vi.fn() } },
      ],
    });
    const f = TestBed.createComponent(RegistroPage);
    f.detectChanges();
    return f.componentInstance;
  }

  it('no pasa a la etapa 2 sin nombres ni apodo válidos', () => {
    const c = crear();
    c.d.nombres = 'A1'; c.d.apellidos = ''; c.d.apodo = 'a b';
    c.siguiente();
    expect(c.paso()).toBe(1);
    expect(c.e.nombres()).toContain('solo letras');
    expect(c.e.apodo()).toContain('3 a 20');
  });

  it('valida el celular peruano (9 dígitos, empieza con 9) en la etapa 2', () => {
    const c = crear();
    c.d.nombres = 'Ana'; c.d.apellidos = 'Torres Vega'; c.d.apodo = 'ana_t';
    c.siguiente();
    expect(c.paso()).toBe(2);
    c.d.email = 'ana@textil.pe'; c.d.celular = '812345678';
    c.siguiente();
    expect(c.paso()).toBe(2);
    c.d.celular = '912345678';
    c.siguiente();
    expect(c.paso()).toBe(3);
  });

  it('exige rol y contraseñas iguales, y luego envía el registro y vuelve al login', () => {
    const c = crear();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    Object.assign(c.d, { nombres: 'Ana', apellidos: 'Torres', apodo: 'ana_t', email: 'ana@textil.pe', celular: '912345678' });
    c.paso.set(3);
    c.d.password = 'Clave2026x'; c.d.confirmar = 'otra';
    c.siguiente();
    expect(registrar).not.toHaveBeenCalled();
    c.d.rolId = 4; c.d.confirmar = 'Clave2026x';
    c.siguiente();
    expect(registrar).toHaveBeenCalledWith(expect.objectContaining({ apodo: 'ana_t', rolId: 4, celular: '912345678' }));
    expect(navegar).toHaveBeenCalledWith(['/login']);
  });

  it('quita el @ (escrito o pegado) y los símbolos del apodo; el validador rechaza @', () => {
    const c = crear();
    const el = document.createElement('input');
    el.value = '@@juan.quispe@';
    c.limpiarApodo(el);
    expect(el.value).toBe('juan.quispe');
    expect(c.d.apodo).toBe('juan.quispe');
    expect(c.e.apodo()).toBe('');
    c.d.apodo = '@juan';
    expect(c.e.apodo()).toContain('sin @');
  });
});
