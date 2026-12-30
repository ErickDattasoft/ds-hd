import type { ITicketQueries } from '../../core/ports/repositories/ITicketQueries.js';
import type { ICotizacionRepository } from '../../core/ports/repositories/ICotizacionRepository.js';
import type { IEventoRepository, IInscripcionRepository } from '../../core/ports/repositories/IEventoRepository.js';
import { TIPO_EVENTO_ETIQUETA, type Evento } from '../../core/entities/Evento.js';
import { personasQueVanDelLink } from '../eventos/EventoService.js';
import type { ITareaRepository } from '../../core/ports/repositories/ISeguimientoRepository.js';
import type { IBitacoraRepository } from '../../core/ports/repositories/IBitacoraRepository.js';
import type { IEmpresaRepository } from '../../core/ports/repositories/IEmpresaRepository.js';
import type { IVersionRepository } from '../../core/ports/repositories/IVersionRepository.js';
import type { ITicketPublicoRepository } from '../../core/ports/repositories/ITicketPublicoRepository.js';
import type { IClock } from '../../core/ports/services/IClock.js';
import type { SessionUser } from '../shared/SessionUser.js';
import { estadoActualizacion } from '../../core/entities/value-objects/version.js';
import { esEstadoFinal } from '../../core/entities/value-objects/EstadoTicket.js';
import type { IContactoRepository } from '../../core/ports/repositories/IContactoRepository.js';
import type { AvisarEmpresasService } from '../empresas/AvisarEmpresasService.js';
import { alcanceTickets } from '../tickets/alcance.js';
import { ticketSinNadieAsignado, type Ticket } from '../../core/entities/Ticket.js';

/** Orden de las tarjetas por estado (como las del CRM viejo); los demás van después. */
const ORDEN_ESTADOS = ['Abierto', 'En proceso', 'Pendiente', 'Resuelto', 'Cerrado'];

/** Meses hacia atrás (incluido el actual) que puede cubrir la gráfica de tickets por mes. */
export const MESES_GRAFICA_OPCIONES = [3, 6, 12, 18, 24] as const;
export const MESES_GRAFICA_DEFAULT = 12;

/** Lo que llega de la pantalla → uno de los valores permitidos (si no, 12). */
export function mesesGrafica(v: unknown): number {
  const n = Number(v);
  return (MESES_GRAFICA_OPCIONES as readonly number[]).includes(n) ? n : MESES_GRAFICA_DEFAULT;
}

/** Resumen de licencias en riesgo para el banner y la tarjeta de "avisos pendientes". */
export interface MetricasLicencias {
  /** Total de empresas activas (para el stat del dashboard). */
  totalEmpresas: number;
  /** Empresas activas con al menos una licencia vencida o por vencer. */
  empresasEnRiesgo: number;
  /** Total de licencias vencidas (todas las empresas). */
  vencidas: number;
  /** Total de licencias por vencer (dentro del umbral de aviso). */
  porVencer: number;
  /**
   * Empresas con versiones desactualizadas que AÚN NO se avisaron (el «🔔 Avisos pendientes» del
   * viejo, que abre el mismo filtro que su botón en Empresas).
   */
  avisosPendientes: number;
  /** Licencias que vencen en los próximos 90 días (lista del dashboard del viejo), máx. 6. */
  proximas90: { empresaId: string; empresa: string; sistema: string; dias: number }[];
  /** Empresas más urgentes para el banner (máx. 5). */
  banner: {
    empresaId: string;
    nombre: string;
    vencidas: number;
    porVencer: number;
    diasMin: number;
  }[];
}

/** Lo que la tarjeta «Próximos eventos» enseña de cada evento, para no tener que entrar a él. */
export interface ResumenEventoDashboard {
  id: string;
  titulo: string;
  fechaHora: Date;
  borrador: boolean;
  tipo: string;
  /** Días completos que faltan (0 = hoy). */
  dias: number;
  lugar: string | null;
  /** Felicitaciones y comunicados no piden confirmar: solo se enseña a cuántos se mandó. */
  pideConfirmacion: boolean;
  invitados: number;
  asistiran: number;
  noAsistiran: number;
  pendientes: number;
  abiertas: number;
  /** Registrados por el link abierto (todos, digan que sí o no). */
  registradosLink: number;
  /** Personas que van: confirmados con nombre + los «Sí» del link, cada quien con sus acompañantes. */
  van: number;
}

