import { ConflictError, ValidationError } from '../errors/DomainError.js';
import { parsePrioridad, SLA_HORAS_POR_DEFECTO, type Prioridad } from './value-objects/Prioridad.js';
import {
  esEstadoEspera,
  esEstadoFinal,
  esEstadoPausaSla,
  esEstadoResuelto,
  esEstadoCerrado,
  slugEstado,
  validarTransicion,
} from './value-objects/EstadoTicket.js';
import { sanearEstadoFacturacion, type EstadoFacturacion } from './value-objects/EstadoFacturacion.js';
import { fechaHoraAgenda, sanearAgenda, type AgendaTicket } from './value-objects/AgendaTicket.js';
import { descripcionATextoPlano, sanitizarDescripcionHtml } from './value-objects/descripcionHtml.js';
import { nombreEmpresa, nombrePersona } from './value-objects/nombres.js';

/** Respuesta del cliente a la encuesta de satisfacción (1 = mala … 5 = excelente). */
export interface SatisfaccionTicket {
  calificacion: number;
  comentario: string | null;
  at: Date;
}

export type CanalTicket = 'interno' | 'publico' | 'portal' | 'correo';

/**
 * Distribuidor de todo lo que no diga otro: lo que había antes del campo y lo que trae el
 * respaldo del CRM viejo es de DATTASOFT.
 */
export const DISTRIBUIDOR_POR_DEFECTO = 'DATTASOFT';

/** Nombre de distribuidor normalizado (mayúsculas, sin espacios de sobra); vacío → DATTASOFT. */
export function normalizarDistribuidor(v: string | null | undefined): string {
  return (v ?? '').trim().replace(/\s+/g, ' ').toUpperCase() || DISTRIBUIDOR_POR_DEFECTO;
}

/** Un registro del historial de estados de un ticket. */
export interface CambioEstado {
  estado: string;
  at: Date;
}

/** Un tramo de la línea de tiempo del ticket: cuánto estuvo en un estado y si ese tiempo cuenta. */
export interface TramoEstado {
  estado: string;
  desde: Date;
  hasta: Date;
  ms: number;
  /** `false` para tramos en espera (Abierto/Pendiente) o finales — no suman al tiempo trabajado. */
  cuenta: boolean;
}

/** Estado del "reloj" de SLA de un ticket, con soporte de pausa. */
export interface SlaState {
  /** Horas objetivo de resolución (según prioridad al crear; no se recalcula sola). */
  horasResolucion: number;
  /** Momento desde el que el SLA está pausado (estado "pendiente"), o null. */
  pausadoDesde: Date | null;
  /** Milisegundos acumulados en pausa. */
  msPausadoTotal: number;
}

/** Estado de facturación de un ticket. */
export interface FacturacionState {
  /** Si el tipo de ticket amerita facturación (p. ej. consultorías). */
  requiere: boolean;
  /** Catálogo fijo: no_facturado/en_proceso/facturado/garantia/no_aplica/factura_mensual/consulta_sin_costo. */
  estado: EstadoFacturacion;
  notificadaEn: Date | null;
  /** 🧾 Folio de la factura (p. ej. «SER 1445»), si ya se facturó. */
  folio?: string | null;
  /** 📝 Nota para el cliente sobre la factura: sale al imprimir y en el correo del folio. */
  nota?: string | null;
}

/** Props para construir un {@link Ticket}. */
export interface TicketProps {
  id: string;
  numero: number;
  asunto: string;
  descripcion: string;
  tipo: string;
  sistema?: string | null;
  /** Quién atiende/vendió (DATTASOFT, otro distribuidor…); ausente = DATTASOFT. */
  distribuidor?: string | null;
  estado: string;
  prioridad: Prioridad;
  grupo?: string | null;
  canal: CanalTicket;

  empresaId?: string | null;
  empresaNombre?: string | null;
  contactoId?: string | null;
  contactoNombre?: string | null;
  contactoCorreo?: string | null;

  agenteAsignadoUid?: string | null;
  agenteAsignadoNombre?: string | null;

