import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Asistente } from './asistente';
import { AsistenteService } from '../../services/asistente';
import { GestionService } from '../../services/gestion';
import { AuthService } from '../../services/auth';
import { UiService } from '../../services/ui';
import { AvisosService } from '../../services/avisos';
import { Derivacion, RespuestaAsistente } from '../../models/models';
import { signal } from '@angular/core';

/** Chat: muestra la respuesta con su fuente, permite valorar y reintentar. */
describe('Chat del asistente', () => {
  const preguntar = vi.fn();
  const valorar = vi.fn();
  const marcarVistas = vi.fn();
  const nuevas = signal<Derivacion[]>([]);

  const respuesta: RespuestaAsistente = {
    consultaId: 7, tipo: 'PROCEDIMIENTO', mensaje: 'Encontré el procedimiento PRO-TIN-01.',
    fuente: { nombre: 'Instructivo PRO-TIN-01', tipo: 'INSTRUCTIVO', version: '2.1', fechaVigencia: '2026-09-15' }, confianza: 0.91,
    procedimiento: { id: 1, codigo: 'PRO-TIN-01', titulo: 'Baño de teñido reactivo', proceso: 'Tintorería', resumen: 'Resumen', pasos: ['Paso 1', 'Paso 2'],
      fuente: { nombre: 'Instructivo PRO-TIN-01', tipo: 'INSTRUCTIVO', version: '2.1', fechaVigencia: '2026-09-15' } },
    pedido: null, responsable: null, derivacion: null, alternativas: [], burbuja: null,
  } as unknown as RespuestaAsistente;

  function crear() {
    preguntar.mockReset(); valorar.mockReset(); marcarVistas.mockReset(); nuevas.set([]);
    TestBed.configureTestingModule({
      imports: [Asistente],
      providers: [
        { provide: AsistenteService, useValue: { preguntar } },
        { provide: GestionService, useValue: { valorar } },
        { provide: AuthService, useValue: { usuario: signal({ nombreCompleto: 'Juan Quispe' }) } },
        { provide: UiService, useValue: { toast: vi.fn() } },
        { provide: AvisosService, useValue: { refrescar: vi.fn(), marcarVistas, nuevas } },
      ],
    });
    const f = TestBed.createComponent(Asistente);
    f.detectChanges();
    return f;
  }

  it('muestra sugerencias al inicio y envía la elegida', () => {
    const f = crear();
    preguntar.mockReturnValue(of(respuesta));
    const boton: HTMLButtonElement = f.nativeElement.querySelector('.sugerencias button');
    expect(boton).toBeTruthy();
    boton.click();
    f.detectChanges();
    expect(preguntar).toHaveBeenCalledWith('¿Cómo preparo el baño de teñido reactivo?');
  });

  it('pinta la respuesta con los pasos y la fuente con versión', () => {
    const f = crear();
    preguntar.mockReturnValue(of(respuesta));
    f.componentInstance.enviar('¿Cómo preparo el baño?');
    f.detectChanges();
    const html: string = f.nativeElement.textContent;
    expect(html).toContain('PRO-TIN-01');
    expect(html).toContain('Paso 2');
    expect(html).toContain('2.1');
  });

  it('no envía mensajes vacíos ni de más de 500 caracteres', () => {
    const f = crear();
    f.componentInstance.enviar('   ');
    f.componentInstance.enviar('x'.repeat(501));
    expect(preguntar).not.toHaveBeenCalled();
  });

  it('guarda el 👍/👎 una sola vez por respuesta', () => {
    const f = crear();
    preguntar.mockReturnValue(of(respuesta));
    valorar.mockReturnValue(of({ mensaje: 'Gracias', data: {} }));
    f.componentInstance.enviar('¿Cómo preparo el baño?');
    f.detectChanges();
    (f.nativeElement.querySelector('.feedback button[aria-label="Respuesta no útil"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(valorar).toHaveBeenCalledWith(7, false);
    expect(f.nativeElement.querySelector('.feedback button')).toBeNull();
    expect(f.nativeElement.textContent).toContain('la revisaremos');
  });

  it('ante un error ofrece reintentar la misma pregunta', () => {
    const f = crear();
    preguntar.mockReturnValueOnce(throwError(() => ({ status: 0 }))).mockReturnValueOnce(of(respuesta));
    f.componentInstance.enviar('Avance del PED-2026-0003');
    f.detectChanges();
    const reintentar: HTMLButtonElement = f.nativeElement.querySelector('.reintentar');
    expect(reintentar).toBeTruthy();
    reintentar.click();
    f.detectChanges();
    expect(preguntar).toHaveBeenCalledTimes(2);
    expect(preguntar).toHaveBeenLastCalledWith('Avance del PED-2026-0003');
    expect(f.nativeElement.querySelector('.reintentar')).toBeNull();
  });

  const atendida = (consultaId: number): Derivacion => ({
    id: 6, consultaId, consulta: '¿Cuándo es la capacitación de remalladoras?', solicitante: 'María Flores', areaSolicitante: 'Tintorería',
    rolDestino: 'Supervisor de Costura', motivo: 'Sin procedimiento', critica: false, estado: 'ATENDIDA', atendidoPor: 'Rosa Sánchez',
    comentario: 'Es el 15 de diciembre a las 2:00 PM', creadoEn: '2026-12-14T14:32:00', atendidoEn: '2026-12-14T14:34:00',
    vistoSolicitante: false, compartida: true,
  });

  it('muestra la respuesta del responsable debajo de la consulta derivada y la marca como vista', () => {
    const f = crear();
    preguntar.mockReturnValue(of({ ...respuesta, consultaId: 9, tipo: 'SIN_RESPUESTA', procedimiento: null, fuente: null,
      derivacion: { ...atendida(9), estado: 'PENDIENTE', atendidoPor: null, comentario: null, atendidoEn: null } }));
    f.componentInstance.enviar('¿Cuándo es la capacitación de remalladoras?');
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('pendiente de atención humana');

    nuevas.set([atendida(9)]);
    TestBed.tick();
    f.detectChanges();
    const html: string = f.nativeElement.textContent;
    expect(html).toContain('Respondió Rosa Sánchez');
    expect(html).toContain('Es el 15 de diciembre a las 2:00 PM');
    expect(html).toContain('Estado: atendida');
    expect(f.componentInstance.mensajes()).toHaveLength(2);
    expect(marcarVistas).toHaveBeenCalled();
  });

  it('si la consulta no está en el chat, avisa la respuesta como mensaje nuevo', () => {
    const f = crear();
    nuevas.set([atendida(99)]);
    TestBed.tick();
    f.detectChanges();
    const html: string = f.nativeElement.textContent;
    expect(html).toContain('caso #6');
    expect(html).toContain('capacitación de remalladoras');
    expect(html).toContain('Es el 15 de diciembre');
  });
});
