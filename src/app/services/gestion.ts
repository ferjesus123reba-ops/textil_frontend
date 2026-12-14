import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ApiResponse, Consulta, Dashboard, MatrizForm, MatrizItem, Pedido, PedidoForm, ProcedimientoForm, ProcedimientoGestion,
} from '../models/models';

/** Carga de datos (procedimientos, pedidos, matriz), panel de planeamiento y feedback de respuestas. */
@Injectable({ providedIn: 'root' })
export class GestionService {
  private http = inject(HttpClient);
  private api = `${environment.apiUrl}/api/gestion`;

  procedimientos() { return this.http.get<ApiResponse<ProcedimientoGestion[]>>(`${this.api}/procedimientos`).pipe(map((r) => r.data)); }
  guardarProcedimiento(f: ProcedimientoForm, id?: number) {
    const req = id
      ? this.http.put<ApiResponse<ProcedimientoGestion>>(`${this.api}/procedimientos/${id}`, f)
      : this.http.post<ApiResponse<ProcedimientoGestion>>(`${this.api}/procedimientos`, f);
    return req;
  }
  eliminarProcedimiento(id: number) { return this.http.delete<ApiResponse<void>>(`${this.api}/procedimientos/${id}`); }

  guardarPedido(f: PedidoForm, editar: boolean) {
    return editar
      ? this.http.put<ApiResponse<Pedido>>(`${this.api}/pedidos/${encodeURIComponent(f.codigo)}`, f)
      : this.http.post<ApiResponse<Pedido>>(`${this.api}/pedidos`, f);
  }
  avanzarEtapa(codigo: string, orden: number, avancePct: number, ubicacion?: string) {
    return this.http.put<ApiResponse<Pedido>>(`${this.api}/pedidos/${encodeURIComponent(codigo)}/etapas/${orden}`, { avancePct, ubicacion });
  }
  eliminarPedido(codigo: string) { return this.http.delete<ApiResponse<void>>(`${this.api}/pedidos/${encodeURIComponent(codigo)}`); }

  matriz() { return this.http.get<ApiResponse<MatrizItem[]>>(`${this.api}/matriz`).pipe(map((r) => r.data)); }
  guardarMatriz(f: MatrizForm, id?: number) {
    return id
      ? this.http.put<ApiResponse<MatrizItem>>(`${this.api}/matriz/${id}`, f)
      : this.http.post<ApiResponse<MatrizItem>>(`${this.api}/matriz`, f);
  }
  eliminarMatriz(id: number) { return this.http.delete<ApiResponse<void>>(`${this.api}/matriz/${id}`); }

  dashboard() { return this.http.get<ApiResponse<Dashboard>>(`${this.api}/dashboard`).pipe(map((r) => r.data)); }

  valorar(consultaId: number, util: boolean) {
    return this.http.patch<ApiResponse<Consulta>>(`${environment.apiUrl}/api/consultas/${consultaId}/valoracion`, { util });
  }
}
