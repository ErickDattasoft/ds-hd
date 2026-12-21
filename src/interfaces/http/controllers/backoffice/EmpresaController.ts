import type { Request, Response } from 'express';
import type { EmpresaService } from '../../../../application/empresas/EmpresaService.js';
import type { AvisarEmpresasService } from '../../../../application/empresas/AvisarEmpresasService.js';
import type { EmpresaExcelService } from '../../../../application/empresas/EmpresaExcelService.js';
import type { ICotizacionRepository } from '../../../../core/ports/repositories/ICotizacionRepository.js';
import type { FiltrosGuardadosService } from '../../../../application/shared/FiltrosGuardadosService.js';
import type { ContactoService } from '../../../../application/contactos/ContactoService.js';
import type { SeguimientoService } from '../../../../application/seguimiento/SeguimientoService.js';
import type { VersionService } from '../../../../application/versiones/VersionService.js';
import type { ITicketQueries } from '../../../../core/ports/repositories/ITicketQueries.js';
import type { Interaccion, TipoInteraccion } from '../../../../core/entities/Interaccion.js';
import type { Ticket } from '../../../../core/entities/Ticket.js';
import type { IUsuarioRepository } from '../../../../core/ports/repositories/IUsuarioRepository.js';
import type { UnirEmpresasService } from '../../../../application/empresas/UnirEmpresasService.js';
import type { LigarTicketsEmpresaService } from '../../../../application/tickets/LigarTicketsEmpresaService.js';
import { contactosRepetidos } from '../../../../application/empresas/contactosRepetidos.js';
import { totalReferencias } from '../../../../core/ports/repositories/IUnionEmpresasRepository.js';
import { DomainError, ForbiddenError, ValidationError } from '../../../../core/errors/DomainError.js';
import { nombrePersona } from '../../../../core/entities/value-objects/nombres.js';
import type { Contacto } from '../../../../core/entities/Contacto.js';
import { estadoActualizacion } from '../../../../core/entities/value-objects/version.js';
import { formatearLicenciasPendientes } from '../../../../application/empresas/avisos.js';
import { camposDeError } from '../../support/errores.js';

/** Un renglón del historial combinado de la empresa (interacción o ticket). */
interface ItemHistorial {
  tipo: TipoInteraccion | 'ticket';
  fecha: Date;
  texto: string;
  usuario: string | null;
  /** Solo en interacciones registradas a mano (las que se pueden borrar). */
  interaccionId?: string;
  ticketId?: string;
  ticketEstado?: string;
}

/** `YYYY-MM-DD` de hoy en hora de México (valor por defecto de la fecha de una interacción). */
/** Quien es de otro distribuidor solo ve los tickets de ese distribuidor (ver `alcanceTickets`). */
const soloSuDistribuidor = (u: { distribuidor?: string | null }): { distribuidor?: string } =>
  u.distribuidor ? { distribuidor: u.distribuidor } : {};
/** Fila con sistemas desactualizados a la que ya se le avisó de todos. */
const versionesAvisadas = (f: { desactualizadas: number; sinAvisar: { versiones: number } }): boolean =>
  f.desactualizadas > 0 && f.sinAvisar.versiones === 0;
/** Fila con licencias vencidas o por vencer a la que ya se le avisó de todas. */
const licenciasAvisadas = (f: { vencidas: number; porVencer: number; sinAvisar: { licencias: number } }): boolean =>
  f.vencidas + f.porVencer > 0 && f.sinAvisar.licencias === 0;
const hoyIso = (): string => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const lista = (v: unknown): string[] =>
  str(v)
    .split(/\r?\n|,/)
    .map((s) => s.trim())
    .filter(Boolean);

/** Extrae un mapa `{sistema → valor}` de los campos `prefijo:Sistema` del body. */
const mapaConPrefijo = (b: Record<string, unknown>, prefijo: string): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const [clave, valor] of Object.entries(b)) {
    if (clave.startsWith(prefijo) && typeof valor === 'string' && valor.trim()) {
      out[clave.slice(prefijo.length)] = valor.trim();
    }
  }
  return out;
};