  /** Quién pidió el ticket (texto libre, no necesariamente un contacto registrado). */
  solicitadoPor?: string | null;
  /** Área o persona a la que se canaliza el ticket (texto libre). */
  canalizadoA?: string | null;
  /** Notas internas persistentes (NO se envían al cliente). Aparte del hilo de conversación. */
  notasInternas?: string | null;
  /** Correos en copia en las notificaciones del ticket. */
  cc?: string[];
  cco?: string[];
  /** Encuesta de satisfacción respondida por el cliente al resolverse. */
  satisfaccion?: SatisfaccionTicket | null;

  origenPublicoId?: string | null;
  solicitanteUid?: string | null;
  creadoPorUid?: string | null;

  sla?: Partial<SlaState>;
  /** `facturado` (booleano) es el esquema viejo, solo para respaldo al leer datos guardados. */
  facturacion?: Partial<FacturacionState> & { facturado?: boolean };
  /** Programación de atención ("📅 Programar atención"); `null`/ausente = sin programar. */
  agenda?: AgendaTicket | null;
  tiempoTrabajadoMs?: number;
  /** Ajuste manual del tiempo trabajado; `null` = usar el cálculo automático. */
  tiempoTrabajadoManualMs?: number | null;

  abiertoEn?: Date;
  ultimoCambioEstadoEn?: Date;
  primeraRespuestaEn?: Date | null;
  resueltoEn?: Date | null;
  cerradoEn?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
  historialEstados?: CambioEstado[];
  archivado?: boolean;
  /**
   * Ya hubo plática con el cliente (al menos un mensaje público además de la solicitud). Lo marca
   * el repositorio al guardar la nota — nunca `save()`, para que un ticket cargado antes no lo borre.
   */
  conPlatica?: boolean;
  /** Pre-ticket de la «⚡ Captura rápida»: falta revisarlo; se quita al guardar con ✏️ Editar. */
  preTicket?: boolean;
  /**
   * 🆕 «Sin empresa creada»: se capturó con el nombre de una empresa que aún no está dada de alta
   * (cliente nuevo que no ha pasado sus datos). No le llega ningún correo al cliente y se quita
   * sola al ligarlo a una empresa. Los tickets de antes (p. ej. migrados sin empresa ligada) no la
   * traen, así que a ellos no les cambia nada.
   */
  empresaPorCrear?: boolean;
  /** Folio de un ticket que se eliminó: se conserva para que la numeración siga consecutiva. */
  eliminadoPorAdmin?: boolean;
}

/** Resultado de una mutación: describe qué pasó para la bitácora y los efectos colaterales. */
export interface ResultadoCambioEstado {
  anterior: string;
  nuevo: string;
  quedoResuelto: boolean;
  quedoCerrado: boolean;
}

/**
 * Ticket de soporte. Encapsula el ciclo de vida (transiciones de estado válidas), el cálculo
 * de tiempo trabajado y el reloj de SLA con pausa. No conoce Firestore ni HTTP.
 */
export class Ticket {
  readonly id: string;
  readonly numero: number;
  asunto: string;
  descripcion: string;
  tipo: string;
  sistema: string | null;
  distribuidor: string;
  estado: string;
  prioridad: Prioridad;
  grupo: string | null;
  readonly canal: CanalTicket;

  empresaId: string | null;
  empresaNombre: string | null;
  contactoId: string | null;
  contactoNombre: string | null;
  contactoCorreo: string | null;

  agenteAsignadoUid: string | null;
  agenteAsignadoNombre: string | null;

  solicitadoPor: string | null;
  canalizadoA: string | null;
  notasInternas: string | null;
  cc: string[];
  cco: string[];
  satisfaccion: SatisfaccionTicket | null;

  readonly origenPublicoId: string | null;
  readonly solicitanteUid: string | null;
  readonly creadoPorUid: string | null;

  sla: SlaState;
  facturacion: FacturacionState;
  agenda: AgendaTicket | null;
  tiempoTrabajadoMs: number;
  tiempoTrabajadoManualMs: number | null;

  readonly abiertoEn: Date;
  ultimoCambioEstadoEn: Date;
  primeraRespuestaEn: Date | null;
  resueltoEn: Date | null;
  cerradoEn: Date | null;
  readonly createdAt: Date;
  updatedAt: Date;
  historialEstados: CambioEstado[];
  archivado: boolean;
  /** Solo lectura en la práctica: ver `TicketProps.conPlatica`. */
  conPlatica: boolean;
  /** Ver `TicketProps.preTicket`. */
  preTicket: boolean;
  /** Ver `TicketProps.empresaPorCrear`. */
  empresaPorCrear: boolean;
  eliminadoPorAdmin: boolean;