/** Los registros del link abierto cuestan una lectura cada uno: se guardan unos minutos. */
const INSCRITOS_TTL_MS = 10 * 60_000;
const cacheInscritos = new Map<string, { exp: number; registrados: number; van: number }>();

/** Snapshot de métricas del dashboard, ya acotado al alcance de permisos del actor. */
export interface Metricas {
  tickets: {
    abiertos: number;
    vencidos: number;
    sinAsignar: number;
    creadosSemana: number;
    porEstado: { etiqueta: string; valor: number }[];
    porPrioridad: { etiqueta: string; valor: number }[];
    porMes: { etiqueta: string; valor: number }[];
    /** Todos los tickets (fuera de la papelera) y su conteo por estado, para las tarjetas. */
    total: number;
    porEstadoTodos: { estado: string; valor: number }[];
    recientes: { id: string; numero: number; asunto: string; empresa: string | null; prioridad: string; estado: string; abiertoEn: Date }[];
    /** Abiertos desde hace 5 días o más, los más viejos primero (máx. 6). */
    viejos: { id: string; numero: number; asunto: string; empresa: string | null; agente: string | null; estado: string; dias: number }[];
    /** Cuántos abiertos llevan 5 días o más (la lista solo enseña 6). */
    viejosTotal: number;
    /** «👤 Mis tickets»: abiertos asignados a quien ve el tablero (sale de la misma lectura, sin costo extra). */
    mios: {
      total: number;
      vencidos: number;
      lista: { id: string; numero: number; asunto: string; empresa: string | null; estado: string; vencido: boolean; dias: number; programado: Date | null }[];
    };
  };
  /** Total de contactos activos; `null` si no hay repositorio o permiso. */
  contactosTotal: number | null;
  /** Tareas pendientes de todo el equipo, las que vencen primero (máx. 8). */
  tareasPendientes: { id: string; titulo: string; empresaId: string | null; vence: string | null; asignadoANombre: string | null }[];
  cotizaciones: { porEstado: { etiqueta: string; valor: number }[]; totalAbiertas: number };
  misTareasPendientes: number;
  /** Tickets del buzón público a la espera de aceptar/rechazar (`0` si el actor no ve el buzón). */
  ticketsPublicosPendientes: number;
  proximosEventos: ResumenEventoDashboard[];
  actividadReciente: { at: Date; resumen: string; actorNombre: string | null; modulo: string }[];
  /** `null` si el actor no puede leer empresas. */
  licencias: MetricasLicencias | null;
}

/** Cuenta tickets por mes de creación, los últimos `meses` meses (incluido el actual). */
function agruparPorMes(fechas: Date[], ahora: Date, meses: number): { etiqueta: string; valor: number }[] {
  const buckets: { clave: string; etiqueta: string; valor: number }[] = [];
  for (let i = meses - 1; i >= 0; i--) {
    const d = new Date(ahora.getFullYear(), ahora.getMonth() - i, 1);
    // El año solo se escribe cuando aporta algo (enero, y el primer mes de la serie): en las
    // doce columnas de la gráfica repetirlo en todas no distingue nada y hace que la etiqueta
    // no quepa en la columna.
    const mes = d.toLocaleDateString('es-MX', { month: 'short' }).replace('.', '');
    buckets.push({
      clave: `${d.getFullYear()}-${d.getMonth()}`,
      etiqueta:
        d.getMonth() === 0 || i === meses - 1
          ? `${mes} ${String(d.getFullYear()).slice(2)}`
          : mes,
      valor: 0,
    });
  }
  const indice = new Map(buckets.map((b, i) => [b.clave, i]));
  for (const f of fechas) {
    const i = indice.get(`${f.getFullYear()}-${f.getMonth()}`);
    if (i !== undefined) buckets[i]!.valor += 1;
  }
  return buckets.map(({ etiqueta, valor }) => ({ etiqueta, valor }));
}

/**
 * Tope de segmentos de una gráfica de reparto. Más allá de esto los colores dejan de
 * distinguirse entre sí (y con daltonismo, antes), así que la cola se suma en "Otros" en vez
 * de inventar tonos nuevos.
 */
const MAX_SEGMENTOS = 6;

/**
 * Deja una lista de conteos lista para pintarse como reparto: de mayor a menor y con la cola
 * agrupada en "Otros". Ordenar importa porque el color se asigna por posición, así que lo
 * grande se queda con los tonos que mejor se distinguen.
 */