/** CRUD de empresas. */
export class EmpresaController {
  constructor(
    private readonly empresas: EmpresaService,
    private readonly contactos: ContactoService,
    private readonly ticketQueries: ITicketQueries,
    private readonly seguimiento: SeguimientoService,
    private readonly versiones: VersionService,
    private readonly avisar: AvisarEmpresasService,
    private readonly excel: EmpresaExcelService,
    private readonly filtrosGuardados: FiltrosGuardadosService,
    private readonly cotizaciones: ICotizacionRepository,
    private readonly usuarios?: IUsuarioRepository,
    private readonly unirSvc?: UnirEmpresasService,
    private readonly ligarTickets?: LigarTicketsEmpresaService,
  ) {}

  listar = async (req: Request, res: Response): Promise<void> => {
    const texto = str(req.query.q);
    const incluirArchivadas = req.query.archivadas === '1';
    // `1`: cualquier pendiente (licencia o versión). `versiones` / `licencias`: los dos botones
    // del CRM viejo, que además dejaban fuera lo que ya se había avisado.
    const pendientes = ['1', 'versiones', 'licencias', 'versiones-avisadas', 'licencias-avisadas'].includes(str(req.query.pendientes))
      ? str(req.query.pendientes)
      : '';
    const soloFavoritas = req.query.favoritas === '1';
    const sistema = str(req.query.sistema);
    const [empresas, versiones, filtrosGuardados, todosLosContactos, enPapelera] = await Promise.all([
      this.empresas.listar({
        ...(texto ? { texto } : {}),
        ...(incluirArchivadas ? {} : { activa: true }),
        ...(soloFavoritas ? { favorita: true } : {}),
        ...(sistema ? { sistema } : {}),
      }),
      this.versiones.listar(),
      this.filtrosGuardados.listar(req.user!, 'empresas'),
      this.contactos.listar({ activo: true }),
      this.empresas.listar({ activa: false }).then((l) => l.length).catch(() => 0),
    ]);
    const oficial = this.mapaOficial(versiones);
    // Contacto principal de cada empresa, para mostrarlo en la lista como en el CRM viejo: el
    // marcado como principal y, si no hay ninguno, el primero de la empresa.
    const contactoPorEmpresa = new Map<string, { nombre: string; email: string | null }>();
    for (const c of todosLosContactos) {
      const actual = contactoPorEmpresa.get(c.empresaId);
      const esPrincipal = empresas.some((e) => e.contactoPrincipalId === c.id);
      if (!actual || esPrincipal) contactoPorEmpresa.set(c.empresaId, { nombre: c.nombre, email: c.email });
    }
    const sistemasDisponibles = [
      ...new Set([
        ...versiones.map((v) => v.sistema),
        ...empresas.flatMap((e) => e.sistemasContratados),
      ]),
    ].sort((a, b) => a.localeCompare(b, 'es'));
    const hoy = new Date();
    const sinAvisar = await this.avisar.sinAvisar(empresas, oficial, hoy);
    let filas = empresas.map((empresa) => {
      const riesgo = empresa.licenciasEnRiesgo(hoy);
      return {
        sinAvisar: sinAvisar.get(empresa.id) ?? { versiones: 0, licencias: 0 },
        empresa,
        contactoPrincipal: contactoPorEmpresa.get(empresa.id) ?? null,
        vencidas: riesgo.filter((l) => l.estado === 'vencida').length,
        porVencer: riesgo.filter((l) => l.estado === 'por_vencer').length,
        desactualizadas: empresa.sistemasContratados.filter(
          (s) => estadoActualizacion(empresa.versionesInstaladas[s], oficial[s]) === 'desactualizada',
        ).length,
        detalleLicencias: riesgo.length ? formatearLicenciasPendientes(empresa, hoy) : '',
      };
    });
    if (pendientes === '1') filas = filas.filter((f) => f.vencidas || f.porVencer || f.desactualizadas);
    else if (pendientes === 'versiones') filas = filas.filter((f) => f.sinAvisar.versiones);
    else if (pendientes === 'licencias') filas = filas.filter((f) => f.sinAvisar.licencias);
    else if (pendientes === 'versiones-avisadas') filas = filas.filter(versionesAvisadas);
    else if (pendientes === 'licencias-avisadas') filas = filas.filter(licenciasAvisadas);
    // Las favoritas van arriba, como en el CRM viejo: marcar una empresa es justamente decir
    // "a esta la quiero a la mano". Dentro de cada grupo se mantiene el orden que ya traía el
    // repositorio, para que la lista no cambie de criterio a media tabla.
    //
    // `orden` guarda la posición ANTES de subir las favoritas: el navegador la usa para
    // reacomodar la fila en el momento de marcarla o desmarcarla (sin recargar) y llegar
    // exactamente a la misma lista que devolvería el servidor.
    const conOrden = filas.map((f, orden) => ({ ...f, orden }));
    conOrden.sort((a, b) => Number(b.empresa.favorita) - Number(a.empresa.favorita));
    // Contadores de los botones de aviso, como en el CRM viejo: cuántas empresas tienen algo
    // pendiente que aún no se les ha avisado, para saber si vale la pena abrirlos.
    const conLicencias = conOrden.filter((f) => f.sinAvisar.licencias).length;
    const conVersiones = conOrden.filter((f) => f.sinAvisar.versiones).length;
    // Y las que tienen pendientes pero ya se les avisó de todo (para reintentar si no les llegó).
    const avisadasLicencias = conOrden.filter(licenciasAvisadas).length;
    const avisadasVersiones = conOrden.filter(versionesAvisadas).length;
    res.render('pages/backoffice/empresas/list', {
      titulo: 'Empresas',
      filas: conOrden,
      conLicencias,
      conVersiones,
      avisadasLicencias,
      avisadasVersiones,
      q: texto,
      incluirArchivadas,
      pendientes,
      soloFavoritas,
      sistema,
      sistemasDisponibles,
      filtrosGuardados,
      enPapelera,
      error: str(req.query.error) || null,
    });
  };

