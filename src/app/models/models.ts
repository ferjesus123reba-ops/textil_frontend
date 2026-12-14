export interface ApiResponse<T> { mensaje: string; data: T; }

export interface Usuario {
  id: number; username: string; nombreCompleto: string; apodo: string | null; area: string | null;
  rolCodigo: 'GERENCIA' | 'PLANEAMIENTO' | 'SUPERVISOR' | 'OPERARIO'; rolNombre: string; nivel: number;
}
export interface LoginRespuesta { token: string; usuario: Usuario; }
export interface UsuarioDemo { username: string; nombreCompleto: string; area: string; rolNombre: string; nivel: number; }

export interface Fuente { nombre: string; tipo: string; version: string; fechaVigencia: string; }
export interface Procedimiento { id: number; codigo: string; titulo: string; proceso: string; resumen: string; pasos: string[]; fuente: Fuente; }
export interface Etapa { etapa: string; orden: number; estado: 'COMPLETADA' | 'EN_CURSO' | 'PENDIENTE'; avancePct: number; inicio: string | null; fin: string | null; }
export interface Pedido {
  codigo: string; cliente: string | null; producto: string; cantidad: number; montoUsd: number | null; fechaEntrega: string;
  estado: 'PENDIENTE' | 'EN_PROCESO' | 'RETRASADO' | 'TERMINADO'; etapaActual: string; ubicacion: string; avancePct: number;
  actualizadoEn: string; etapas: Etapa[]; fuente: Fuente; datosComercialesOcultos: boolean;
}
export interface Responsable {
  tipoIncidencia: string; proceso: string; criticidad: 'BAJA' | 'MEDIA' | 'ALTA'; rolResponsable: string; rolEscalamiento: string;
  contacto: string; accionInmediata: string; fuente: Fuente;
}
export interface Derivacion {
  id: number; consulta: string; solicitante: string; areaSolicitante: string | null; rolDestino: string; motivo: string;
  critica: boolean; estado: 'PENDIENTE' | 'ATENDIDA'; atendidoPor: string | null; comentario: string | null;
  creadoEn: string; atendidoEn: string | null;
  /** Consulta del asistente que origino el caso. */ consultaId: number;
  /** El solicitante ya vio la respuesta. */ vistoSolicitante: boolean;
  /** La respuesta quedo como conocimiento citable (RF04). */ compartida: boolean;
}
export interface Opcion { codigo: string; titulo: string; puntaje: number; }
export type TipoRespuesta = 'PROCEDIMIENTO' | 'TARJETA' | 'PEDIDO' | 'RESPONSABLE' | 'RESPUESTA_RESPONSABLE' | 'SIN_RESPUESTA' | 'CRITICA' | 'ACLARACION' | 'SALUDO';
export interface RespuestaAsistente {
  consultaId: number; tipo: TipoRespuesta; mensaje: string; fuente: Fuente | null; confianza: number | null;
  procedimiento: Procedimiento | null; pedido: Pedido | null; responsable: Responsable | null; derivacion: Derivacion | null;
  alternativas: Opcion[]; burbuja: Burbuja | null;
}
export interface Consulta {
  id: number; usuario: string; rol: string; texto: string; intencion: string; resultado: string; registro: string | null;
  puntaje: number | null; fuente: string | null; creadoEn: string; valoracion: number | null;
}
export interface Resumen { consultas: number; respondidas: number; derivadas: number; sinRespuesta: number; criticas: number; derivacionesPendientes: number; }

export interface Rol { id: number; codigo: string; nombre: string; nivel: number; }
export interface Registro {
  nombres: string; apellidos: string; apodo: string; email: string; celular: string; rolId: number | null; area: string;
  password: string; confirmar: string;
}
export interface RegistroRespuesta { username: string; requiereAprobacion: boolean; mensaje: string; }
export interface UsuarioPiramide { id: number; nombreCompleto: string; apodo: string; area: string; rolNombre: string; nivel: number; activo: boolean; burbujas: number; }
export interface Adjunto { id: number; nombre: string; tipo: 'IMAGEN' | 'VIDEO'; contentType: string; tamano: number; url: string | null; }
export interface Burbuja {
  id: number; autorId: number; autor: string; titulo: string; descripcion: string | null; color: string; posX: number; posY: number;
  fechaEntrega: string | null; creadoEn: string; actualizadoEn: string; version: number; etiquetas: string[]; adjuntos: Adjunto[];
}
export interface BurbujaForm { titulo: string; descripcion?: string | null; color?: string; posX?: number; posY?: number; fechaEntrega?: string | null; etiquetas?: string[]; }
export interface Conexion { id: number; origenId: number; destinoId: number; }
export interface Tablero { usuarioId: number; usuario: string; rolNombre: string; nivel: number; editable: boolean; burbujas: Burbuja[]; conexiones: Conexion[]; }
export interface Mensaje { id: number; autorId: number; autor: string; autorApodo: string; texto: string; creadoEn: string; involucrados: string[]; respuestas: Mensaje[]; }

/* ---------- Gestión de datos y panel de planeamiento ---------- */
export interface ProcedimientoGestion {
  id: number; codigo: string; titulo: string; proceso: string; resumen: string; pasos: string;
  palabrasClave: string; nivelAcceso: number; fuente: Fuente;
}
export interface ProcedimientoForm {
  codigo: string; titulo: string; proceso: string; resumen: string; pasos: string; palabrasClave: string;
  nivelAcceso: number; fechaVigencia: string;
}
export interface PedidoForm {
  codigo: string; cliente: string; producto: string; cantidad: number | null; montoUsd: number | null;
  fechaEntrega: string; ubicacion: string; retrasado: boolean;
}
export interface MatrizItem {
  id: number; tipoIncidencia: string; proceso: string; palabrasClave: string; criticidad: 'BAJA' | 'MEDIA' | 'ALTA';
  rolResponsable: string; rolEscalamiento: string; contacto: string; accionInmediata: string; fuente: Fuente;
}
export type MatrizForm = Omit<MatrizItem, 'id' | 'fuente'>;
export interface Dashboard {
  pedidos: number; porEtapa: Record<string, number>; porEstado: Record<string, number>;
  atrasados: Pedido[]; porVencer: Pedido[];
  consultas: number; respondidas: number; sinRespuesta: number; criticas: number; derivacionesPendientes: number;
  utiles: number; noUtiles: number; ultimasSinRespuesta: Consulta[]; ultimasNoUtiles: Consulta[];
}