  constructor(props: TicketProps) {
    this.id = props.id;
    this.numero = props.numero;
    this.asunto = props.asunto.trim();
    // Saneada aquí (no solo en `crear`) para que TODO camino que reconstruya un Ticket —
    // lectura de Firestore, migración, etc. — tenga la misma garantía de invariante.
    this.descripcion = sanitizarDescripcionHtml(props.descripcion);
    this.tipo = props.tipo;
    this.sistema = props.sistema ?? null;
    this.distribuidor = normalizarDistribuidor(props.distribuidor);
    this.estado = props.estado;
    this.prioridad = parsePrioridad(props.prioridad);
    this.grupo = props.grupo ?? null;
    this.canal = props.canal;

    this.empresaId = props.empresaId ?? null;
    this.empresaNombre = props.empresaNombre ? nombreEmpresa(props.empresaNombre) : null;
    this.contactoId = props.contactoId ?? null;
    this.contactoNombre = props.contactoNombre ? nombrePersona(props.contactoNombre) : null;
    this.contactoCorreo = props.contactoCorreo ?? null;

    this.agenteAsignadoUid = props.agenteAsignadoUid ?? null;
    this.agenteAsignadoNombre = props.agenteAsignadoNombre ?? null;

    this.solicitadoPor = props.solicitadoPor?.trim() || null;
    this.canalizadoA = props.canalizadoA?.trim() || null;
    this.notasInternas = props.notasInternas?.trim() || null;
    this.cc = (props.cc ?? []).map((c) => c.trim()).filter(Boolean);
    this.cco = (props.cco ?? []).map((c) => c.trim()).filter(Boolean);
    this.satisfaccion = props.satisfaccion ?? null;

    this.origenPublicoId = props.origenPublicoId ?? null;
    this.solicitanteUid = props.solicitanteUid ?? null;
    this.creadoPorUid = props.creadoPorUid ?? null;

    const abierto = props.abiertoEn ?? new Date();
    this.abiertoEn = abierto;
    this.ultimoCambioEstadoEn = props.ultimoCambioEstadoEn ?? abierto;
    this.primeraRespuestaEn = props.primeraRespuestaEn ?? null;
    this.resueltoEn = props.resueltoEn ?? null;
    this.cerradoEn = props.cerradoEn ?? null;
    this.createdAt = props.createdAt ?? abierto;
    this.updatedAt = props.updatedAt ?? this.createdAt;
    this.historialEstados = props.historialEstados ?? [{ estado: props.estado, at: abierto }];

    this.tiempoTrabajadoMs = props.tiempoTrabajadoMs ?? 0;
    this.tiempoTrabajadoManualMs =
      typeof props.tiempoTrabajadoManualMs === 'number' && props.tiempoTrabajadoManualMs >= 0
        ? props.tiempoTrabajadoManualMs
        : null;
    this.sla = {
      horasResolucion: props.sla?.horasResolucion ?? SLA_HORAS_POR_DEFECTO[this.prioridad],
      pausadoDesde: props.sla?.pausadoDesde ?? (esEstadoPausaSla(props.estado) ? abierto : null),
      msPausadoTotal: props.sla?.msPausadoTotal ?? 0,
    };
    this.facturacion = {
      requiere: props.facturacion?.requiere ?? false,
      // Respaldo al esquema viejo (`facturacion.facturado: boolean`) para tickets ya guardados.
      estado: sanearEstadoFacturacion(props.facturacion?.estado, props.facturacion?.facturado),
      notificadaEn: props.facturacion?.notificadaEn ?? null,
      folio: props.facturacion?.folio?.trim() || null,
      nota: props.facturacion?.nota?.trim() || null,
    };
    this.agenda = sanearAgenda(props.agenda);
    this.archivado = props.archivado ?? false;
    this.conPlatica = props.conPlatica ?? false;
    this.preTicket = props.preTicket ?? false;
    this.empresaPorCrear = (props.empresaPorCrear ?? false) && !props.empresaId && !!props.empresaNombre?.trim();
    this.eliminadoPorAdmin = props.eliminadoPorAdmin ?? false;
  }

