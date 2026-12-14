import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { GestionService } from './gestion';
import { environment } from '../../environments/environment';

/** El servicio de gestión llama a los endpoints correctos del backend. */
describe('GestionService', () => {
  let api: GestionService;
  let http: HttpTestingController;
  const base = `${environment.apiUrl}/api`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(GestionService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('crea con POST y edita con PUT un procedimiento', () => {
    const f = { codigo: 'PRO-TEJ-09', titulo: 't', proceso: 'p', resumen: 'r', pasos: 'a', palabrasClave: 'k', nivelAcceso: 4, fechaVigencia: '2026-12-14' };
    api.guardarProcedimiento(f).subscribe();
    expect(http.expectOne(`${base}/gestion/procedimientos`).request.method).toBe('POST');
    api.guardarProcedimiento(f, 5).subscribe();
    expect(http.expectOne(`${base}/gestion/procedimientos/5`).request.method).toBe('PUT');
  });

  it('registra el avance de una etapa del pedido', () => {
    api.avanzarEtapa('PED-2026-0003', 4, 80, 'Planta 2').subscribe();
    const req = http.expectOne(`${base}/gestion/pedidos/PED-2026-0003/etapas/4`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ avancePct: 80, ubicacion: 'Planta 2' });
  });

  it('envía el feedback de una respuesta', () => {
    api.valorar(12, true).subscribe();
    const req = http.expectOne(`${base}/consultas/12/valoracion`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ util: true });
  });

  it('pide el panel y devuelve solo data', () => {
    let pedidos = -1;
    api.dashboard().subscribe((d) => (pedidos = d.pedidos));
    http.expectOne(`${base}/gestion/dashboard`).flush({ mensaje: 'ok', data: { pedidos: 15 } });
    expect(pedidos).toBe(15);
  });
});
