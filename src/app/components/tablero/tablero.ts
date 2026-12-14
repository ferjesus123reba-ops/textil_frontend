import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TableroService } from '../../services/tablero';
import { AuthService } from '../../services/auth';
import { UiService, mensajeError } from '../../services/ui';
import { Burbuja, Tablero, UsuarioPiramide } from '../../models/models';
import { Asistente } from '../asistente/asistente';
import { Mensajes } from '../mensajes/mensajes';
import { AdjuntoVista } from '../shared/adjunto-vista';

const TAM = 120; // diámetro de la burbuja en px
const COLORES = ['#24407a', '#c2410c', '#13875b', '#7c3aed', '#b7791f', '#0e7490'];

interface Arrastre { id: number; dx: number; dy: number; x0: number; y0: number; movio: boolean; }
interface Edicion { titulo: string; descripcion: string; color: string; fechaEntrega: string; etiquetas: string[]; nuevaEtiqueta: string; }

/**
 * Pantalla principal: tablero de burbujas conectables. Al hacer clic en una burbuja se abre su tarjeta.
 * A la derecha, el asistente (que también consulta las tarjetas) y los mensajes con @.
 */
@Component({
  selector: 'app-tablero',
  imports: [DatePipe, FormsModule, Asistente, Mensajes, AdjuntoVista],
  templateUrl: './tablero.html',
  styleUrl: './tablero.scss',
})
export class TableroPage {
  private api = inject(TableroService);
  private ui = inject(UiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  auth = inject(AuthService);

  readonly TAM = TAM;
  colores = COLORES;
  tablero = signal<Tablero | null>(null);
  tableros = signal<UsuarioPiramide[]>([]);
  pestana = signal<'asistente' | 'mensajes'>('asistente');
  conectando = signal(false);
  origen = signal<number | null>(null);
  abierta = signal<Burbuja | null>(null);
  guardando = signal(false);
  subiendo = signal(false);
  arrastre: Arrastre | null = null;
  /** El navegador dispara 'click' después de soltar: si hubo arrastre, ese clic no abre la tarjeta. */
  private ignorarClicHasta = 0;
  ed: Edicion = { titulo: '', descripcion: '', color: COLORES[0], fechaEntrega: '', etiquetas: [], nuevaEtiqueta: '' };

  editable = computed(() => !!this.tablero()?.editable);
  lineas = computed(() => {
    const t = this.tablero();
    if (!t) return [];
    const pos = new Map(t.burbujas.map((b) => [b.id, b]));
    return t.conexiones.filter((c) => pos.has(c.origenId) && pos.has(c.destinoId)).map((c) => {
      const o = pos.get(c.origenId)!, d = pos.get(c.destinoId)!;
      return { id: c.id, x1: o.posX + TAM / 2, y1: o.posY + TAM / 2, x2: d.posX + TAM / 2, y2: d.posY + TAM / 2 };
    });
  });

  constructor() {
    this.api.tableros().subscribe({ next: (t) => this.tableros.set(t), error: () => {} });
    this.route.queryParamMap.subscribe((q) => this.cargar(q.get('usuario') ? Number(q.get('usuario')) : undefined));
  }

  cargar(usuarioId?: number) {
    this.api.tablero(usuarioId).subscribe({
      next: (t) => { this.tablero.set(t); this.abierta.set(null); this.conectando.set(false); },
      error: (e) => { this.ui.error('No se pudo abrir el tablero', mensajeError(e)); if (usuarioId) this.router.navigate(['/app/tablero']); },
    });
  }

  cambiarTablero(id: string) {
    const n = Number(id);
    this.router.navigate(['/app/tablero'], { queryParams: n === this.auth.usuario()?.id ? {} : { usuario: n } });
  }

  nueva() {
    const n = this.tablero()?.burbujas.length ?? 0;
    this.api.crear({ titulo: 'Nueva burbuja', posX: 60 + (n % 5) * 170, posY: 60 + Math.floor(n / 5) * 170 }).subscribe({
      next: (b) => { this.tablero.update((t) => t && { ...t, burbujas: [...t.burbujas, b] }); this.abrir(b); },
      error: (e) => this.ui.error('No se pudo crear', mensajeError(e)),
    });
  }

  // ---------- arrastrar y hacer clic ----------
  presionar(ev: PointerEvent, b: Burbuja) {
    if (!this.editable() || this.conectando()) return;
    this.ignorarClicHasta = 0;
    (ev.target as HTMLElement).setPointerCapture?.(ev.pointerId);
    this.arrastre = { id: b.id, dx: ev.clientX - b.posX, dy: ev.clientY - b.posY, x0: b.posX, y0: b.posY, movio: false };
  }

  mover(ev: PointerEvent) {
    const a = this.arrastre;
    if (!a) return;
    const x = Math.max(0, Math.min(1880, ev.clientX - a.dx));
    const y = Math.max(0, Math.min(1280, ev.clientY - a.dy));
    if (!a.movio && Math.hypot(x - a.x0, y - a.y0) < 5) return; // un temblor de la mano no es arrastre
    a.movio = true;
    this.tablero.update((t) => t && { ...t, burbujas: t.burbujas.map((b) => (b.id === a.id ? { ...b, posX: Math.round(x), posY: Math.round(y) } : b)) });
  }

  soltar(b: Burbuja) {
    const a = this.arrastre;
    this.arrastre = null;
    if (a?.movio) {
      this.ignorarClicHasta = Date.now() + 400;
      const actual = this.tablero()!.burbujas.find((x) => x.id === b.id)!;
      this.api.mover(b.id, actual.posX, actual.posY).subscribe({ error: (e) => this.ui.error('No se guardó la posición', mensajeError(e)) });
    }
  }

  clic(b: Burbuja) {
    if (Date.now() < this.ignorarClicHasta) { this.ignorarClicHasta = 0; return; }
    if (this.conectando()) { this.elegirParaConectar(b); return; }
    this.abrir(b);
  }

  // ---------- conexiones ----------
  alternarConexion() { this.conectando.update((v) => !v); this.origen.set(null); }

  private elegirParaConectar(b: Burbuja) {
    const o = this.origen();
    if (o === null) { this.origen.set(b.id); return; }
    if (o === b.id) { this.origen.set(null); return; }
    this.api.conectar(o, b.id).subscribe({
      next: (c) => { this.tablero.update((t) => t && { ...t, conexiones: [...t.conexiones, c] }); this.origen.set(null); this.ui.exito('Burbujas conectadas'); },
      error: (e) => { this.origen.set(null); this.ui.error('No se pudo conectar', mensajeError(e)); },
    });
  }

  async quitarConexion(id: number) {
    if (!this.editable()) return;
    const ok = await this.ui.confirmar({ titulo: 'Quitar conexión', mensaje: '¿Eliminar la línea entre estas burbujas?', textoConfirmar: 'Quitar', peligro: true });
    if (!ok) return;
    this.api.desconectar(id).subscribe({
      next: () => this.tablero.update((t) => t && { ...t, conexiones: t.conexiones.filter((c) => c.id !== id) }),
      error: (e) => this.ui.error('No se pudo quitar', mensajeError(e)),
    });
  }

  // ---------- tarjeta ----------
  abrir(b: Burbuja) {
    this.abierta.set(b);
    this.ed = { titulo: b.titulo, descripcion: b.descripcion ?? '', color: b.color, fechaEntrega: b.fechaEntrega ?? '', etiquetas: [...b.etiquetas], nuevaEtiqueta: '' };
  }

  cerrar() { this.abierta.set(null); }

  agregarEtiqueta(ev?: Event) {
    ev?.preventDefault();
    const e = this.ed.nuevaEtiqueta.trim().toLowerCase().replace(/^#/, '');
    if (!e) return;
    if (e.length > 30) { this.ui.advertencia('Etiqueta muy larga', 'Máximo 30 caracteres.'); return; }
    if (this.ed.etiquetas.length >= 8) { this.ui.advertencia('Máximo 8 etiquetas'); return; }
    if (!this.ed.etiquetas.includes(e)) this.ed.etiquetas.push(e);
    this.ed.nuevaEtiqueta = '';
  }

  quitarEtiqueta(e: string) { this.ed.etiquetas = this.ed.etiquetas.filter((x) => x !== e); }

  guardar() {
    const b = this.abierta();
    if (!b) return;
    if (!this.ed.titulo.trim()) { this.ui.advertencia('Falta el nombre', 'La burbuja necesita un nombre.'); return; }
    if (this.ed.fechaEntrega && this.ed.fechaEntrega < b.creadoEn.slice(0, 10)) {
      this.ui.advertencia('Fecha inválida', 'La fecha de entrega no puede ser anterior a la de creación.'); return;
    }
    this.guardando.set(true);
    this.api.editar(b.id, { titulo: this.ed.titulo.trim(), descripcion: this.ed.descripcion, color: this.ed.color,
      fechaEntrega: this.ed.fechaEntrega || null, etiquetas: this.ed.etiquetas }).subscribe({
      next: (n) => { this.reemplazar(n); this.guardando.set(false); this.ui.exito('Tarjeta guardada', `Versión ${n.version}`); this.abierta.set(null); },
      error: (e) => { this.guardando.set(false); this.ui.error('No se guardó', mensajeError(e)); },
    });
  }

  subir(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    const b = this.abierta();
    if (!f || !b) return;
    const video = f.type.startsWith('video/');
    if (!/^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm))$/.test(f.type)) { this.ui.advertencia('Formato no permitido', 'Usa jpg, png, webp, gif, mp4 o webm.'); return; }
    if (f.size > (video ? 20 : 5) * 1024 * 1024) { this.ui.advertencia('Archivo muy pesado', video ? 'Máximo 20 MB por video.' : 'Máximo 5 MB por imagen.'); return; }
    this.subiendo.set(true);
    this.api.adjuntar(b.id, f).subscribe({
      next: (n) => { this.reemplazar(n); this.abierta.set(n); this.subiendo.set(false); },
      error: (e) => { this.subiendo.set(false); this.ui.error('No se subió', mensajeError(e)); },
    });
  }