  /** Id del marcador de un ticket: aparte del ticket real, que sigue vivo en la papelera. */
  static idMarcador(ticketId: string): string {
    return `${ticketId}-eliminado`;
  }

  /**
   * Marcador que ocupa el folio de un ticket mandado a la papelera, como en el CRM viejo: la
   * lista sigue sin huecos y el orden por folio/fecha se conserva. El ticket real queda intacto
   * en la papelera; al restaurarlo, el marcador se quita.
   */
  static marcadorDe(original: Ticket, ahora: Date): Ticket {
    return new Ticket({
      id: Ticket.idMarcador(original.id),
      numero: original.numero,
      asunto: 'Ticket eliminado por administrador',
      descripcion: '<p>Ticket eliminado por el administrador. Se conserva el folio para mantener la numeración consecutiva.</p>',
      tipo: original.tipo,
      estado: 'Cerrado',
      prioridad: original.prioridad,
      canal: original.canal,
      facturacion: { estado: 'no_aplica' },
      abiertoEn: original.abiertoEn,
      cerradoEn: ahora,
      createdAt: original.createdAt,
      updatedAt: ahora,
      historialEstados: [{ estado: 'Cerrado', at: ahora }],
      eliminadoPorAdmin: true,
    });
  }

  // ── Fábrica ────────────────────────────────────────────────────────────────
  static crear(input: {
    id: string;
    numero: number;
    asunto: string;
    descripcion: string;
    tipo: string;
    prioridad: Prioridad;
    estadoInicial: string;
    canal: CanalTicket;
    sistema?: string | null;
    distribuidor?: string | null;
    grupo?: string | null;
    empresaId?: string | null;
    empresaNombre?: string | null;
    contactoId?: string | null;
    contactoNombre?: string | null;
    contactoCorreo?: string | null;
    solicitadoPor?: string | null;
    canalizadoA?: string | null;
    notasInternas?: string | null;
    cc?: string[];
    cco?: string[];
    solicitanteUid?: string | null;
    creadoPorUid?: string | null;
    origenPublicoId?: string | null;
    requiereFacturacion?: boolean;
    /** Si se omite, se infiere de `requiereFacturacion` (no_facturado si requiere, si no no_aplica). */
    estadoFacturacion?: EstadoFacturacion;
    agenda?: AgendaTicket | null;
    horasSla?: number;
    preTicket?: boolean;
    empresaPorCrear?: boolean;
    ahora: Date;
  }): Ticket {
    if (input.asunto.trim().length < 3) {
      throw new ValidationError('El asunto es muy corto', { asunto: 'Mínimo 3 caracteres' });
    }
    if (descripcionATextoPlano(input.descripcion).length < 5) {
      throw new ValidationError('Describe el problema', { descripcion: 'Mínimo 5 caracteres' });
    }
    return new Ticket({
      ...input,
      estado: input.estadoInicial,
      abiertoEn: input.ahora,
      ultimoCambioEstadoEn: input.ahora,
      sla: { horasResolucion: input.horasSla ?? SLA_HORAS_POR_DEFECTO[input.prioridad] },
      facturacion: {
        requiere: input.requiereFacturacion ?? false,
        estado: input.estadoFacturacion ?? (input.requiereFacturacion ? 'no_facturado' : 'no_aplica'),
      },
      historialEstados: [{ estado: input.estadoInicial, at: input.ahora }],
    });
  }

  // ── Estado ─────────────────────────────────────────────────────────────────
  get estaAbierto(): boolean {
    return !esEstadoFinal(this.estado);
  }

  cambiarEstado(nuevo: string, catalogo: readonly string[], ahora: Date): ResultadoCambioEstado {
    validarTransicion(this.estado, nuevo, catalogo);
    const anterior = this.estado;

    this.acumularTiempoYPausa(anterior, nuevo, ahora);

    this.estado = nuevo;
    this.ultimoCambioEstadoEn = ahora;
    this.historialEstados.push({ estado: nuevo, at: ahora });
    this.updatedAt = ahora;

    if (esEstadoResuelto(nuevo)) {
      this.resueltoEn ??= ahora;
    } else {
      this.resueltoEn = null; // se reabrió
    }
    if (esEstadoCerrado(nuevo)) {
      this.cerradoEn ??= ahora;
      this.resueltoEn ??= ahora;
    } else {
      this.cerradoEn = null;
    }

    return {
      anterior,
      nuevo,
      quedoResuelto: esEstadoResuelto(nuevo),
      quedoCerrado: esEstadoCerrado(nuevo),
    };
  }