  favoritaPost = async (req: Request, res: Response): Promise<void> => {
    const id = str(req.params.id);
    await this.empresas.alternarFavorita(req.user!, id, req.body?.favorita === 'true');
    // app.js lo manda por fetch: sin redirect para no recargar (y releer) toda la lista.
    if (req.get('X-Requested-With') === 'fetch') {
      res.status(204).end();
      return;
    }
    const volver = str(req.body?.volver);
    res.redirect(volver.startsWith('/app/') ? volver : `/app/empresas/${id}`);
  };

  /** Paso 1: muestra los pendientes de cada empresa para elegir cuáles mencionar. */
  avisarPost = async (req: Request, res: Response): Promise<void> => {
    const { tipo, canal } = this.tipoCanal(req);
    const empresaIds = ([] as string[]).concat(req.body?.empresaIds ?? []).filter(Boolean);
    res.render('pages/backoffice/empresas/avisar-seleccion', {
      titulo: 'Elegir qué avisar',
      tipo,
      canal,
      filas: empresaIds.length ? await this.avisar.pendientes(req.user!, empresaIds, tipo) : [],
    });
  };

  private tipoCanal(req: Request): { tipo: 'versiones' | 'licencias'; canal: 'correo' | 'whatsapp' } {
    const [tipoRaw, canalRaw] = str(req.body?.accion).split('-');
    return {
      tipo: tipoRaw === 'licencias' ? 'licencias' : 'versiones',
      canal: canalRaw === 'whatsapp' ? 'whatsapp' : 'correo',
    };
  }

  /** Paso 2: envía solo los sistemas marcados (`sel_<empresaId>`). */
  avisarConfirmarPost = async (req: Request, res: Response): Promise<void> => {
    const { tipo, canal } = this.tipoCanal(req);
    const b = (req.body ?? {}) as Record<string, unknown>;
    const empresaIds = ([] as string[]).concat((b.empresaIds as string[]) ?? []).filter(Boolean);
    const seleccion: Record<string, string[]> = {};
    for (const id of empresaIds) {
      seleccion[id] = ([] as string[]).concat((b[`sel_${id}`] as string[]) ?? []).filter(Boolean);
    }
    const resultados = empresaIds.length
      ? await this.avisar.ejecutar({ actor: req.user!, empresaIds, tipo, canal, seleccion })
      : [];
    res.render('pages/backoffice/empresas/avisar-resultado', {
      titulo: 'Resultado del aviso',
      tipo,
      canal,
      resultados,
    });
  };