  quitarAdjunto(id: number) {
    this.api.quitarAdjunto(id).subscribe({
      next: (n) => { this.reemplazar(n); this.abierta.set(n); },
      error: (e) => this.ui.error('No se pudo quitar', mensajeError(e)),
    });
  }

  async eliminar() {
    const b = this.abierta();
    if (!b) return;
    const ok = await this.ui.confirmar({ titulo: 'Eliminar burbuja', mensaje: `¿Eliminar "${b.titulo}" con su tarjeta y conexiones?`, textoConfirmar: 'Eliminar', peligro: true });
    if (!ok) return;
    this.api.eliminar(b.id).subscribe({
      next: () => {
        this.tablero.update((t) => t && { ...t, burbujas: t.burbujas.filter((x) => x.id !== b.id),
          conexiones: t.conexiones.filter((c) => c.origenId !== b.id && c.destinoId !== b.id) });
        this.abierta.set(null);
      },
      error: (e) => this.ui.error('No se pudo eliminar', mensajeError(e)),
    });
  }

  vencida(b: Burbuja) { return !!b.fechaEntrega && b.fechaEntrega < new Date().toISOString().slice(0, 10); }

  private reemplazar(n: Burbuja) {
    this.tablero.update((t) => t && { ...t, burbujas: t.burbujas.map((b) => (b.id === n.id ? n : b)) });
  }
}
