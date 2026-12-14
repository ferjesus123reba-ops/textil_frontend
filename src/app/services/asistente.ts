import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, Consulta, Derivacion, Pedido, RespuestaAsistente, Resumen } from '../models/models';

/** Un método por recurso del backend; todos devuelven el campo data de ApiResponse. */
@Injectable({ providedIn: 'root' })
export class AsistenteService {
  private http = inject(HttpClient);
  private api = `${environment.apiUrl}/api`;

  preguntar(mensaje: string) {
    return this.http.post<ApiResponse<RespuestaAsistente>>(`${this.api}/chat`, { mensaje }).pipe(map((r) => r.data));
  }
  pedidos() {
    return this.http.get<ApiResponse<Pedido[]>>(`${this.api}/pedidos`).pipe(map((r) => r.data));
  }
  pedido(codigo: string) {
    return this.http.get<ApiResponse<Pedido>>(`${this.api}/pedidos/${encodeURIComponent(codigo)}`).pipe(map((r) => r.data));
  }
  derivaciones(estado?: string) {
    const q = estado ? `?estado=${estado}` : '';
    return this.http.get<ApiResponse<Derivacion[]>>(`${this.api}/derivaciones${q}`).pipe(map((r) => r.data));
  }
  atender(id: number, comentario: string, compartir?: boolean) {
    return this.http.patch<ApiResponse<Derivacion>>(`${this.api}/derivaciones/${id}/atender`, { comentario, compartir }).pipe(map((r) => r.data));
  }
  /** Consultas propias que el asistente derivó a una persona, con su estado y respuesta. */
  misDerivaciones() {
    return this.http.get<ApiResponse<Derivacion[]>>(`${this.api}/derivaciones/mias`).pipe(map((r) => r.data));
  }
  respuestasNuevas() {
    return this.http.get<ApiResponse<Derivacion[]>>(`${this.api}/derivaciones/mias/nuevas`).pipe(map((r) => r.data));
  }
  marcarVistas() {
    return this.http.patch<ApiResponse<number>>(`${this.api}/derivaciones/mias/vistas`, {}).pipe(map((r) => r.data));
  }
  historial() {
    return this.http.get<ApiResponse<Consulta[]>>(`${this.api}/consultas`).pipe(map((r) => r.data));
  }
  resumen() {
    return this.http.get<ApiResponse<Resumen>>(`${this.api}/consultas/resumen`).pipe(map((r) => r.data));
  }
}