function enSegmentos(datos: { etiqueta: string; valor: number }[]): { etiqueta: string; valor: number }[] {
  const ordenados = [...datos].filter((d) => d.valor > 0).sort((a, b) => b.valor - a.valor);
  if (ordenados.length <= MAX_SEGMENTOS) return ordenados;
  const cabeza = ordenados.slice(0, MAX_SEGMENTOS - 1);
  const otros = ordenados.slice(MAX_SEGMENTOS - 1).reduce((s, d) => s + d.valor, 0);
  return [...cabeza, { etiqueta: 'Otros', valor: otros }];
}

/** Caso de uso: métricas del dashboard, acotadas al alcance del actor. */
export class ObtenerMetricasService {
  constructor(
    private readonly ticketQueries: ITicketQueries,
    private readonly cotizaciones: ICotizacionRepository,
    private readonly eventos: IEventoRepository,
    private readonly tareas: ITareaRepository,
    private readonly bitacora: IBitacoraRepository,
    private readonly clock: IClock,
    private readonly empresas: IEmpresaRepository,
    private readonly versiones: IVersionRepository,
    private readonly ticketsPublicos: ITicketPublicoRepository,
    private readonly contactos?: IContactoRepository,
    private readonly avisar?: AvisarEmpresasService,
    /** Registros del link abierto de cada evento (sin él, la tarjeta solo cuenta invitaciones). */
    private readonly inscripciones?: IInscripcionRepository,
  ) {}

