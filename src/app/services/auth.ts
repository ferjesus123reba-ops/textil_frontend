import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, LoginRespuesta, Registro, RegistroRespuesta, Rol, Usuario, UsuarioDemo } from '../models/models';

const CLAVE_TOKEN = 'textil_token';
const CLAVE_USUARIO = 'textil_usuario';

/** Sesión con JWT (mismo patrón que sis-lab). El nivel de la pirámide decide qué ve cada usuario. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiUrl = `${environment.apiUrl}/api/auth`;

  usuario = signal<Usuario | null>(this.leerUsuario());
  /** 1 = Gerencia (cima) … 4 = Operario (base). */
  nivel = computed(() => this.usuario()?.nivel ?? 99);
  esSupervisorOMas = computed(() => this.nivel() <= 3);

  constructor(private http: HttpClient, private router: Router) {}

  login(username: string, password: string): Observable<Usuario> {
    return this.http.post<ApiResponse<LoginRespuesta>>(`${this.apiUrl}/login`, { username, password }).pipe(
      tap((r) => this.guardarSesion(r.data)),
      map((r) => r.data.usuario),
    );
  }

  usuariosDemo(): Observable<UsuarioDemo[]> {
    return this.http.get<ApiResponse<UsuarioDemo[]>>(`${this.apiUrl}/usuarios-demo`).pipe(map((r) => r.data));
  }

  roles(): Observable<Rol[]> {
    return this.http.get<ApiResponse<Rol[]>>(`${this.apiUrl}/roles`).pipe(map((r) => r.data));
  }

  registrar(datos: Registro): Observable<RegistroRespuesta> {
    return this.http.post<ApiResponse<RegistroRespuesta>>(`${this.apiUrl}/registro`, datos).pipe(map((r) => r.data));
  }

  refrescarPerfil(): Observable<Usuario> {
    return this.http.get<ApiResponse<Usuario>>(`${this.apiUrl}/me`).pipe(
      map((r) => r.data),
      tap((u) => { localStorage.setItem(CLAVE_USUARIO, JSON.stringify(u)); this.usuario.set(u); }),
    );
  }

  obtenerToken(): string | null { return localStorage.getItem(CLAVE_TOKEN); }

  sesionValida(): boolean {
    const token = this.obtenerToken();
    if (!token || !this.usuario()) return false;
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return typeof payload.exp === 'number' && payload.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }

  rutaInicio(): string { return '/app/tablero'; }

  cerrarSesion(redirigir = true) {
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_USUARIO);
    this.usuario.set(null);
    if (redirigir) this.router.navigate(['/login']);
  }

  private guardarSesion(r: LoginRespuesta) {
    localStorage.setItem(CLAVE_TOKEN, r.token);
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(r.usuario));
    this.usuario.set(r.usuario);
  }

  private leerUsuario(): Usuario | null {
    try {
      const raw = localStorage.getItem(CLAVE_USUARIO);
      return raw ? (JSON.parse(raw) as Usuario) : null;
    } catch {
      return null;
    }
  }
}