  private acumularTiempoYPausa(anterior: string, nuevo: string, ahora: Date): void {
    const transcurrido = Math.max(0, ahora.getTime() - this.ultimoCambioEstadoEn.getTime());
    if (!esEstadoEspera(anterior) && !esEstadoFinal(anterior)) {
      this.tiempoTrabajadoMs += transcurrido;
    }

    const eraPausa = esEstadoPausaSla(anterior);
    const seraPausa = esEstadoPausaSla(nuevo);
    if (!eraPausa && seraPausa) {
      this.sla.pausadoDesde = ahora;
    } else if (eraPausa && !seraPausa && this.sla.pausadoDesde) {
      this.sla.msPausadoTotal += Math.max(0, ahora.getTime() - this.sla.pausadoDesde.getTime());
      this.sla.pausadoDesde = null;
    }
  }

  // ── Asignación ─────────────────────────────────────────────────────────────
  asignar(agenteUid: string, agenteNombre: string, ahora: Date): void {
    if (this.agenteAsignadoUid === agenteUid) {
      throw new ConflictError(`El ticket ya está asignado a ${agenteNombre}`);
    }
    this.agenteAsignadoUid = agenteUid;
    this.agenteAsignadoNombre = agenteNombre;
    this.updatedAt = ahora;
  }

  /** 🆕 Ya se dio de alta su empresa: el ticket queda ligado a ella y deja de estar «por crear». */
  ligarEmpresa(empresaId: string, empresaNombre: string, ahora: Date): void {
    this.empresaId = empresaId;
    this.empresaNombre = nombreEmpresa(empresaNombre);
    this.empresaPorCrear = false;
    this.updatedAt = ahora;
  }

  /** El pre-ticket ya se revisó: queda como ticket normal. */
  confirmarPreTicket(): void {
    this.preTicket = false;
  }

  /** 📝 Lo regresa a EN REVISIÓN (pendiente de revisar antes de darlo por bueno). */
  ponerEnRevision(ahora: Date): void {
    this.preTicket = true;
    this.updatedAt = ahora;
  }

  desasignar(ahora: Date): void {
    this.agenteAsignadoUid = null;
    this.agenteAsignadoNombre = null;
    this.updatedAt = ahora;
  }

  registrarPrimeraRespuesta(ahora: Date): void {
    this.primeraRespuestaEn ??= ahora;
    this.updatedAt = ahora;
  }

