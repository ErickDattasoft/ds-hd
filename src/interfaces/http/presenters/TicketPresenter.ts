import type { Ticket } from '../../../core/entities/Ticket.js';
import { esEstadoCerrado, esEstadoFinal, esEstadoResuelto } from '../../../core/entities/value-objects/EstadoTicket.js';
import { ZONA_MEXICO } from '../../../core/entities/value-objects/horaMexico.js';
import { etiquetaFacturacion, esFacturacionCompletada } from '../../../core/entities/value-objects/EstadoFacturacion.js';

const FMT_SLA = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: ZONA_MEXICO });
const FMT_SLA_CORTO = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: ZONA_MEXICO });

function duracion(ms: number): string {
  const seg = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(seg / 3600);
  const m = Math.floor((seg % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${seg}s`;
}

/** Horas como en el CRM viejo: «5h», «1d 3h», «2d». */
function duracionCorta(ms: number): string {
  const horas = Math.max(0, Math.round(ms / 3_600_000));
  if (horas < 24) return `${horas}h`;
  const d = Math.floor(horas / 24);
  const h = horas % 24;
  return h ? `${d}d ${h}h` : `${d}d`;
}

export interface TicketVM {
  id: string;
  /** Respuesta del cliente que nadie del equipo ha visto (buzón 🔔); resalta la fila. */
  respuestaSinLeer?: { autorNombre: string; extracto: string } | null;
  /** Pre-ticket de la captura rápida, por revisar. */
  preTicket: boolean;
  /** Marcador «Ticket eliminado por administrador» que ocupa el folio de uno en la papelera. */
  eliminadoPorAdmin: boolean;
  /** 🆕 «Sin empresa creada» (ver `TicketProps.empresaPorCrear`). */
  empresaPorCrear: boolean;
  /** Hay a quién mandarle el correo al aceptar la revisión (correo de contacto y empresa dada de alta). */
  puedeCorreoCliente: boolean;
  numero: number;
  asunto: string;
  estado: string;
  prioridad: string;
  tipo: string;
  sistema: string | null;
  grupo: string | null;
  empresaNombre: string | null;
  distribuidor: string;
  contactoNombre: string | null;
  agenteAsignadoNombre: string | null;
  agenteAsignadoUid: string | null;
  canal: string;
  abierto: boolean;
  slaEstado: 'ok' | 'por-vencer' | 'vencido' | 'na';
  slaTexto: string;
  /** Programado para más adelante: el SLA empieza a contar en esa fecha. */
  slaPorEmpezar: boolean;
  /** Badge corto bajo la prioridad, como el viejo: «⏰ +3h SLA», «⚠️ 2h», «✅ 1d 4h» ('' si ya terminó). */
  slaCorto: string;
  /** Tiempo trabajado efectivo (ajuste manual si existe, si no el calculado). */
  tiempoTrabajado: string;
  /** El cálculo automático, para mostrar entre paréntesis cuando hay ajuste manual. */
  tiempoTrabajadoAuto: string;
  tiempoEsManual: boolean;
  /** Línea de tiempo visual: un tramo por cambio de estado. */
  lineaDeTiempo: { estado: string; desdeIso: string; duracion: string; cuenta: boolean }[];
  /** Total facturable — visible cuando el ticket está resuelto/cerrado. */
  totalFacturable: { texto: string; clase: 'consultoria' | 'referencia'; visible: boolean };
  abiertoEnIso: string;
  facturacion: {
    estado: string;
    etiqueta: string;
    /** Clase de badge para colorear el total facturable — `null` = sin marcar (no aplica). */
    clase: 'ok' | 'info' | 'warning' | null;
    /** 🧾 Folio de la factura, si lo capturaron. */
    folio: string | null;
  };
  /** Programación de atención, o `null` si el ticket no tiene agenda. */
  agenda: {
    fecha: string;
    hora: string;
    recordatorioWhatsapp: boolean;
    /** Quién del equipo recibe el recordatorio; vacío = todos. */
    destinatarios: string[];
    texto: string;
    /** `true` si la fecha ya pasó y el ticket sigue abierto (badge en rojo). */
    vencida: boolean;
  } | null;
}

/** Convierte un Ticket de dominio en un view model para las plantillas (vistas "tontas"). */
export function ticketVM(t: Ticket, ahora: Date): TicketVM {
  const final = esEstadoFinal(t.estado);
  const restante = t.slaRestanteMs(ahora);
  const porEmpezar = !final && t.slaPorEmpezar(ahora);
  let slaEstado: TicketVM['slaEstado'] = 'ok';
  let slaTexto = '';
  if (final) {
    slaEstado = 'na';
    slaTexto = t.resueltoEn ? 'Resuelto' : '—';
  } else if (porEmpezar) {
    slaTexto = `📅 Programado: cuenta desde el ${FMT_SLA.format(t.slaDesde)}`;
  } else if (restante < 0) {
    slaEstado = 'vencido';
    slaTexto = `Vencido hace ${duracion(-restante)}`;
  } else if (restante < 0.2 * t.slaObjetivoMs()) {
    // Como el CRM viejo: amarillo al consumir el 80% del tiempo.
    slaEstado = 'por-vencer';
    slaTexto = `Vence en ${duracion(restante)}`;
  } else {
    slaTexto = `${duracion(restante)} restantes`;
  }

  const slaCorto =
    slaEstado === 'na' ? '' : porEmpezar ? `📅 Programado ${FMT_SLA_CORTO.format(t.slaDesde)}` : slaEstado === 'vencido' ? `⏰ +${duracionCorta(-restante)} SLA` : `${slaEstado === 'por-vencer' ? '⚠️' : '✅'} ${duracionCorta(restante)}`;

  return {
    slaCorto,
    id: t.id,
    numero: t.numero,
    asunto: t.asunto,
    preTicket: t.preTicket,
    eliminadoPorAdmin: t.eliminadoPorAdmin,
    empresaPorCrear: t.empresaPorCrear,
    puedeCorreoCliente: !!t.contactoCorreo && !t.empresaPorCrear,
    estado: t.estado,
    prioridad: t.prioridad,
    tipo: t.tipo,
    sistema: t.sistema,
    grupo: t.grupo,
    empresaNombre: t.empresaNombre,
    distribuidor: t.distribuidor,
    contactoNombre: t.contactoNombre,
    agenteAsignadoNombre: t.agenteAsignadoNombre,
    agenteAsignadoUid: t.agenteAsignadoUid,
    canal: t.canal,
    abierto: !final,
    slaEstado,
    slaTexto,
    slaPorEmpezar: porEmpezar,
    tiempoTrabajado: duracion(t.tiempoTrabajadoEfectivoMs(ahora)),
    tiempoTrabajadoAuto: duracion(t.tiempoTrabajadoCalculadoMs(ahora)),
    tiempoEsManual: t.tiempoTrabajadoManualMs !== null,
    lineaDeTiempo: t.lineaDeTiempo(ahora).map((tr) => ({
      estado: tr.estado,
      desdeIso: tr.desde.toISOString(),
      duracion: duracion(tr.ms),
      cuenta: tr.cuenta,
    })),
    totalFacturable: {
      texto: duracion(t.tiempoTrabajadoEfectivoMs(ahora)),
      clase: t.facturacion.requiere ? 'consultoria' : 'referencia',
      visible: final,
    },
    abiertoEnIso: t.abiertoEn.toISOString(),
    facturacion: {
      estado: t.facturacion.estado,
      etiqueta: etiquetaFacturacion(t.facturacion.estado),
      folio: t.facturacion.folio ?? null,
      clase: esFacturacionCompletada(t.facturacion.estado)
        ? 'ok'
        : t.facturacion.estado === 'en_proceso'
          ? 'info'
          : // En DATTASOFT todo se cobra (salvo «Sin costo»): rojo = ya se terminó (resuelto o
            // cerrado) y sigue «No facturado», sin importar el tipo de ticket.
            t.facturacion.estado === 'no_facturado' && (esEstadoResuelto(t.estado) || esEstadoCerrado(t.estado))
            ? 'warning'
            : null,
    },
    agenda: t.agenda
      ? {
          fecha: t.agenda.fecha,
          hora: t.agenda.hora,
          recordatorioWhatsapp: t.agenda.recordatorioWhatsapp,
          destinatarios: t.agenda.destinatarios ?? [],
          texto: `${t.agenda.fecha} ${t.agenda.hora}`,
          vencida: t.agendaVencida(ahora),
        }
      : null,
  };
}
