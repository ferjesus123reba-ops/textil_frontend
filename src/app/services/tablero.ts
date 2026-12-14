import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, Burbuja, BurbujaForm, Conexion, Mensaje, Tablero, UsuarioPiramide } from '../models/models';

/** Tablero de burbujas, pirámide de usuarios y mensajes con @. */
@Injectable({ providedIn: 'root' })
export class TableroService {
  private http = inject(HttpClient);
  private api = `${environment.apiUrl}/api`;

  tableros() { return this.http.get<ApiResponse<UsuarioPiramide[]>>(`${this.api}/tableros`).pipe(map((r) => r.data)); }
  tablero(usuarioId?: number) {
    const q = usuarioId ? `?usuarioId=${usuarioId}` : '';
    return this.http.get<ApiResponse<Tablero>>(`${this.api}/tablero${q}`).pipe(map((r) => r.data));
  }
  crear(f: BurbujaForm) { return this.http.post<ApiResponse<Burbuja>>(`${this.api}/burbujas`, f).pipe(map((r) => r.data)); }
  editar(id: number, f: BurbujaForm) { return this.http.put<ApiResponse<Burbuja>>(`${this.api}/burbujas/${id}`, f).pipe(map((r) => r.data)); }
  mover(id: number, posX: number, posY: number) {
    return this.http.patch<ApiResponse<Burbuja>>(`${this.api}/burbujas/${id}/posicion`, { posX, posY }).pipe(map((r) => r.data));
  }
  eliminar(id: number) { return this.http.delete<ApiResponse<null>>(`${this.api}/burbujas/${id}`); }
  adjuntar(id: number, archivo: File) {
    const fd = new FormData();
    fd.append('archivo', archivo);
    return this.http.post<ApiResponse<Burbuja>>(`${this.api}/burbujas/${id}/adjuntos`, fd).pipe(map((r) => r.data));
  }
  quitarAdjunto(id: number) { return this.http.delete<ApiResponse<Burbuja>>(`${this.api}/adjuntos/${id}`).pipe(map((r) => r.data)); }
  archivo(id: number) { return this.http.get(`${this.api}/adjuntos/${id}`, { responseType: 'blob' }); }
  conectar(origenId: number, destinoId: number) {
    return this.http.post<ApiResponse<Conexion>>(`${this.api}/conexiones`, { origenId, destinoId }).pipe(map((r) => r.data));
  }
  desconectar(id: number) { return this.http.delete<ApiResponse<null>>(`${this.api}/conexiones/${id}`); }

  usuarios() { return this.http.get<ApiResponse<UsuarioPiramide[]>>(`${this.api}/usuarios`).pipe(map((r) => r.data)); }
  aprobar(id: number) { return this.http.patch<ApiResponse<UsuarioPiramide>>(`${this.api}/usuarios/${id}/aprobar`, {}).pipe(map((r) => r.data)); }

  mensajes() { return this.http.get<ApiResponse<Mensaje[]>>(`${this.api}/mensajes`).pipe(map((r) => r.data)); }
  enviarMensaje(texto: string, hiloId?: number) {
    return this.http.post<ApiResponse<Mensaje>>(`${this.api}/mensajes`, { texto, hiloId: hiloId ?? null }).pipe(map((r) => r.data));
  }
}