  /** Edita los datos del ticket (lo que se captura al crearlo). Estado, agente, facturación y
   *  agenda tienen sus propios métodos, porque disparan efectos (SLA, avisos, carga). */
  editarDatos(
    datos: {
      asunto: string;
      descripcion: string;
      tipo: string;
      sistema: string | null;
      /** Ausente = no se toca (p. ej. quien solo puede ver su distribuidor no lo cambia). */
      distribuidor?: string | null;
      prioridad: Prioridad;
      grupo: string | null;
      empresaId: string | null;
      empresaNombre: string | null;
      contactoNombre: string | null;
      contactoCorreo: string | null;
      cc: string[];
      cco: string[];
      /** Horas de SLA de la nueva prioridad, si cambió. */
      horasSla?: number;
    },
    ahora: Date,
  ): void {
    if (datos.asunto.trim().length < 3) {
      throw new ValidationError('El asunto es muy corto', { asunto: 'Mínimo 3 caracteres' });
    }
    if (descripcionATextoPlano(datos.descripcion).length < 5 && !datos.descripcion.includes('<img')) {
      throw new ValidationError('Describe el problema', { descripcion: 'Mínimo 5 caracteres' });
    }
    if (datos.prioridad !== this.prioridad && datos.horasSla) this.sla.horasResolucion = datos.horasSla;
    this.asunto = datos.asunto.trim();
    this.descripcion = sanitizarDescripcionHtml(datos.descripcion);
    this.tipo = datos.tipo;
    this.sistema = datos.sistema?.trim() || null;
    if (datos.distribuidor !== undefined) this.distribuidor = normalizarDistribuidor(datos.distribuidor);
    this.prioridad = datos.prioridad;
    this.grupo = datos.grupo?.trim() || null;
    const nombreAntes = this.empresaNombre;
    this.empresaId = datos.empresaId;
    this.empresaNombre = datos.empresaNombre?.trim() ? nombreEmpresa(datos.empresaNombre) : null;
    // 🆕 Ligado a una empresa (o sin empresa) ya no está «por crear»; un nombre nuevo escrito a
    // mano que no existe sí lo queda. Si el nombre no cambió, se respeta lo que tenía.
    if (this.empresaId || !this.empresaNombre) this.empresaPorCrear = false;
    else if (this.empresaNombre !== nombreAntes) this.empresaPorCrear = true;
    this.contactoNombre = datos.contactoNombre?.trim() ? nombrePersona(datos.contactoNombre) : null;
    this.contactoCorreo = datos.contactoCorreo?.trim().toLowerCase() || null;
    this.cc = datos.cc.map((c) => c.trim()).filter(Boolean);
    this.cco = datos.cco.map((c) => c.trim()).filter(Boolean);
    this.updatedAt = ahora;
  }

  /** Actualiza los campos de gestión interna del ticket (solicitado por / canalizado a / notas). */
  actualizarGestion(
    datos: { solicitadoPor?: string; canalizadoA?: string; notasInternas?: string },
    ahora: Date,
  ): void {
    if (datos.solicitadoPor !== undefined) this.solicitadoPor = datos.solicitadoPor.trim() || null;
    if (datos.canalizadoA !== undefined) this.canalizadoA = datos.canalizadoA.trim() || null;
    if (datos.notasInternas !== undefined) this.notasInternas = datos.notasInternas.trim() || null;
    this.updatedAt = ahora;
  }

  cambiarEstadoFacturacion(estado: EstadoFacturacion, ahora: Date): void {
    this.facturacion.estado = estado;
    this.updatedAt = ahora;
  }

  /** 🧾 Guarda (o borra, con vacío) el folio de la factura. */
  fijarFolioFactura(folio: string | null | undefined, ahora: Date): void {
    this.facturacion.folio = (folio ?? '').trim().slice(0, 60) || null;
    this.updatedAt = ahora;
  }

  /** 📝 Guarda (o borra, con vacío) la nota al cliente de la factura. */
  fijarNotaFactura(nota: string | null | undefined, ahora: Date): void {
    this.facturacion.nota = (nota ?? '').trim().slice(0, 1000) || null;
    this.updatedAt = ahora;
  }

  // ── Agenda ("📅 Programar atención") ───────────────────────────────────────
  programarAtencion(agenda: AgendaTicket, ahora: Date): void {
    this.agenda = agenda;
    this.updatedAt = ahora;
  }

  cancelarAgenda(ahora: Date): void {
    this.agenda = null;
    this.updatedAt = ahora;
  }

  /** La fecha/hora programada, o `null` si el ticket no tiene agenda. */
  get fechaHoraProgramada(): Date | null {
    return this.agenda ? fechaHoraAgenda(this.agenda) : null;
  }

  /** `true` si tiene una fecha programada que ya pasó y el ticket sigue abierto. */
  agendaVencida(ahora: Date): boolean {
    const cuando = this.fechaHoraProgramada;
    return cuando !== null && this.estaAbierto && cuando.getTime() < ahora.getTime();
  }

  // ── Línea de tiempo / tiempo trabajado ────────────────────────────────────
  /** Los tramos de la línea de tiempo: un tramo por cambio de estado, con su duración. */
  lineaDeTiempo(ahora: Date): TramoEstado[] {
    const finAbierto = esEstadoFinal(this.estado) ? this.ultimoCambioEstadoEn : ahora;
    return this.historialEstados.map((h, i) => {
      const siguiente = this.historialEstados[i + 1];
      const hasta = siguiente ? siguiente.at : finAbierto;
      return {
        estado: h.estado,
        desde: h.at,
        hasta,
        ms: Math.max(0, hasta.getTime() - h.at.getTime()),
        cuenta: !esEstadoEspera(h.estado) && !esEstadoFinal(h.estado),
      };
    });
  }