  nuevo = async (req: Request, res: Response): Promise<void> => {
    // «➕ Crear empresa» desde un ticket que la trae escrita a mano: el nombre ya viene puesto.
    const nombre = typeof req.query.nombre === 'string' ? req.query.nombre.trim().slice(0, 200) : '';
    const volverTicket = typeof req.query.ticket === 'string' ? req.query.ticket.slice(0, 80) : '';
    res.render('pages/backoffice/empresas/form', {
      titulo: 'Nueva empresa',
      modo: 'crear',
      valores: { ...(nombre ? { nombre } : {}), ...(volverTicket ? { volverTicket } : {}) },
      catalogoSistemas: await this.catalogoSistemas(),
      errores: {},
    });
  };

  /**
   * Contacto principal capturado en el mismo form de la empresa (alta, o edición de una empresa
   * que aún no tiene contactos) — como el CRM viejo. Opcional: si falla (p. ej. sin permiso
   * contactos:crear), la empresa ya quedó guardada y no se revierte por esto.
   */
  private async crearContactoPrincipal(req: Request, b: Record<string, unknown>, empresaId: string): Promise<void> {
    const contactoNombre = str(b.contactoNombre).trim();
    if (contactoNombre.length < 2) return;
    try {
      const c = await this.contactos.crear(req.user!, {
        nombre: contactoNombre,
        empresaId,
        puesto: str(b.contactoPuesto),
        email: str(b.contactoEmail),
        telefono: str(b.contactoTelefono),
        celular: str(b.contactoCelular),
      });
      // Es quien pide el soporte: queda como contacto principal de la empresa.
      await this.empresas.marcarContactos(req.user!, empresaId, { principal: c.id });
    } catch {
      // opcional — la empresa ya se guardó, no se bloquea el flujo por esto.
    }
  }

