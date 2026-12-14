import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { GestionService } from '../../services/gestion';
import { AsistenteService } from '../../services/asistente';
import { AuthService } from '../../services/auth';
import { UiService, mensajeError } from '../../services/ui';
import { MatrizForm, MatrizItem, Pedido, PedidoForm, ProcedimientoForm, ProcedimientoGestion } from '../../models/models';

type Pestana = 'procedimientos' | 'pedidos' | 'matriz';

const hoy = () => new Date().toISOString().slice(0, 10);
const procVacio = (nivel: number): ProcedimientoForm =>
  ({ codigo: '', titulo: '', proceso: '', resumen: '', pasos: '', palabrasClave: '', nivelAcceso: Math.max(4, nivel), fechaVigencia: hoy() });
const pedVacio = (): PedidoForm =>
  ({ codigo: '', cliente: '', producto: '', cantidad: null, montoUsd: null, fechaEntrega: '', ubicacion: '', retrasado: false });
const matVacia = (): MatrizForm =>
  ({ tipoIncidencia: '', proceso: '', palabrasClave: '', criticidad: 'MEDIA', rolResponsable: '', rolEscalamiento: '', contacto: '', accionInmediata: '' });

/**
 * Carga y mantenimiento de la base de conocimiento: procedimientos con versión, pedidos con etapas y matriz de
 * responsables. Solo Supervisor, Planeamiento y Gerencia. Cada cambio publica una fuente nueva que el asistente cita.
 */
@Component({
  selector: 'app-gestion',
  imports: [FormsModule, DatePipe],
  templateUrl: './gestion.html',
  styleUrl: './gestion.scss',
})
export class Gestion {
  private api = inject(GestionService);
  private asistente = inject(AsistenteService);
  private ui = inject(UiService);
  auth = inject(AuthService);

  readonly procesos = ['Tejeduría', 'Tintorería', 'Corte', 'Costura', 'Acabados', 'Empaque', 'Calidad', 'Planeamiento', 'Seguridad', 'Mantenimiento'];
  readonly niveles = [
    { valor: 4, texto: 'Todos (desde Operario)' }, { valor: 3, texto: 'Supervisor o superior' },
    { valor: 2, texto: 'Planeamiento o superior' }, { valor: 1, texto: 'Solo Gerencia' },
  ];
  nivelesPermitidos = computed(() => this.niveles.filter((n) => n.valor >= this.auth.nivel()));

  pestana = signal<Pestana>('procedimientos');
  cargando = signal(false);
  guardando = signal(false);
  error = signal('');
  filtro = signal('');

  procs = signal<ProcedimientoGestion[]>([]);
  procSel = signal<ProcedimientoGestion | null>(null);
  procForm: ProcedimientoForm = procVacio(4);

  pedidos = signal<Pedido[]>([]);
  pedSel = signal<Pedido | null>(null);
  pedForm: PedidoForm = pedVacio();
  avances: Record<number, number> = {};
  ubicacionEtapa = '';

  matriz = signal<MatrizItem[]>([]);
  matSel = signal<MatrizItem | null>(null);
  matForm: MatrizForm = matVacia();

  procsFiltrados = computed(() => this.filtrar(this.procs(), (p) => `${p.codigo} ${p.titulo} ${p.proceso}`));
  pedidosFiltrados = computed(() => this.filtrar(this.pedidos(), (p) => `${p.codigo} ${p.producto} ${p.cliente ?? ''}`));
  matrizFiltrada = computed(() => this.filtrar(this.matriz(), (m) => `${m.tipoIncidencia} ${m.proceso} ${m.rolResponsable}`));

  constructor() {
    this.cargar();
    this.procForm = procVacio(this.auth.nivel());
  }

  private filtrar<T>(lista: T[], texto: (x: T) => string) {
    const f = this.filtro().trim().toLowerCase();
    return f ? lista.filter((x) => texto(x).toLowerCase().includes(f)) : lista;
  }

  cambiar(p: Pestana) { this.pestana.set(p); this.filtro.set(''); this.error.set(''); this.cargar(); }

  cargar() {
    this.cargando.set(true);
    this.error.set('');
    const fin = { error: (e: unknown) => { this.error.set(mensajeError(e)); this.cargando.set(false); } };
    switch (this.pestana()) {
      case 'procedimientos':
        this.api.procedimientos().subscribe({ ...fin, next: (d) => { this.procs.set(d); this.cargando.set(false); } }); break;
      case 'pedidos':
        this.asistente.pedidos().subscribe({ ...fin, next: (d) => { this.pedidos.set(d); this.cargando.set(false); this.refrescarSelPedido(d); } }); break;
      case 'matriz':
        this.api.matriz().subscribe({ ...fin, next: (d) => { this.matriz.set(d); this.cargando.set(false); } }); break;
    }
  }