  /** Suma de los tramos que cuentan (tiempo trabajado según la línea de tiempo). */
  tiempoTrabajadoCalculadoMs(ahora: Date): number {
    return this.lineaDeTiempo(ahora).reduce((acc, t) => acc + (t.cuenta ? t.ms : 0), 0);
  }

  /** El tiempo trabajado que se muestra/factura: el ajuste manual si existe, si no el calculado. */
  tiempoTrabajadoEfectivoMs(ahora: Date): number {
    return this.tiempoTrabajadoManualMs ?? this.tiempoTrabajadoCalculadoMs(ahora);
  }

  /** Agrega una línea al final de la descripción (p. ej. el tiempo trabajado antes de cerrar). */
  agregarADescripcion(texto: string): void {
    this.descripcion = `${this.descripcion}\n\n${texto}`.trim();
  }

  /** Fija (o quita, con `null`) el ajuste manual del tiempo trabajado. */
  ajustarTiempoManual(ms: number | null, ahora: Date): void {
    this.tiempoTrabajadoManualMs = typeof ms === 'number' && ms >= 0 ? Math.round(ms) : null;
    this.updatedAt = ahora;
  }

  archivar(ahora: Date): void {
    this.archivado = true;
    this.updatedAt = ahora;
  }
  restaurar(ahora: Date): void {
    this.archivado = false;
    this.updatedAt = ahora;
  }

  // ── SLA ────────────────────────────────────────────────────────────────────
  /** Desde cuándo cuenta el SLA: la fecha programada para atenderlo o, si no hay, cuando se abrió. */
  get slaDesde(): Date {
    const programada = this.fechaHoraProgramada;
    return programada && programada > this.abiertoEn ? programada : this.abiertoEn;
  }

  /** `true` si está programado para más adelante y su SLA todavía no empieza a contar. */
  slaPorEmpezar(ahora: Date): boolean {
    return this.estaAbierto && this.slaDesde > ahora;
  }

  /** Milisegundos "de reloj SLA" consumidos hasta `ahora` (descontando pausas). */
  slaConsumidoMs(ahora: Date): number {
    const fin = this.resueltoEn ?? ahora;
    const desde = this.slaDesde;
    if (desde > this.abiertoEn) {
      // Programado: de las pausas solo se descuenta lo que cayó después de la fecha programada.
      const enVentana = (a: Date, b: Date): number =>
        Math.max(0, Math.min(b.getTime(), fin.getTime()) - Math.max(a.getTime(), desde.getTime()));
      const pausado = this.lineaDeTiempo(ahora)
        .filter((t) => esEstadoPausaSla(t.estado))
        .reduce((acc, t) => acc + enVentana(t.desde, t.hasta), 0);
      return Math.max(0, enVentana(desde, fin) - pausado);
    }
    const bruto = Math.max(0, fin.getTime() - this.abiertoEn.getTime());
    const pausaEnCurso =
      this.sla.pausadoDesde && !this.resueltoEn
        ? Math.max(0, ahora.getTime() - this.sla.pausadoDesde.getTime())
        : 0;
    return Math.max(0, bruto - this.sla.msPausadoTotal - pausaEnCurso);
  }

  slaObjetivoMs(): number {
    return this.sla.horasResolucion * 3_600_000;
  }

  estaVencido(ahora: Date): boolean {
    if (esEstadoResuelto(this.estado) || esEstadoCerrado(this.estado)) return false;
    return this.slaConsumidoMs(ahora) > this.slaObjetivoMs();
  }

  /** ms restantes antes de incumplir el SLA (negativo si ya venció). */
  slaRestanteMs(ahora: Date): number {
    return this.slaObjetivoMs() - this.slaConsumidoMs(ahora);
  }

  get esResuelto(): boolean {
    return esEstadoResuelto(this.estado);
  }
  get esCerrado(): boolean {
    return esEstadoCerrado(this.estado);
  }

  /** ¿El estado actual está fuera del catálogo dado? (para avisos de UI) */
  estadoFueraDeCatalogo(catalogo: readonly string[]): boolean {
    return !catalogo.some((e) => slugEstado(e) === slugEstado(this.estado));
  }