  async ejecutar(actor: SessionUser, opciones: { mesesGrafica?: number } = {}): Promise<Metricas> {
    const ahora = this.clock.now();
    const haceUnaSemana = new Date(ahora.getTime() - 7 * 86_400_000);
    const alcance = alcanceTickets(actor);
    const puedeVerEmpresas = actor.permisos.includes('empresas:leer');

    const puedeVerBuzon = actor.permisos.includes('tickets:crear');

    const puedeVerTareas = actor.permisos.includes('seguimiento:leer');
    const [conArchivados, contarPorEstado, proximos, misTareas, bita, licencias, publicos, contactosTotal, pendientesEquipo] =
      await Promise.all([
        // Una sola lectura de los tickets (cuota de Firestore): abiertos y no archivados salen de aquí.
        this.ticketQueries.listar({ ...alcance }),
        // Un conteo del servidor por estado (en paralelo) en vez de descargar todas las cotizaciones.
        Promise.all(
          (['borrador', 'enviada', 'aceptada', 'rechazada', 'vencida'] as const).map(async (e) => [e, await this.cotizaciones.contarEnEstado(e)] as const),
        ).then((pares) => Object.fromEntries(pares) as Record<string, number>),
        this.eventos.proximos(ahora, new Date(ahora.getTime() + 30 * 86_400_000), ['publicado', 'borrador']),
        this.tareas.list({ asignadoAUid: actor.uid, completada: false }),
        actor.permisos.includes('bitacora:leer')
          ? this.bitacora.listar({ limite: 12 })
          : Promise.resolve([]),
        puedeVerEmpresas ? this.calcularLicencias(ahora) : Promise.resolve(null),
        puedeVerBuzon ? this.ticketsPublicos.listPendientes() : Promise.resolve([]),
        this.contactos && actor.permisos.includes('contactos:leer')
          ? this.contactos.contar().catch(() => null)
          : Promise.resolve(null),
        puedeVerTareas ? this.tareas.list({ completada: false }) : Promise.resolve([]),
      ]);

    const abiertos = conArchivados.filter((t) => !t.esResuelto && !t.esCerrado);
    const todos = conArchivados.filter((t) => !t.archivado);
    const conteoEstados = new Map<string, number>();
    for (const t of todos) conteoEstados.set(t.estado, (conteoEstados.get(t.estado) ?? 0) + 1);
    const rango = (e: string): number => (ORDEN_ESTADOS.includes(e) ? ORDEN_ESTADOS.indexOf(e) : ORDEN_ESTADOS.length);
    const porEstadoTodos = [...conteoEstados]
      .map(([estado, valor]) => ({ estado, valor }))
      .sort((a, b) => rango(a.estado) - rango(b.estado) || a.estado.localeCompare(b.estado, 'es'));
    const dia = 86_400_000;

    const porEstado = new Map<string, number>();
    const porPrioridad = new Map<string, number>();
    for (const t of abiertos) {
      porEstado.set(t.estado, (porEstado.get(t.estado) ?? 0) + 1);
      porPrioridad.set(t.prioridad, (porPrioridad.get(t.prioridad) ?? 0) + 1);
    }

    return {
      tickets: {
        abiertos: abiertos.length,
        vencidos: abiertos.filter((t) => t.estaVencido(ahora)).length,
        sinAsignar: abiertos.filter(ticketSinNadieAsignado).length,
        creadosSemana: abiertos.filter((t) => t.abiertoEn >= haceUnaSemana).length,
        porEstado: enSegmentos([...porEstado].map(([etiqueta, valor]) => ({ etiqueta, valor }))),
        porPrioridad: enSegmentos([...porPrioridad].map(([etiqueta, valor]) => ({ etiqueta, valor }))),
        porMes: agruparPorMes(
          todos.map((t) => t.abiertoEn),
          ahora,
          mesesGrafica(opciones.mesesGrafica),
        ),
        total: todos.length,
        porEstadoTodos,
        recientes: [...todos]
          .sort((a, b) => b.abiertoEn.getTime() - a.abiertoEn.getTime())
          .slice(0, 8)
          .map((t) => ({
            id: t.id,
            numero: t.numero,
            asunto: t.asunto,
            empresa: t.empresaNombre,
            prioridad: t.prioridad,
            estado: t.estado,
            abiertoEn: t.abiertoEn,
          })),
        mios: misTickets(abiertos, actor.uid, ahora),
        viejos: abiertos
          .filter((t) => !esEstadoFinal(t.estado))
          .map((t) => ({ t, dias: Math.floor((ahora.getTime() - t.abiertoEn.getTime()) / dia) }))
          .filter((x) => x.dias >= 5)
          .sort((a, b) => b.dias - a.dias)
          .slice(0, 6)
          .map(({ t, dias }) => ({
            id: t.id,
            numero: t.numero,
            asunto: t.asunto,
            empresa: t.empresaNombre,
            agente: t.agenteAsignadoNombre,
            estado: t.estado,
            dias,
          })),
        viejosTotal: abiertos.filter(
          (t) => !esEstadoFinal(t.estado) && ahora.getTime() - t.abiertoEn.getTime() >= 5 * dia,
        ).length,
      },
      contactosTotal,
      tareasPendientes: pendientesEquipo
        .filter((t) => !t.completada)
        .slice(0, 8)
        .map((t) => ({
          id: t.id,
          titulo: t.titulo,
          empresaId: t.empresaId,
          vence: t.vence,
          asignadoANombre: t.asignadoANombre,
        })),
      cotizaciones: {
        porEstado: enSegmentos(
          Object.entries(contarPorEstado).map(([etiqueta, valor]) => ({ etiqueta, valor })),
        ),
        totalAbiertas:
          (contarPorEstado.borrador ?? 0) + (contarPorEstado.enviada ?? 0),
      },
      misTareasPendientes: misTareas.filter((t) => !t.completada).length,
      ticketsPublicosPendientes: publicos.length,
      // Los ejemplos 🧪 y los comunicados (no tienen fecha de evento) no cuentan.
      proximosEventos: await Promise.all(
        proximos
          .filter((e) => !e.esPrueba && !e.esComunicado)
          .sort((a, b) => a.fechaHora.getTime() - b.fechaHora.getTime())
          .slice(0, 5)
          .map((e) => this.resumenEvento(e, ahora)),
      ),
      actividadReciente: bita.map((e) => ({
        at: e.at,
        resumen: e.resumen,
        actorNombre: e.actorNombre,
        modulo: e.modulo,
      })),
      licencias,
    };
  }