  // ---------- procedimientos
  nuevoProc(form?: NgForm) { this.procSel.set(null); this.procForm = procVacio(this.auth.nivel()); form?.resetForm({ ...this.procForm }); }
  editarProc(p: ProcedimientoGestion) {
    this.procSel.set(p);
    this.procForm = { codigo: p.codigo, titulo: p.titulo, proceso: p.proceso, resumen: p.resumen, pasos: p.pasos,
      palabrasClave: p.palabrasClave, nivelAcceso: p.nivelAcceso, fechaVigencia: hoy() < p.fuente.fechaVigencia ? p.fuente.fechaVigencia : hoy() };
  }
  guardarProc(form: NgForm) {
    if (form.invalid) { form.control.markAllAsTouched(); return; }
    this.guardando.set(true);
    this.api.guardarProcedimiento(this.procForm, this.procSel()?.id).subscribe({
      next: (r) => { this.guardando.set(false); this.ui.toast('exito', r.mensaje, r.data.codigo); this.cargar(); this.editarProc(r.data); },
      error: (e) => { this.guardando.set(false); this.ui.toast('error', 'No se guardó', mensajeError(e)); },
    });
  }
  async eliminarProc(form: NgForm) {
    const p = this.procSel(); if (!p) return;
    const ok = await this.ui.confirmar({ titulo: 'Eliminar procedimiento', mensaje: `El asistente dejará de usar ${p.codigo}. ¿Continuar?`, textoConfirmar: 'Eliminar', peligro: true });
    if (!ok) return;
    this.api.eliminarProcedimiento(p.id).subscribe({
      next: () => { this.ui.toast('exito', 'Procedimiento eliminado', p.codigo); this.nuevoProc(form); this.cargar(); },
      error: (e) => this.ui.toast('error', 'No se eliminó', mensajeError(e)),
    });
  }

  // ---------- pedidos
  nuevoPed(form?: NgForm) { this.pedSel.set(null); this.pedForm = pedVacio(); form?.resetForm({ ...this.pedForm }); }
  editarPed(p: Pedido) {
    this.pedSel.set(p);
    this.pedForm = { codigo: p.codigo, cliente: p.cliente ?? '', producto: p.producto, cantidad: p.cantidad, montoUsd: p.montoUsd,
      fechaEntrega: p.fechaEntrega, ubicacion: p.ubicacion, retrasado: p.estado === 'RETRASADO' };
    this.avances = Object.fromEntries(p.etapas.map((e) => [e.orden, e.avancePct]));
    this.ubicacionEtapa = '';
  }
  private refrescarSelPedido(lista: Pedido[]) {
    const sel = this.pedSel(); if (!sel) return;
    const p = lista.find((x) => x.codigo === sel.codigo);
    if (p) this.editarPed(p); else this.nuevoPed();
  }
  guardarPed(form: NgForm) {
    if (form.invalid) { form.control.markAllAsTouched(); return; }
    this.guardando.set(true);
    this.api.guardarPedido(this.pedForm, !!this.pedSel()).subscribe({
      next: (r) => { this.guardando.set(false); this.ui.toast('exito', r.mensaje, r.data.codigo); this.pedSel.set(r.data); this.cargar(); },
      error: (e) => { this.guardando.set(false); this.ui.toast('error', 'No se guardó', mensajeError(e)); },
    });
  }
  guardarEtapa(orden: number) {
    const p = this.pedSel(); if (!p) return;
    this.guardando.set(true);
    this.api.avanzarEtapa(p.codigo, orden, Number(this.avances[orden]), this.ubicacionEtapa.trim() || undefined).subscribe({
      next: (r) => { this.guardando.set(false); this.ui.toast('exito', r.mensaje, `${r.data.codigo}: ${r.data.avancePct}%`); this.pedSel.set(r.data); this.cargar(); },
      error: (e) => { this.guardando.set(false); this.avances[orden] = p.etapas[orden - 1].avancePct; this.ui.toast('error', 'No se registró el avance', mensajeError(e)); },
    });
  }
  async eliminarPed(form: NgForm) {
    const p = this.pedSel(); if (!p) return;
    const ok = await this.ui.confirmar({ titulo: 'Eliminar pedido', mensaje: `Se borrará ${p.codigo} con sus etapas. ¿Continuar?`, textoConfirmar: 'Eliminar', peligro: true });
    if (!ok) return;
    this.api.eliminarPedido(p.codigo).subscribe({
      next: () => { this.ui.toast('exito', 'Pedido eliminado', p.codigo); this.nuevoPed(form); this.cargar(); },
      error: (e) => this.ui.toast('error', 'No se eliminó', mensajeError(e)),
    });
  }

  // ---------- matriz
  nuevaMat(form?: NgForm) { this.matSel.set(null); this.matForm = matVacia(); form?.resetForm({ ...this.matForm }); }
  editarMat(m: MatrizItem) {
    this.matSel.set(m);
    const { id, fuente, ...resto } = m;
    this.matForm = { ...resto };
  }
  guardarMat(form: NgForm) {
    if (form.invalid) { form.control.markAllAsTouched(); return; }
    this.guardando.set(true);
    this.api.guardarMatriz(this.matForm, this.matSel()?.id).subscribe({
      next: (r) => { this.guardando.set(false); this.ui.toast('exito', r.mensaje, `Versión ${r.data.fuente.version}`); this.cargar(); this.editarMat(r.data); },
      error: (e) => { this.guardando.set(false); this.ui.toast('error', 'No se guardó', mensajeError(e)); },
    });
  }
  async eliminarMat(form: NgForm) {
    const m = this.matSel(); if (!m) return;
    const ok = await this.ui.confirmar({ titulo: 'Eliminar responsable', mensaje: `El asistente dejará de reconocer "${m.tipoIncidencia}". ¿Continuar?`, textoConfirmar: 'Eliminar', peligro: true });
    if (!ok) return;
    this.api.eliminarMatriz(m.id).subscribe({
      next: () => { this.ui.toast('exito', 'Registro eliminado'); this.nuevaMat(form); this.cargar(); },
      error: (e) => this.ui.toast('error', 'No se eliminó', mensajeError(e)),
    });
  }
}