  /** Registra (o corrige) la calificación del cliente. */
  calificar(calificacion: number, comentario: string | null, ahora: Date): void {
    const c = Math.round(calificacion);
    if (!(c >= 1 && c <= 5)) throw new ValidationError('Calificación inválida', { calificacion: 'De 1 a 5' });
    this.satisfaccion = { calificacion: c, comentario: comentario?.trim().slice(0, 1000) || null, at: ahora };
  }
}

/**
 * Búsqueda libre del listado: asunto, #, empresa, contacto y agente. Por palabras, sin
 * mayúsculas, acentos ni signos: «tere cazola mid» encuentra «TERE CAZOLA - MID» (cada palabra
 * debe estar en algún campo, en cualquier orden). Sin palabras (solo signos) no filtra.
 */
export function coincideTexto(t: Pick<Ticket, 'asunto' | 'numero' | 'empresaNombre' | 'contactoNombre' | 'agenteAsignadoNombre'>, texto: string): boolean {
  const palabras = palabrasNombre(texto);
  if (!palabras.length) return true;
  const campos = [t.asunto, String(t.numero), t.empresaNombre, t.contactoNombre, t.agenteAsignadoNombre].map((v) =>
    palabrasNombre(v).join(' '),
  );
  return palabras.every((p) => campos.some((c) => c.includes(p)));
}

/** Palabras de un nombre para compararlo: minúsculas, sin acentos ni signos. */
function palabrasNombre(nombre: string | null | undefined): string[] {
  return (nombre ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9ñ]+/)
    .filter(Boolean);
}

/**
 * ¿Dos nombres se refieren a la misma persona? "DIEGO" = "Diego Armando" = "diego armando": todas
 * las palabras del más corto están en el más largo (el CRM viejo guarda unas veces el nombre
 * corto y otras el completo). Por palabras, no por subcadena, para que "Ana" no calce "Mariana".
 */
export function nombresCoinciden(a: string | null | undefined, b: string | null | undefined): boolean {
  const pa = palabrasNombre(a);
  const pb = palabrasNombre(b);
  if (!pa.length || !pb.length) return false;
  const [corto, largo] = pa.length <= pb.length ? [pa, new Set(pb)] : [pb, new Set(pa)];
  return corto.every((p) => largo.has(p));
}

type TicketAsignacion = Pick<Ticket, 'agenteAsignadoUid' | 'agenteAsignadoNombre' | 'canalizadoA'>;

/**
 * ¿El ticket es de este agente? Por uid, o por nombre en "Agente" o en "Canalizado a" — los
 * tickets migrados del CRM viejo solo traen el nombre (sin uid), y allá la mayoría se asignaba
 * escribiendo a la persona en "Canalizado a".
 */
export function ticketEsDeAgente(t: TicketAsignacion, agente: { uid: string; nombre: string }): boolean {
  if (t.agenteAsignadoUid && t.agenteAsignadoUid === agente.uid) return true;
  return nombresCoinciden(t.agenteAsignadoNombre, agente.nombre) || nombresCoinciden(t.canalizadoA, agente.nombre);
}

/** ¿Nadie tiene el ticket todavía? (sin agente ni "Canalizado a"). */
export function ticketSinNadieAsignado(t: TicketAsignacion): boolean {
  return !t.agenteAsignadoUid && !t.agenteAsignadoNombre?.trim() && !t.canalizadoA?.trim();
}

/**
 * ¿Cualquier agente puede tomar el ticket? Si nadie lo tiene, o si su "Agente" es un admin y
 * todavía no se canalizó a nadie: es el caso normal de «un admin lo captura y luego se reparte»
 * (el Agente se queda con quien lo levantó). En cuanto se canaliza, ya es solo de esa persona.
 */
export function ticketDisponibleParaEquipo(
  t: TicketAsignacion,
  admins: readonly { uid: string; nombre: string }[] = [],
): boolean {
  if (ticketSinNadieAsignado(t)) return true;
  if (t.canalizadoA?.trim()) return false;
  return admins.some((a) => ticketEsDeAgente({ ...t, canalizadoA: null }, a));
}
