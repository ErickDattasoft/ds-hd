import type { CanalTicket } from '../../core/entities/Ticket.js';
import type { Prioridad } from '../../core/entities/value-objects/Prioridad.js';
import type { EstadoFacturacion } from '../../core/entities/value-objects/EstadoFacturacion.js';
import type { AgendaTicket } from '../../core/entities/value-objects/AgendaTicket.js';
import type { SessionUser } from '../shared/SessionUser.js';

/** Datos para crear un ticket desde cualquier canal (staff, portal o público). */
export interface CrearTicketInput {
  actor: SessionUser;
  asunto: string;
  descripcion: string;
  tipo: string;
  prioridad: Prioridad;
  sistema?: string | null;
  /** Ausente = DATTASOFT; quien es de otro distribuidor siempre crea con el suyo. */
  distribuidor?: string | null;
  grupo?: string | null;
  canal?: CanalTicket;
  empresaId?: string | null;
  empresaNombre?: string | null;
  contactoId?: string | null;
  contactoNombre?: string | null;
  contactoCorreo?: string | null;
  solicitanteUid?: string | null;
  origenPublicoId?: string | null;
  /** El agente que crea se autoasigna. */
  asignarAlActor?: boolean;
  /** Asignar a un agente concreto al crear (staff con `tickets:asignar`). */
  agenteUid?: string | null;
  /** Estado inicial elegido (si no, `estadoInicial` de la config). */
  estado?: string | null;
  /** Quién pidió el ticket (texto libre). */
  solicitadoPor?: string | null;
  /** Área/persona a la que se canaliza (texto libre). */
  canalizadoA?: string | null;
  /** Notas internas iniciales (solo staff con permiso). */
  notasInternas?: string | null;
  /** Correos en copia de las notificaciones del ticket. */
  cc?: string[];
  cco?: string[];
  /** Si se omite, se infiere del tipo (`tiposFacturables`) — solo el alta desde el back-office lo captura. */
  estadoFacturacion?: EstadoFacturacion;
  /** Programación de atención opcional, solo desde el alta del back-office. */
  agenda?: AgendaTicket | null;
  /** Fecha real del trabajo (captura rápida de notas atrasadas); si no, ahora. */
  fechaCreacion?: Date | null;
  /** Agente al que queda asignado desde el alta, sin correo «asignado a ti». */
  agente?: { uid: string; nombre: string } | null;
  /** Nace como pre-ticket (captura rápida) hasta que alguien lo revise. */
  preTicket?: boolean;
  /** 🆕 La empresa escrita aún no existe (ver `TicketProps.empresaPorCrear`). */
  empresaPorCrear?: boolean;
}

/** Datos para programar (o cancelar) la atención de un ticket. */
export interface ProgramarAtencionInput {
  actor: SessionUser;
  ticketId: string;
  /** Vacío = cancelar la programación. */
  fecha: string;
  hora: string;
  recordatorioWhatsapp: boolean;
  /** Nombres del equipo que reciben el recordatorio; vacío = todos. */
  destinatarios?: string[];
}

/** Datos para transicionar el estado de un ticket, con nota opcional del cambio. */
export interface CambiarEstadoInput {
  actor: SessionUser;
  ticketId: string;
  nuevoEstado: string;
  nota?: string;
}

/** Datos para asignar un ticket a un agente. */
export interface AsignarAgenteInput {
  actor: SessionUser;
  ticketId: string;
  agenteUid: string;
  /** Ignora el límite de capacidad del agente. */
  forzar?: boolean;
  /** `false` = no mandar el correo «📌 Te asignaron el ticket» aquí: quien llama lo manda después
   * con `avisar()`, cuando el ticket ya tiene todo (p. ej. su fecha programada). */
  notificar?: boolean;
}

/** Datos para agregar una nota (pública o interna) a un ticket. */
export interface RegistrarNotaInput {
  actor: SessionUser;
  ticketId: string;
  cuerpo: string;
  tipo: 'publica' | 'interna';
  /** "Con copia" de esta respuesta (además de los CC del ticket). Solo notas públicas. */
  cc?: string[];
  /** Capturas de pantalla (solo imágenes ≤700 KB): quedan como adjuntos y se ven en la nota. */
  imagenes?: { nombre: string; contentType: string; base64: string }[];
}