  crearPost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    // Si no se dieron teléfono/correo generales de la empresa, se usan los del contacto principal.
    if (!str(b.telefono).trim()) b.telefono = str(b.contactoTelefono).trim() || str(b.contactoCelular).trim();
    if (!str(b.email).trim()) b.email = str(b.contactoEmail).trim();
    try {
      const e = await this.empresas.crear(req.user!, this.datos(b, await this.catalogoSistemas()));
      // Primer contacto opcional en el mismo paso — como el CRM viejo ("Contactos de esta
      // empresa" en su form de alta). Si falla (p. ej. sin permiso contactos:crear), la empresa
      // ya quedó creada; no se revierte por un campo secundario opcional.
      await this.crearContactoPrincipal(req, b, e.id);
      // 🆕 Los tickets «Sin empresa creada» con este nombre quedan ligados a la empresa nueva.
      const ligados = this.ligarTickets ? await this.ligarTickets.ligar(req.user!, { id: e.id, nombre: e.nombre }).catch(() => 0) : 0;
      // Si se creó desde el botón «➕ Crear empresa» de un ticket, se regresa a ese ticket.
      const volver = /^[\w-]{1,80}$/.test(str(b.volverTicket)) ? str(b.volverTicket) : '';
      res.redirect(volver ? `/app/tickets/${volver}?aviso=empresa-ligada` : `/app/empresas/${e.id}${ligados ? `?ligados=${ligados}` : ''}`);
    } catch (err) {
      res.status(422).render('pages/backoffice/empresas/form', {
        titulo: 'Nueva empresa',
        modo: 'crear',
        valores: b,
        catalogoSistemas: await this.catalogoSistemas(),
        errores: camposDeError(err),
      });
    }
  };

  ver = async (req: Request, res: Response): Promise<void> => {
    const id = str(req.params.id);
    const empresa = await this.empresas.obtener(id);
    const filtroHistorial = { desde: str(req.query.hDesde), hasta: str(req.query.hHasta), tipo: str(req.query.hTipo) };
    const puedeVerCotizaciones = req.user!.permisos.includes('cotizaciones:leer');
    const [todosContactos, tickets, todosLosTickets, interacciones, versiones, tareasPendientes, cotizaciones, usuarios] = await Promise.all([
      this.contactos.listar({ empresaId: id }),
      this.ticketQueries.listar({ empresaId: id, limite: 20, archivado: false, ...soloSuDistribuidor(req.user!) }),
      this.ticketQueries.listar({ empresaId: id, ...soloSuDistribuidor(req.user!) }),
      this.seguimiento.interaccionesDe(id),
      this.versiones.listar(),
      this.seguimiento.listarTareas({ empresaId: id, completada: false }),
      puedeVerCotizaciones ? this.cotizaciones.list({ empresaId: id }) : Promise.resolve([]),
      this.usuarios ? this.usuarios.list({ activo: true }) : Promise.resolve([]),
    ]);
    // Los archivados (en la Papelera, o juntados con otro) no salen en la ficha.
    const contactos = todosContactos.filter((c) => c.activo);
    // El filtro de fechas también acota las tareas por su vencimiento, como en el CRM viejo.
    const tareas = tareasPendientes.filter(
      (t) =>
        (!filtroHistorial.desde || (t.vence && t.vence >= filtroHistorial.desde)) &&
        (!filtroHistorial.hasta || (t.vence && t.vence <= filtroHistorial.hasta)),
    );
    const oficial = this.mapaOficial(versiones);
    const hoy = new Date();
    const { historial, resumenTickets } = this.construirHistorial(interacciones, todosLosTickets, filtroHistorial);
    res.render('pages/backoffice/empresas/detail', {
      titulo: empresa.nombre,
      ticketsLigados: Number(str(req.query.ligados)) || 0,
      empresa,
      contactos,
      tickets,
      historial,
      resumenTickets,
      filtroHistorial,
      tareas,
      staff: usuarios.filter((u) => u.esStaff),
      hoy: hoyIso(),
      cotizaciones,
      aviso: str(req.query.aviso),
      repetidos: contactosRepetidos(contactos, empresa),
      sistemas: empresa.sistemasContratados.map((sistema) => ({
        sistema,
        vigencia: empresa.vigencias[sistema] ?? null,
        estadoVigencia: empresa.estadoVigencia(sistema, hoy),
        instalada: empresa.versionesInstaladas[sistema] ?? null,
        oficial: oficial[sistema] ?? null,
        estadoVersion: estadoActualizacion(empresa.versionesInstaladas[sistema], oficial[sistema]),
      })),
    });
  };

  /**
   * Historial combinado (interacciones + una fila por ticket, no por cada evento de su
   * actividad) con filtro de fecha/tipo, más un resumen por estado cuando se filtra
   * tipo=ticket — mismo criterio que el CRM viejo.
   */
  private construirHistorial(
    interacciones: Interaccion[],
    tickets: Ticket[],
    filtro: { desde: string; hasta: string; tipo: string },
  ): { historial: ItemHistorial[]; resumenTickets: { estado: string; cantidad: number }[] | null } {
    let items: ItemHistorial[] = [
      ...interacciones.map((i) => ({
        tipo: i.tipo,
        fecha: i.fecha,
        texto: i.resumen,
        usuario: i.creadoPorNombre,
        interaccionId: i.id,
      })),
      ...tickets.map((t) => ({
        tipo: 'ticket' as const,
        fecha: t.abiertoEn,
        texto: `#${t.numero} ${t.asunto} — Estado: ${t.estado}`,
        usuario: t.agenteAsignadoNombre,
        ticketId: t.id,
        ticketEstado: t.estado,
      })),
    ];
    items.sort((a, b) => b.fecha.getTime() - a.fecha.getTime());
    if (filtro.desde) items = items.filter((it) => it.fecha >= new Date(filtro.desde + 'T00:00:00'));
    if (filtro.hasta) items = items.filter((it) => it.fecha <= new Date(filtro.hasta + 'T23:59:59'));
    if (filtro.tipo) items = items.filter((it) => it.tipo === filtro.tipo);

    let resumenTickets: { estado: string; cantidad: number }[] | null = null;
    if (filtro.tipo === 'ticket' && items.length) {
      const conteo = new Map<string, number>();
      for (const it of items) conteo.set(it.ticketEstado ?? '—', (conteo.get(it.ticketEstado ?? '—') ?? 0) + 1);
      resumenTickets = [...conteo].map(([estado, cantidad]) => ({ estado, cantidad }));
    }
    return { historial: items, resumenTickets };
  }

  editar = async (req: Request, res: Response): Promise<void> => {
    const empresa = await this.empresas.obtener(str(req.params.id));
    const contactos = await this.contactos.listar({ empresaId: empresa.id });
    res.render('pages/backoffice/empresas/form', {
      titulo: `Editar ${empresa.nombre}`,
      modo: 'editar',
      empresa,
      contactos,
      valores: {
        ...empresa,
        sistemasContratados: empresa.sistemasContratados.join('\n'),
        ...datosDeContacto('p', contactos.find((c) => c.id === empresa.contactoPrincipalId)),
        ...datosDeContacto('a', contactos.find((c) => c.id === empresa.contactoAlternativoId)),
      },
      catalogoSistemas: await this.catalogoSistemas(),
      errores: {},
    });
  };

  /**
   * Principal / alternativo al editar la empresa: «➕ Nuevo contacto…» lo da de alta, y si se
   * corrigió el nombre, correo o teléfono del elegido, se guarda en su ficha. Devuelve su id.
   */
  private async contactoDelRol(
    req: Request,
    b: Record<string, unknown>,
    empresaId: string,
    pref: 'p' | 'a',
    porId: Map<string, Contacto>,
  ): Promise<string | null> {
    const sel = str(b[pref === 'p' ? 'contactoPrincipalId' : 'contactoAlternativoId']);
    const nombre = str(b[`${pref}Nombre`]).trim();
    const datos = {
      email: str(b[`${pref}Email`]).trim(),
      telefono: str(b[`${pref}Telefono`]).trim(),
      celular: str(b[`${pref}Celular`]).trim(),
    };
    if (sel === '__nuevo__') {
      if (nombre.length < 2) {
        throw new ValidationError('Escribe el nombre del contacto nuevo', { [`${pref}Nombre`]: 'Escribe su nombre' });
      }
      return (await this.contactos.crear(req.user!, { nombre, empresaId, ...datos })).id;
    }
    const c = porId.get(sel);
    if (!c) return null;
    if (b[`${pref}Nombre`] === undefined) return c.id; // el formulario no traía los campos
    const cambio =
      (nombre.length >= 2 && nombrePersona(nombre) !== c.nombre) ||
      datos.email.toLowerCase() !== (c.email ?? '') ||
      datos.telefono !== (c.telefono ?? '') ||
      datos.celular !== (c.celular ?? '');
    if (cambio) {
      await this.contactos.actualizar(req.user!, c.id, {
        nombre: nombre.length >= 2 ? nombre : c.nombre,
        empresaId,
        puesto: c.puesto ?? '',
        rfc: c.rfc ?? '',
        emailAlternativo: c.emailAlternativo ?? '',
        notas: c.notas ?? '',
        ...datos,
      });
    }
    return c.id;
  }

  actualizarPost = async (req: Request, res: Response): Promise<void> => {
    const id = str(req.params.id);
    const b = req.body ?? {};
    try {
      // Principal y alternativo solo pueden ser contactos de esta misma empresa (o uno nuevo).
      const porId = new Map((await this.contactos.listar({ empresaId: id })).map((c) => [c.id, c] as const));
      const sinContactos = porId.size === 0;
      const datosEmpresa = this.datos(b, await this.catalogoSistemas());
      const contactoPrincipalId = sinContactos ? null : await this.contactoDelRol(req, b, id, 'p', porId);
      const contactoAlternativoId = sinContactos ? null : await this.contactoDelRol(req, b, id, 'a', porId);
      await this.empresas.actualizar(req.user!, id, { ...datosEmpresa, contactoPrincipalId, contactoAlternativoId });
      if (sinContactos) await this.crearContactoPrincipal(req, b, id);
      res.redirect(`/app/empresas/${id}`);
    } catch (err) {
      const empresa = await this.empresas.obtener(id).catch(() => null);
      const contactos = await this.contactos.listar({ empresaId: id }).catch(() => []);
      res.status(422).render('pages/backoffice/empresas/form', {
        titulo: 'Editar empresa',
        modo: 'editar',
        empresa,
        contactos,
        valores: b,
        catalogoSistemas: await this.catalogoSistemas(),
        errores: camposDeError(err),
      });
    }
  };

  archivarPost = async (req: Request, res: Response): Promise<void> => {
    await this.empresas.archivar(req.user!, str(req.params.id), req.body?.archivar !== 'false');
    // Se vuelve a la lista tal como estaba (filtros y búsqueda incluidos) cuando la acción sale
    // de ahí; desde la ficha no viene `volver` y se cae al listado sin filtros, como antes.
    const volver = str(req.body?.volver);
    res.redirect(volver.startsWith('/app/') ? volver : '/app/empresas');
  };

  /** Pantalla «🔗 Unir con otra empresa»: qué tiene esta (la duplicada) y con cuál se junta. */
  unirView = async (req: Request, res: Response): Promise<void> => {
    await this.renderUnir(req, res, str(req.query.destino));
  };

  private async renderUnir(req: Request, res: Response, destinoId: string, error = ''): Promise<void> {
    const empresa = await this.empresas.obtener(str(req.params.id));
    const [referencias, todas] = await Promise.all([
      this.unirSvc!.contar(empresa.id),
      this.empresas.listar({ activa: true }),
    ]);
    const otras = todas.filter((e) => e.id !== empresa.id).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    res.status(error ? 422 : 200).render('pages/backoffice/empresas/unir', {
      titulo: `Unir ${empresa.nombre}`,
      empresa,
      referencias,
      total: totalReferencias(referencias),
      parecidas: otras.filter((e) => nombresParecidos(e.nombre, empresa.nombre)),
      otras,
      destinoId,
      error,
    });
  }

  unirPost = async (req: Request, res: Response): Promise<void> => {
    const destinoId = str(req.body?.destinoId);
    try {
      const { destino, movidos, contactosJuntados } = await this.unirSvc!.unir(req.user!, str(req.params.id), destinoId);
      const partes = [
        [movidos.contactos, 'contacto(s)'],
        [movidos.tickets, 'ticket(s)'],
        [movidos.cotizaciones, 'cotización(es)'],
        [movidos.tareas + movidos.interacciones, 'tarea(s)/seguimiento'],
        [movidos.oportunidades, 'oportunidad(es)'],
        [movidos.usuarios, 'cuenta(s) del portal'],
        [movidos.avisos, 'aviso(s) de versiones'],
      ]
        .filter(([n]) => Number(n) > 0)
        .map(([n, t]) => `${n} ${t}`);
      const juntados = contactosJuntados
        ? ` ${contactosJuntados} contacto(s) que estaban en las dos se juntaron en uno.`
        : '';
      const aviso = `🔗 Empresas unidas. ${partes.length ? `Se pasaron aquí: ${partes.join(', ')}.` : 'La otra no tenía nada colgado.'}${juntados} La duplicada quedó archivada en la Papelera.`;
      res.redirect(`/app/empresas/${destino.id}?aviso=${encodeURIComponent(aviso)}`);
    } catch (e) {
      if (e instanceof DomainError && !(e instanceof ForbiddenError)) {
        await this.renderUnir(req, res, destinoId, e.message);
        return;
      }
      throw e;
    }
  };

  /** «🔗 Juntar contactos repetidos» de la ficha: la misma persona dada de alta dos veces. */
  juntarContactosPost = async (req: Request, res: Response): Promise<void> => {
    const id = str(req.params.id);
    const n = await this.unirSvc!.juntarContactosRepetidos(req.user!, id);
    const aviso = n ? `🔗 Listo: ${n} contacto(s) repetido(s) se juntaron en uno; el repetido quedó en la Papelera.` : 'No había contactos repetidos.';
    res.redirect(`/app/empresas/${id}?aviso=${encodeURIComponent(aviso)}`);
  };

  exportarExcel = async (req: Request, res: Response): Promise<void> => {
    const texto = str(req.query.q);
    const buffer = await this.excel.exportar({
      ...(texto ? { texto } : {}),
      ...(req.query.archivadas === '1' ? {} : { activa: true }),
    });
    const fecha = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Disposition', `attachment; filename="empresas-${fecha}.xlsx"`);
    res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(buffer);
  };

  importarView = (_req: Request, res: Response): void => {
    res.render('pages/backoffice/empresas/importar', { titulo: 'Importar empresas' });
  };

  /** El archivo llega por `fetch` con `FormData` (CSRF vía cabecera `x-csrf-token`, no campo de
   * formulario — el body multipart aún no está parseado cuando corre el chequeo global de CSRF). */
  importarPost = async (req: Request, res: Response): Promise<void> => {
    const archivo = req.file;
    if (!archivo) {
      res.status(422).json({ ok: false, error: 'Selecciona un archivo .xlsx' });
      return;
    }
    try {
      const resultado = await this.excel.importar(req.user!, archivo.buffer);
      res.json({ ok: true, resultado });
    } catch (err) {
      res.status(422).json({ ok: false, error: err instanceof Error ? err.message : 'No se pudo importar el archivo' });
    }
  };

  /** Versión oficial vigente por sistema (última si hay varias del mismo sistema). */
  private mapaOficial(versiones: { sistema: string; versionActual: string }[]): Record<string, string> {
    const out: Record<string, string> = {};
    for (const v of versiones) out[v.sistema] = v.versionActual;
    return out;
  }

  /** Sistemas con versión oficial registrada — la lista de la que se escogen (en el viejo era fija). */
  private async catalogoSistemas(): Promise<string[]> {
    const versiones = await this.versiones.listar().catch(() => []);
    return [...new Set(versiones.map((v) => v.sistema.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  }

  /**
   * Ajusta cada sistema escrito a mano al nombre del catálogo sin importar mayúsculas ni acentos
   * ("nominas" → "NOMINAS"): si no, no empata con su versión oficial y la empresa nunca sale
   * como desactualizada. Los que no están en el catálogo se dejan tal cual.
   */
  private datos(b: Record<string, unknown>, catalogo: string[] = []) {
    const clave = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
    const porClave = new Map(catalogo.map((s) => [clave(s), s]));
    const canon = (s: string): string => porClave.get(clave(s)) ?? s;
    const reclave = (m: Record<string, string>): Record<string, string> =>
      Object.fromEntries(Object.entries(m).map(([k, v]) => [canon(k), v]));
    return {
      // En MAYÚSCULAS, como el CRM viejo (así viene toda la cartera migrada).
      nombre: str(b.nombre).toUpperCase(),
      rfc: str(b.rfc),
      razonSocial: str(b.razonSocial),
      direccion: str(b.direccion),
      telefono: str(b.telefono),
      telefonoAlternativo: str(b.telefonoAlternativo),
      email: str(b.email),
      emailAlternativo: str(b.emailAlternativo),
      sistemasContratados: [...new Set(lista(b.sistemasContratados).map(canon))],
      vigencias: reclave(mapaConPrefijo(b, 'vigencia:')),
      versionesInstaladas: reclave(mapaConPrefijo(b, 'version:')),
      camposExtra: this.camposExtra(b),
      notas: str(b.notas),
      fechaFundacion: str(b.fechaFundacion),
    };
  }

  private camposExtra(b: Record<string, unknown>): { etiqueta: string; valor: string }[] {
    const et = ([] as unknown[]).concat(b.campoExtraEtiqueta ?? []).map(String);
    const va = ([] as unknown[]).concat(b.campoExtraValor ?? []).map(String);
    return et.map((etiqueta, i) => ({ etiqueta, valor: va[i] ?? '' })).filter((c) => c.etiqueta || c.valor);
  }
}

const PALABRAS_VACIAS = new Set(['sa', 'de', 'cv', 'rl', 'sc', 'sapi', 'srl', 'y', 'la', 'el', 'los', 'las', 'del', 'grupo']);
/** Palabras que distinguen el nombre de una empresa (sin acentos, «S.A. de C.V.» ni artículos). */
const palabrasClave = (nombre: string): string[] =>
  nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9ñ ]+/g, ' ')
    .split(/\s+/)
    .filter((p) => p.length > 1 && !PALABRAS_VACIAS.has(p));

/** Dos nombres que parecen la misma empresa: comparten la primera palabra clave o uno contiene al otro. */
function nombresParecidos(a: string, b: string): boolean {
  const pa = palabrasClave(a);
  const pb = palabrasClave(b);
  if (!pa.length || !pb.length) return false;
  const ja = pa.join(' ');
  const jb = pb.join(' ');
  return pa[0] === pb[0] || ja.includes(jb) || jb.includes(ja);
}

/** Campos «nombre / correo / teléfonos» de un contacto para el formulario de empresa (p = principal, a = alternativo). */
function datosDeContacto(pref: 'p' | 'a', c: Contacto | undefined): Record<string, string> {
  return {
    [`${pref}Nombre`]: c?.nombre ?? '',
    [`${pref}Email`]: c?.email ?? '',
    [`${pref}Telefono`]: c?.telefono ?? '',
    [`${pref}Celular`]: c?.celular ?? '',
  };
}