  /** Resumen de un evento: invitaciones (vienen en su documento) + registros del link abierto. */
  private async resumenEvento(e: Evento, ahora: Date): Promise<ResumenEventoDashboard> {
    const r = e.resumenInvitaciones;
    let link = cacheInscritos.get(e.id);
    if (this.inscripciones && e.pideConfirmacion && (!link || link.exp <= ahora.getTime())) {
      const inscritos = await this.inscripciones.listPorEvento(e.id).catch(() => []);
      link = { exp: ahora.getTime() + INSCRITOS_TTL_MS, registrados: inscritos.length, van: personasQueVanDelLink(inscritos) };
      cacheInscritos.set(e.id, link);
    }
    const hoy0 = new Date(ahora.toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' }) + 'T00:00:00');
    const dia0 = new Date(e.fechaHora.toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' }) + 'T00:00:00');
    return {
      id: e.id,
      titulo: e.titulo,
      fechaHora: e.fechaHora,
      borrador: e.estado === 'borrador',
      tipo: TIPO_EVENTO_ETIQUETA[e.tipo],
      dias: Math.max(0, Math.round((dia0.getTime() - hoy0.getTime()) / 86_400_000)),
      lugar: e.tipo === 'presencial' ? e.lugarNombre?.trim() || null : null,
      pideConfirmacion: e.pideConfirmacion,
      invitados: r.invitados,
      asistiran: r.asistiran,
      noAsistiran: r.noAsistiran,
      pendientes: r.pendientes,
      abiertas: r.abiertas,
      registradosLink: e.pideConfirmacion ? (link?.registrados ?? 0) : 0,
      van: r.personas + (e.pideConfirmacion ? (link?.van ?? 0) : 0),
    };
  }

  /** Banner de licencias por vencer + conteo de "avisos pendientes" (empresas activas). */
  private async calcularLicencias(ahora: Date): Promise<MetricasLicencias> {
    const [empresas, versiones] = await Promise.all([
      this.empresas.list({ activa: true }),
      this.versiones.list(),
    ]);
    const oficial: Record<string, string> = {};
    for (const v of versiones) oficial[v.sistema] = v.versionActual;

    let vencidas = 0;
    let porVencer = 0;
    let empresasEnRiesgo = 0;
    let avisosPendientesRespaldo = 0;
    const candidatas: MetricasLicencias['banner'] = [];
    const proximas90: MetricasLicencias['proximas90'] = [];
    const hoy0 = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());

    for (const empresa of empresas) {
      const riesgo = empresa.licenciasEnRiesgo(ahora);
      const nVencidas = riesgo.filter((l) => l.estado === 'vencida').length;
      const nPorVencer = riesgo.filter((l) => l.estado === 'por_vencer').length;
      const desactualizadas = empresa.sistemasContratados.filter(
        (s) => estadoActualizacion(empresa.versionesInstaladas[s], oficial[s]) === 'desactualizada',
      ).length;

      vencidas += nVencidas;
      porVencer += nPorVencer;
      if (nVencidas || nPorVencer) {
        empresasEnRiesgo += 1;
        candidatas.push({
          empresaId: empresa.id,
          nombre: empresa.nombre,
          vencidas: nVencidas,
          porVencer: nPorVencer,
          diasMin: riesgo[0]?.dias ?? 0,
        });
      }
      if (desactualizadas) avisosPendientesRespaldo += 1;
      for (const s of empresa.sistemasContratados) {
        const fecha = empresa.vigencias[s];
        if (!fecha) continue;
        const dias = Math.ceil((new Date(`${fecha}T00:00:00`).getTime() - hoy0.getTime()) / 86_400_000);
        if (dias >= 0 && dias <= 90) proximas90.push({ empresaId: empresa.id, empresa: empresa.nombre, sistema: s, dias });
      }
    }
    // Sin avisar = misma regla que el botón de Empresas (misma versión oficial ya avisada no cuenta).
    const avisosPendientes = this.avisar
      ? [...(await this.avisar.sinAvisar(empresas, oficial, ahora)).values()].filter((x) => x.versiones > 0).length
      : avisosPendientesRespaldo;
    proximas90.sort((a, b) => a.dias - b.dias);

    candidatas.sort((a, b) => a.diasMin - b.diasMin);
    return {
      totalEmpresas: empresas.length,
      empresasEnRiesgo,
      vencidas,
      porVencer,
      avisosPendientes,
      proximas90: proximas90.slice(0, 6),
      banner: candidatas.slice(0, 5),
    };
  }
}

/** Cuántos tickets asignados caben en el recuadro de arriba del Dashboard. */
const MAX_MIS_TICKETS = 12;

/** «👤 Mis tickets»: los abiertos asignados a `uid`, los más nuevos primero (así el recién asignado siempre sale). */
function misTickets(abiertos: Ticket[], uid: string, ahora: Date): Metricas['tickets']['mios'] {
  const mios = abiertos.filter((t) => t.agenteAsignadoUid === uid && !esEstadoFinal(t.estado));
  const lista = [...mios]
    .sort((a, b) => b.numero - a.numero)
    .slice(0, MAX_MIS_TICKETS)
    .map((t) => ({
      id: t.id,
      numero: t.numero,
      asunto: t.asunto,
      empresa: t.empresaNombre ?? null,
      estado: t.estado,
      vencido: t.estaVencido(ahora),
      dias: Math.max(0, Math.floor((ahora.getTime() - t.abiertoEn.getTime()) / 86_400_000)),
      programado: t.fechaHoraProgramada,
    }));
  return { total: mios.length, vencidos: mios.filter((t) => t.estaVencido(ahora)).length, lista };
}
