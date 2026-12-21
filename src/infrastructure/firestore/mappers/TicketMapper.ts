import { type DocumentData } from 'firebase-admin/firestore';
import { Timestamp } from '../../../core/entities/value-objects/Timestamp.js';
import { Ticket, type CanalTicket, type CambioEstado } from '../../../core/entities/Ticket.js';
import { parsePrioridad } from '../../../core/entities/value-objects/Prioridad.js';
import type { EventoTicket, NotaTicket } from '../../../core/entities/NotaTicket.js';
import { esFacturacionCompletada } from '../../../core/entities/value-objects/EstadoFacturacion.js';

const fecha = (v: unknown): Date | undefined =>
  v instanceof Timestamp ? v.toDate() : v instanceof Date ? v : undefined;
const ts = (d: Date | null | undefined) => (d ? Timestamp.fromDate(d) : null);

/** Traduce entre `Ticket` y el documento `tickets/{id}`. */
export const TicketMapper = {
  toDomain(id: string, d: DocumentData): Ticket {
    const historial: CambioEstado[] = Array.isArray(d.historialEstados)
      ? d.historialEstados.map((h: DocumentData) => ({ estado: String(h.estado), at: fecha(h.at) ?? new Date() }))
      : [];
    return new Ticket({
      id,
      numero: Number(d.numero ?? 0),
      asunto: String(d.asunto ?? ''),
      descripcion: String(d.descripcion ?? ''),
      tipo: String(d.tipo ?? ''),
      sistema: d.sistema ?? null,
      distribuidor: d.distribuidor ?? null,
      estado: String(d.estado ?? 'Abierto'),
      prioridad: parsePrioridad(d.prioridad ?? 'Media'),
      grupo: d.grupo ?? null,
      canal: (d.canal ?? 'interno') as CanalTicket,
      empresaId: d.empresaId ?? null,
      empresaNombre: d.empresaNombre ?? null,
      contactoId: d.contactoId ?? null,
      contactoNombre: d.contactoNombre ?? null,
      contactoCorreo: d.contactoCorreo ?? null,
      agenteAsignadoUid: d.agenteAsignadoUid ?? null,
      agenteAsignadoNombre: d.agenteAsignadoNombre ?? null,
      solicitadoPor: d.solicitadoPor ?? null,
      canalizadoA: d.canalizadoA ?? null,
      notasInternas: d.notasInternas ?? null,
      cc: Array.isArray(d.cc) ? d.cc.map(String) : [],
      cco: Array.isArray(d.cco) ? d.cco.map(String) : [],
      satisfaccion: d.satisfaccion
        ? {
            calificacion: Number(d.satisfaccion.calificacion),
            comentario: d.satisfaccion.comentario ?? null,
            at: fecha(d.satisfaccion.at) ?? new Date(),
          }
        : null,
      origenPublicoId: d.origenPublicoId ?? null,
      solicitanteUid: d.solicitanteUid ?? null,
      creadoPorUid: d.creadoPorUid ?? null,
      tiempoTrabajadoMs: Number(d.tiempoTrabajadoMs ?? 0),
      tiempoTrabajadoManualMs:
        typeof d.tiempoTrabajadoManualMs === 'number' ? d.tiempoTrabajadoManualMs : null,
      sla: {
        horasResolucion: Number(d.sla?.horasResolucion ?? 24),
        pausadoDesde: fecha(d.sla?.pausadoDesde) ?? null,
        msPausadoTotal: Number(d.sla?.msPausadoTotal ?? 0),
      },
      facturacion: {
        requiere: Boolean(d.facturacion?.requiere),
        // `sanearEstadoFacturacion` (constructor de Ticket) resuelve el respaldo al esquema
        // viejo (`facturacion.facturado: boolean`) si `estado` no viene en el documento.
        estado: d.facturacion?.estado,
        facturado: d.facturacion?.facturado,
        notificadaEn: fecha(d.facturacion?.notificadaEn) ?? null,
        folio: typeof d.facturacion?.folio === 'string' ? d.facturacion.folio : null,
        nota: typeof d.facturacion?.nota === 'string' ? d.facturacion.nota : null,
      },
      // `sanearAgenda` (constructor de Ticket) descarta un objeto malformado o ausente.
      agenda: d.agenda ?? null,
      abiertoEn: fecha(d.abiertoEn) ?? new Date(),
      ultimoCambioEstadoEn: fecha(d.ultimoCambioEstadoEn) ?? fecha(d.abiertoEn) ?? new Date(),
      primeraRespuestaEn: fecha(d.primeraRespuestaEn) ?? null,
      resueltoEn: fecha(d.resueltoEn) ?? null,
      cerradoEn: fecha(d.cerradoEn) ?? null,
      createdAt: fecha(d.createdAt) ?? new Date(),
      updatedAt: fecha(d.updatedAt) ?? new Date(),
      historialEstados: historial,
      archivado: Boolean(d.archivado),
      conPlatica: d.conPlatica === true,
      preTicket: d.preTicket === true,
      empresaPorCrear: d.empresaPorCrear === true,
      eliminadoPorAdmin: d.eliminadoPorAdmin === true,
    });
  },

  toDocument(t: Ticket): DocumentData {
    return {
      // Cuándo se escribió por última vez: la copia en memoria de las demás instancias lee SOLO
      // los tickets con este campo más nuevo (ver CacheColecciones), no la colección completa.
      cacheMod: Timestamp.now(),
      numero: t.numero,
      asunto: t.asunto,
      descripcion: t.descripcion,
      tipo: t.tipo,
      sistema: t.sistema,
      distribuidor: t.distribuidor,
      estado: t.estado,
      estadoSlug: t.estado.toLowerCase(),
      prioridad: t.prioridad,
      grupo: t.grupo,
      canal: t.canal,
      empresaId: t.empresaId,
      empresaNombre: t.empresaNombre,
      contactoId: t.contactoId,
      contactoNombre: t.contactoNombre,
      contactoCorreo: t.contactoCorreo,
      agenteAsignadoUid: t.agenteAsignadoUid,
      agenteAsignadoNombre: t.agenteAsignadoNombre,
      solicitadoPor: t.solicitadoPor,
      canalizadoA: t.canalizadoA,
      notasInternas: t.notasInternas,
      preTicket: t.preTicket,
      empresaPorCrear: t.empresaPorCrear,
      cc: t.cc,
      cco: t.cco,
      satisfaccion: t.satisfaccion
        ? { calificacion: t.satisfaccion.calificacion, comentario: t.satisfaccion.comentario, at: ts(t.satisfaccion.at) }
        : null,
      origenPublicoId: t.origenPublicoId,
      solicitanteUid: t.solicitanteUid,
      creadoPorUid: t.creadoPorUid,
      tiempoTrabajadoMs: t.tiempoTrabajadoMs,
      tiempoTrabajadoManualMs: t.tiempoTrabajadoManualMs,
      sla: {
        horasResolucion: t.sla.horasResolucion,
        pausadoDesde: ts(t.sla.pausadoDesde),
        msPausadoTotal: t.sla.msPausadoTotal,
      },
      facturacion: {
        requiere: t.facturacion.requiere,
        estado: t.facturacion.estado,
        // Se sigue escribiendo el booleano viejo por si algún lector sin actualizar lo espera.
        facturado: esFacturacionCompletada(t.facturacion.estado),
        notificadaEn: ts(t.facturacion.notificadaEn),
        folio: t.facturacion.folio ?? null,
        nota: t.facturacion.nota ?? null,
      },
      agenda: t.agenda,
      abiertoEn: Timestamp.fromDate(t.abiertoEn),
      ultimoCambioEstadoEn: Timestamp.fromDate(t.ultimoCambioEstadoEn),
      primeraRespuestaEn: ts(t.primeraRespuestaEn),
      resueltoEn: ts(t.resueltoEn),
      cerradoEn: ts(t.cerradoEn),
      abierto: !t.esResuelto && !t.esCerrado,
      createdAt: Timestamp.fromDate(t.createdAt),
      updatedAt: Timestamp.fromDate(t.updatedAt),
      historialEstados: t.historialEstados.map((h) => ({ estado: h.estado, at: Timestamp.fromDate(h.at) })),
      archivado: t.archivado,
      eliminadoPorAdmin: t.eliminadoPorAdmin,
    };
  },

  notaToDoc(n: NotaTicket): DocumentData {
    return {
      tipo: n.tipo,
      cuerpo: n.cuerpo,
      autorUid: n.autorUid,
      autorNombre: n.autorNombre,
      createdAt: Timestamp.fromDate(n.createdAt),
      ...(n.adjuntoIds?.length ? { adjuntoIds: n.adjuntoIds } : {}),
      ...(n.correoDe ? { correoDe: n.correoDe } : {}),
      ...(n.editadaEn ? { editadaEn: Timestamp.fromDate(n.editadaEn) } : {}),
    };
  },
  notaToDomain(id: string, d: DocumentData): NotaTicket {
    return {
      id,
      tipo: d.tipo === 'interna' ? 'interna' : 'publica',
      cuerpo: String(d.cuerpo ?? ''),
      autorUid: String(d.autorUid ?? ''),
      autorNombre: String(d.autorNombre ?? ''),
      createdAt: fecha(d.createdAt) ?? new Date(),
      ...(Array.isArray(d.adjuntoIds) && d.adjuntoIds.length ? { adjuntoIds: d.adjuntoIds.map(String) } : {}),
      ...(d.correoDe ? { correoDe: String(d.correoDe) } : {}),
      ...(fecha(d.editadaEn) ? { editadaEn: fecha(d.editadaEn)! } : {}),
    };
  },

  eventoToDoc(e: EventoTicket): DocumentData {
    return {
      tipo: e.tipo,
      resumen: e.resumen,
      actorUid: e.actorUid,
      actorNombre: e.actorNombre,
      at: Timestamp.fromDate(e.at),
    };
  },
  eventoToDomain(id: string, d: DocumentData): EventoTicket {
    return {
      id,
      tipo: (d.tipo ?? 'nota') as EventoTicket['tipo'],
      resumen: String(d.resumen ?? ''),
      actorUid: d.actorUid ?? null,
      actorNombre: d.actorNombre ?? null,
      at: fecha(d.at) ?? new Date(),
    };
  },
};
