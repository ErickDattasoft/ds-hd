import type { BitacoraService } from '../../../../application/shared/BitacoraService.js';
import { CAMBIOS_CRM } from '../../../../infrastructure/content/cambiosGenerados.js';
import { cambiosPorMes } from '../../../../infrastructure/content/cambiosTipos.js';
import type { LimpiezaAdjuntosService } from '../../../../application/configuracion/LimpiezaAdjuntosService.js';
import type { ImagenesRespaldoService } from '../../../../application/configuracion/ImagenesRespaldoService.js';
import type { Request, Response } from 'express';
import type { ConfiguracionTicketsService } from '../../../../application/configuracion/ConfiguracionTicketsService.js';
import { ConfiguracionIntegracionesService } from '../../../../application/configuracion/ConfiguracionIntegracionesService.js';
import {
  SECCIONES_IMPORTACION,
  SECCION_ETIQUETA,
  type MigracionCrmViejoService,
  type ModoImportacion,
  type SeccionImportacion,
} from '../../../../application/migracion/MigracionCrmViejoService.js';
import type { BackupService } from '../../../../application/configuracion/BackupService.js';
import type { AcercaDeService } from '../../../../application/configuracion/AcercaDeService.js';
import type { ConfiguracionCotizacionesService } from '../../../../application/configuracion/ConfiguracionCotizacionesService.js';
import type { ConfiguracionCalculadoraService } from '../../../../application/configuracion/ConfiguracionCalculadoraService.js';
import type { ConfiguracionLogoService } from '../../../../application/configuracion/ConfiguracionLogoService.js';
import type { ResumenDiarioService } from '../../../../application/dashboard/ResumenDiarioService.js';
import type { AdjuntoTicketService } from '../../../../application/tickets/AdjuntoTicketService.js';
import type { CorreoEntranteService } from '../../../../application/tickets/CorreoEntranteService.js';
import type { ExcelUnificadoService } from '../../../../application/excel/ExcelUnificadoService.js';
import {
  ETIQUETAS_EVENTOS,
  WHATSAPP_CLIENTES_POR_DEFECTO,
  destinatariosWhatsAppATexto,
  equipoWhatsApp,
  type ProveedorWhatsAppClientes,
} from '../../../../core/entities/ConfiguracionIntegraciones.js';
import { INFO_APP } from '../../../../core/entities/AcercaDe.js';
import { catalogoFacturacion } from './TicketController.js';
import type { AvisoCierre, ConfiguracionTickets } from '../../../../core/entities/ConfiguracionTickets.js';

/** Texto del catálogo que lleva la ★ de Facturación (el predeterminado se guarda como valor). */
const textoPredFacturacion = (config: ConfiguracionTickets): string => {
  const v = config.predeterminados?.estadoFacturacion;
  return v ? (catalogoFacturacion(config.facturacion).find((o) => o.valor === v)?.etiqueta ?? '') : '';
};
import { avisaCliente, avisosCierreDe, avisosParaTabla, respuestasATexto } from '../../../../core/entities/ConfiguracionTickets.js';
import { camposDeError } from '../../support/errores.js';

const str = (v: unknown): string => (typeof v === 'string' ? v : '');

/** `{"nombre anterior":"nuevo"}` que manda la tarjeta de un catálogo al renombrar renglones. */
const renombres = (v: unknown): Record<string, string> => {
  try {
    const o: unknown = JSON.parse(str(v) || '{}');
    if (!o || typeof o !== 'object') return {};
    const out: Record<string, string> = {};
    for (const [k, val] of Object.entries(o)) if (typeof val === 'string' && k.trim() && val.trim()) out[k.trim()] = val.trim();
    return out;
  } catch {
    return {};
  }
};

/** Configuración → Tickets (catálogos, SLA, notificaciones del portal), integraciones y backup. */
/**
 * Fecha y hora (de México) para el nombre de los archivos que se descargan: «2026-11-13_17-42».
 * Con la hora, dos respaldos del mismo día no chocan y el navegador no los renombra «(1)».
 */
function sello(ahora = new Date()): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Mexico_City',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    })
      .formatToParts(ahora)
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}_${p.hour}-${p.minute}`;
}

/** «📝 Bitácora de cambios» de Acerca de, ya agrupada (se calcula una vez al arrancar). */
const BITACORA_CAMBIOS = cambiosPorMes(CAMBIOS_CRM);

export class ConfiguracionController {
  constructor(
    private readonly configTickets: ConfiguracionTicketsService,
    private readonly configIntegraciones: ConfiguracionIntegracionesService,
    private readonly backup: BackupService,
    private readonly migracionCrmViejo: MigracionCrmViejoService,
    private readonly acercaDe: AcercaDeService,
    private readonly configCotizaciones: ConfiguracionCotizacionesService,
    private readonly configCalculadora: ConfiguracionCalculadoraService,
    private readonly configLogo: ConfiguracionLogoService,
    private readonly configResumen: ResumenDiarioService,
    private readonly adjuntos: AdjuntoTicketService,
    private readonly excelUnificado: ExcelUnificadoService,
    private readonly correoEntrante: CorreoEntranteService,
    private readonly imagenesRespaldo: ImagenesRespaldoService,
    private readonly limpiezaAdjuntos: LimpiezaAdjuntosService,
    private readonly bitacora?: BitacoraService,
  ) {}

  /** Deja en la Bitácora el guardado de una pantalla de Configuración (como el viejo). */
  private async auditar(req: Request, resumen: string): Promise<void> {
    await this.bitacora?.registrar({
      actor: req.user!,
      accion: 'actualizar',
      modulo: 'configuracion',
      entidadTipo: 'Configuracion',
      entidadId: '-',
      resumen,
    });
  }

  // ── Mantenimiento de adjuntos (archivar y eliminar los de tickets cerrados) ──
  private diasLimpieza(v: unknown): number {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) && n >= 0 ? n : 30;
  }

  limpiezaView = async (req: Request, res: Response): Promise<void> => {
    const dias = this.diasLimpieza(req.query.dias);
    res.render('pages/backoffice/configuracion/limpieza-adjuntos', {
      titulo: 'Mantenimiento de adjuntos',
      r: await this.limpiezaAdjuntos.buscar(req.user!, dias),
      eliminados: req.query.eliminados !== undefined ? Number(req.query.eliminados) || 0 : null,
    });
  };

  limpiezaZip = async (req: Request, res: Response): Promise<void> => {
    const dias = this.diasLimpieza(req.query.dias);
    const ids = str(req.query.ids).split(',').filter(Boolean);
    const zip = await this.limpiezaAdjuntos.zip(req.user!, dias, ids);
    const fecha = sello();
    res.setHeader('Content-Disposition', `attachment; filename="adjuntos-archivados-${fecha}.zip"`);
    res.type('application/zip').send(zip);
  };

  limpiezaEliminarPost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    const dias = this.diasLimpieza(b.dias);
    const ids = ([] as unknown[]).concat(b.ids ?? []).map(String);
    const n = b.confirmo === 'on' ? await this.limpiezaAdjuntos.eliminar(req.user!, dias, ids) : 0;
    res.redirect(`/app/configuracion/backup/limpieza?dias=${dias}&eliminados=${n}`);
  };

  cotizacionesView = async (_req: Request, res: Response): Promise<void> => {
    res.render('pages/backoffice/configuracion/cotizaciones', {
      titulo: 'Configuración de cotizaciones',
      config: await this.configCotizaciones.obtener(),
      errores: {},
      guardado: false,
    });
  };

  private catalogoConceptosDe(b: Record<string, unknown>): { descripcion: string; precioUnitario: number; descuentoPorDefecto: number }[] {
    const desc = ([] as unknown[]).concat(b.catDescripcion ?? []).map(String);
    const precio = ([] as unknown[]).concat(b.catPrecio ?? []).map(String);
    const descuento = ([] as unknown[]).concat(b.catDescuento ?? []).map(String);
    return desc
      .map((descripcion, i) => ({
        descripcion: descripcion.trim(),
        precioUnitario: Number(precio[i]) || 0,
        descuentoPorDefecto: Number(descuento[i]) || 0,
      }))
      .filter((c) => c.descripcion);
  }

  cotizacionesPost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    try {
      await this.configCotizaciones.actualizar({
        actor: req.user!,
        condicionesPorDefecto: str(b.condicionesPorDefecto),
        emisorCargoPorDefecto: str(b.emisorCargoPorDefecto),
        emisorTelefonoPorDefecto: str(b.emisorTelefonoPorDefecto),
        catalogoConceptos: this.catalogoConceptosDe(b),
      });
      await this.auditar(req, 'Configuración de cotizaciones actualizada');
      res.render('pages/backoffice/configuracion/cotizaciones', {
        titulo: 'Configuración de cotizaciones',
        config: await this.configCotizaciones.obtener(),
        errores: {},
        guardado: true,
      });
    } catch (err) {
      res.status(422).render('pages/backoffice/configuracion/cotizaciones', {
        titulo: 'Configuración de cotizaciones',
        config: await this.configCotizaciones.obtener(),
        errores: camposDeError(err),
        guardado: false,
      });
    }
  };

  acercaDeView = async (req: Request, res: Response): Promise<void> => {
    const config = await this.acercaDe.obtener();
    res.render('pages/backoffice/acerca-de', {
      titulo: 'Acerca de',
      info: INFO_APP,
      cambios: BITACORA_CAMBIOS,
      config,
      puedeEditar: req.user!.permisos.includes('configuracion:catalogos'),
      errores: {},
      guardado: false,
    });
  };

  acercaDePost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    try {
      await this.acercaDe.actualizar({
        actor: req.user!,
        version: str(b.version),
        ultimaActualizacion: str(b.ultimaActualizacion),
        notas: str(b.notas),
      });
      await this.auditar(req, 'Acerca De actualizado');
      res.render('pages/backoffice/acerca-de', {
        titulo: 'Acerca de',
        info: INFO_APP,
        cambios: BITACORA_CAMBIOS,
        config: await this.acercaDe.obtener(),
        puedeEditar: true,
        errores: {},
        guardado: true,
      });
    } catch (err) {
      res.status(422).render('pages/backoffice/acerca-de', {
        titulo: 'Acerca de',
        info: INFO_APP,
        config: await this.acercaDe.obtener(),
        puedeEditar: req.user!.permisos.includes('configuracion:catalogos'),
        errores: camposDeError(err),
        guardado: false,
      });
    }
  };

  backupView = async (_req: Request, res: Response): Promise<void> => {
    res.render('pages/backoffice/configuracion/backup', {
      titulo: 'Backup',
      estadoBackup: await this.backup.estado(),
      cuotaAdjuntos: await this.adjuntos.cuotaEspacio(),
      secciones: SECCIONES_IMPORTACION.map((clave) => ({ clave, etiqueta: SECCION_ETIQUETA[clave] })),
    });
  };

  backupDescargar = async (req: Request, res: Response): Promise<void> => {
    const datos = await this.backup.exportar();
    await this.backup.registrarDescarga(req.user!);
    const fecha = sello();
    res.setHeader('Content-Disposition', `attachment; filename="ds-hd-backup-${fecha}.json"`);
    res.type('application/json').send(JSON.stringify(datos, null, 2));
  };

  /** Qué tickets tienen imágenes — el botón "Respaldar" lo consulta para ofrecer bajarlas. */
  backupImagenesResumen = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.imagenesRespaldo.resumen(req.user!));
  };

  backupImagenesZip = async (req: Request, res: Response): Promise<void> => {
    // Sin `tickets` en la URL = todos; con `tickets` = solo esos folios (puede quedar vacío).
    const folios =
      req.query.tickets === undefined
        ? undefined
        : String(req.query.tickets)
            .split(',')
            .map(Number)
            .filter((n) => Number.isInteger(n) && n > 0);
    const zip = await this.imagenesRespaldo.zip(req.user!, folios, req.query.notas === '1');
    const fecha = sello();
    res.setHeader('Content-Disposition', `attachment; filename="ds-hd-imagenes-tickets-${fecha}.zip"`);
    res.type('application/zip').send(zip);
  };

  /** El archivo llega como JSON crudo en el body (lo sube el JS del navegador con `fetch`,
   * no un `<input type=file>` con envío normal — así no hace falta multer). */
  backupRestaurarPost = async (req: Request, res: Response): Promise<void> => {
    try {
      const resumen = await this.backup.restaurar(req.user!, req.body ?? {});
      res.json({ ok: true, resumen });
    } catch (err) {
      res.status(422).json({ ok: false, error: err instanceof Error ? err.message : 'No se pudo restaurar' });
    }
  };

  /**
   * Importa un respaldo del CRM viejo desde la UI (mismo motor que `scripts/migrate`). El
   * archivo llega como JSON crudo en el body, igual que la restauración de backups.
   */
  importarCrmViejoPost = async (req: Request, res: Response): Promise<void> => {
    const modo: ModoImportacion = req.query.modo === 'sustituir' ? 'sustituir' : 'actualizar';
    const simulacro = req.query.simulacro === '1';
    // `?secciones=tickets,empresas`. Sin el parámetro se traen todas, que es como se comportaba
    // antes de que la pantalla ofreciera marcarlas una por una.
    const pedidas = String(req.query.secciones ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const secciones: SeccionImportacion[] = pedidas.length
      ? SECCIONES_IMPORTACION.filter((s) => pedidas.includes(s))
      : [...SECCIONES_IMPORTACION];
    try {
      const resultado = await this.migracionCrmViejo.importar(req.user!, req.body ?? {}, {
        modo,
        simulacro,
        secciones,
      });
      res.json({ ok: true, resultado });
    } catch (err) {
      res.status(422).json({ ok: false, error: err instanceof Error ? err.message : 'No se pudo importar' });
    }
  };

  excelView = (_req: Request, res: Response): void => {
    res.render('pages/backoffice/configuracion/excel', { titulo: 'Excel unificado' });
  };

  excelExportarPost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    try {
      const buffer = await this.excelUnificado.exportar(req.user!, {
        empresas: b.empresas === 'on',
        contactos: b.contactos === 'on',
        tickets: b.tickets === 'on',
      });
      const fecha = sello();
      res.setHeader('Content-Disposition', `attachment; filename="ds-hd-excel-${fecha}.xlsx"`);
      res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(buffer);
    } catch (err) {
      res.status(422).render('pages/backoffice/configuracion/excel', {
        titulo: 'Excel unificado',
        errores: camposDeError(err),
      });
    }
  };

  /** El archivo llega por `fetch` con `FormData` — mismo patrón que empresas/contactos. */
  excelImportarPost = async (req: Request, res: Response): Promise<void> => {
    const archivo = req.file;
    if (!archivo) {
      res.status(422).json({ ok: false, error: 'Selecciona un archivo .xlsx' });
      return;
    }
    try {
      const resultado = await this.excelUnificado.importar(req.user!, archivo.buffer);
      res.json({ ok: true, resultado });
    } catch (err) {
      res.status(422).json({ ok: false, error: err instanceof Error ? err.message : 'No se pudo importar el archivo' });
    }
  };

  ticketsView = async (_req: Request, res: Response, extra: Record<string, unknown> = {}): Promise<void> => {
    const config = await this.configTickets.obtener();
    res.render('pages/backoffice/configuracion/tickets', {
      estadosFacturacion: catalogoFacturacion(config.facturacion),
      predFacturacionTexto: textoPredFacturacion(config),
      facturacionLista: catalogoFacturacion(config.facturacion).map((o) => o.etiqueta),
      agentesPred: await this.configTickets.agentesAsignables(),
      respuestasATexto,
      avisosCierreDe,
      avisosParaTabla,
      avisaCliente,
      titulo: 'Configuración de tickets',
      config,
      errores: {},
      guardado: false,
      ...extra,
    });
  };

  /** Recuadro «Cambiar el estado de tickets que traen un nombre viejo». */
  cambiarEstadoPost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    const de = str(b.de).trim();
    const a = str(b.a).trim();
    try {
      const n = await this.configTickets.cambiarEstadoDeTickets(req.user!, de, a);
      if (n) await this.auditar(req, `Estado de ${n} tickets cambiado de «${de}» a «${a}»`);
      await this.ticketsView(req, res, { cambioEstado: { n, de, a } });
    } catch (err) {
      res.status(422);
      await this.ticketsView(req, res, { errorCambioEstado: err instanceof Error ? err.message : 'No se pudo cambiar' });
    }
  };

  ticketsPost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    const slaHoras: Record<string, string> = {};
    for (const [k, v] of Object.entries(b)) {
      if (k.startsWith('sla_')) slaHoras[k.slice(4)] = String(v);
    }
    try {
      const { ticketsRenombrados } = await this.configTickets.actualizar({
        actor: req.user!,
        renombresEstados: renombres(b.estadosRenombres),
        tipos: str(b.tipos),
        sistemas: str(b.sistemas),
        distribuidores: str(b.distribuidores),
        grupos: str(b.grupos),
        estados: str(b.estados),
        prioridades: str(b.prioridades),
        tiposFacturables: str(b.tiposFacturables),
        ...(b.facturacion !== undefined ? { facturacion: str(b.facturacion) } : {}),
        estadoInicial: str(b.estadoInicial),
        correosNotificacion: str(b.correosNotificacion),
        ...(b.avisosEnviado ? { avisosCierre: avisosDelForm(b) } : {}),
        // 👤 Fila CLIENTE (una página vieja no la manda: se queda como estaba).
        ...(b.clienteEnviado
          ? { avisosCliente: { nuevo: b.clienteNuevo === '1', avances: b.clienteAvances === '1', cerrado: b.clienteCerrado === '1' } }
          : {}),
        slaHoras,
        respuestas: str(b.respuestas),
        avisarClienteEstados: ([] as string[]).concat((b.avisarClienteEstados as string[]) ?? []).filter(Boolean),
        predeterminados: {
          agenteUid: str(b.predAgenteUid),
          tipo: str(b.predTipo),
          prioridad: str(b.predPrioridad),
          sistema: str(b.predSistema),
          grupo: str(b.predGrupo),
          estadoFacturacion: str(b.predFacturacion),
          asignarAlCreador: b.predAsignarAlCreador === 'on',
        },
      });
      await this.auditar(req, 'Configuración de tickets actualizada (catálogos, SLA, avisos)');
      const config = await this.configTickets.obtener();
      res.render('pages/backoffice/configuracion/tickets', {
      estadosFacturacion: catalogoFacturacion(config.facturacion),
      predFacturacionTexto: textoPredFacturacion(config),
      facturacionLista: catalogoFacturacion(config.facturacion).map((o) => o.etiqueta),
      agentesPred: await this.configTickets.agentesAsignables(),
      respuestasATexto,
      avisosCierreDe,
      avisosParaTabla,
      avisaCliente,
        titulo: 'Configuración de tickets',
        config,
        errores: {},
        guardado: true,
        ticketsRenombrados,
      });
    } catch (err) {
      const config = await this.configTickets.obtener();
      res.status(422).render('pages/backoffice/configuracion/tickets', {
      estadosFacturacion: catalogoFacturacion(config.facturacion),
      predFacturacionTexto: textoPredFacturacion(config),
      facturacionLista: catalogoFacturacion(config.facturacion).map((o) => o.etiqueta),
      agentesPred: await this.configTickets.agentesAsignables(),
      respuestasATexto,
      avisosCierreDe,
      avisosParaTabla,
      avisaCliente,
        titulo: 'Configuración de tickets',
        config,
        errores: camposDeError(err),
        guardado: false,
      });
    }
  };

  private async renderIntegraciones(
    res: Response,
    opts: { status?: number; errores?: Record<string, string>; guardado?: boolean } = {},
  ): Promise<void> {
    const config = await this.configIntegraciones.obtener();
    res.status(opts.status ?? 200).render('pages/backoffice/configuracion/integraciones', {
      titulo: 'Integraciones',
      config,
      whatsappOtrosTexto: destinatariosWhatsAppATexto(config.whatsappOtros),
      wa: { ...WHATSAPP_CLIENTES_POR_DEFECTO, ...config.whatsappClientes },
      eventosEtiquetas: ETIQUETAS_EVENTOS,
      equipoNombres: equipoWhatsApp(config).map((d) => d.nombre),
      // Sin la clave de Brevo: a la vista solo le hacen falta el modo y el remitente.
      infoCorreo: await this.configIntegraciones.infoCorreo().then(({ modo, remitente }) => ({ modo, remitente })),
      errores: opts.errores ?? {},
      guardado: opts.guardado ?? false,
    });
  }

  integracionesView = async (_req: Request, res: Response): Promise<void> => {
    await this.renderIntegraciones(res);
  };

  integracionesPost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    try {
      await this.configIntegraciones.actualizar({
        actor: req.user!,
        n8nWebhookTickets: str(b.n8nWebhookTickets),
        n8nWebhookCotizaciones: str(b.n8nWebhookCotizaciones),
        n8nWebhookEmpresas: str(b.n8nWebhookEmpresas),
        whatsappHabilitado: b.whatsappHabilitado === 'on' || b.whatsappHabilitado === 'true',
        whatsappTelefono: str(b.whatsappTelefono),
        whatsappApiKey: str(b.whatsappApiKey),
        whatsappOtros: str(b.whatsappOtros),
        whatsappClientes: {
          proveedor: str(b.waProveedor) as ProveedorWhatsAppClientes,
          metaToken: str(b.waMetaToken),
          metaPhoneNumberId: str(b.waMetaPhoneNumberId),
          metaPlantilla: str(b.waMetaPlantilla),
          metaIdioma: str(b.waMetaIdioma),
          twilioAccountSid: str(b.waTwilioAccountSid),
          twilioAuthToken: str(b.waTwilioAuthToken),
          twilioFrom: str(b.waTwilioFrom),
          twilioContentSid: str(b.waTwilioContentSid),
        },
        reglas: ConfiguracionIntegracionesService.reglasDeForm(b),
      });
      await this.auditar(req, 'Integraciones actualizadas (n8n / WhatsApp / reglas)');
      await this.renderIntegraciones(res, { guardado: true });
    } catch (err) {
      await this.renderIntegraciones(res, { status: 422, errores: camposDeError(err) });
    }
  };

  probarWebhookPost = async (req: Request, res: Response): Promise<void> => {
    try {
      const resultado = await this.configIntegraciones.probarWebhook(req.user!, str(req.body?.url));
      res.json(resultado);
    } catch (err) {
      res.status(422).json({ ok: false, detalle: err instanceof Error ? err.message : 'No se pudo probar' });
    }
  };

  correoEntranteView = async (req: Request, res: Response): Promise<void> => {
    await this.renderCorreoEntrante(req, res);
  };

  private async renderCorreoEntrante(
    req: Request,
    res: Response,
    extra: { guardado?: boolean; aviso?: string; error?: string; donde?: 'probar' } = {},
  ): Promise<void> {
    const cfg = await this.correoEntrante.configuracion(req.user!);
    res.render('pages/backoffice/configuracion/correo-entrante', {
      titulo: 'Correo entrante',
      cfg,
      webhookActivo: this.correoEntrante.webhookActivo(cfg),
      remitenteServidor: this.configIntegraciones.remitenteServidor,
      guardado: false,
      aviso: '',
      error: '',
      ...extra,
    });
  }

  correoEntrantePost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    try {
      await this.correoEntrante.guardar(req.user!, {
        habilitado: b.habilitado === 'on',
        region: str(b.region),
        clientId: str(b.clientId),
        clientSecret: str(b.clientSecret),
        refreshToken: str(b.refreshToken),
        codigo: str(b.codigo),
        accountId: str(b.accountId),
        carpeta: str(b.carpeta),
        soloContactoDelTicket: b.soloContactoDelTicket === 'on',
      });
    } catch (err) {
      await this.renderCorreoEntrante(req, res, { error: err instanceof Error ? err.message : 'No se pudo guardar' });
      return;
    }
    await this.auditar(req, 'Correo entrante (Zoho) actualizado');
    await this.renderCorreoEntrante(req, res, { guardado: true });
  };

  correoRemitentePost = async (req: Request, res: Response): Promise<void> => {
    try {
      const detalle = await this.correoEntrante.guardarRemitente(req.user!, {
        email: str(req.body?.remitenteEmail),
        nombre: str(req.body?.remitenteNombre),
      });
      await this.auditar(req, `Remitente de correo cambiado a ${str(req.body?.remitenteEmail) || 'el del servidor'}`);
      await this.renderCorreoEntrante(req, res, { aviso: `Remitente guardado: ${detalle}.` });
    } catch (err) {
      await this.renderCorreoEntrante(req, res, { error: err instanceof Error ? err.message : 'No se pudo guardar el remitente' });
    }
  };

  correoClaveWebhookPost = async (req: Request, res: Response): Promise<void> => {
    const clave = await this.correoEntrante.generarClaveWebhook(req.user!);
    await this.auditar(req, 'Clave del webhook de correo entrante generada');
    await this.renderCorreoEntrante(req, res, {
      aviso: `Clave nueva generada (…${clave.slice(-6)}). Copia la URL de abajo a CloudMailin; la anterior ya no sirve.`,
    });
  };

  correoEntranteProbarPost = async (req: Request, res: Response): Promise<void> => {
    try {
      const datos = await this.correoEntrante.verificar(req.user!);
      await this.renderCorreoEntrante(req, res, {
        donde: 'probar',
        aviso: `Conexión correcta con ${datos.correo || 'la cuenta'} (accountId ${datos.accountId}, guardado).`,
      });
    } catch (err) {
      await this.renderCorreoEntrante(req, res, { donde: 'probar', error: err instanceof Error ? err.message : 'No se pudo conectar' });
    }
  };

  correoEntranteRevisarPost = async (req: Request, res: Response): Promise<void> => {
    try {
      const r = await this.correoEntrante.revisarManual(req.user!);
      const detalle = r.omitidos.map((o) => `• ${o.asunto || '(sin asunto)'} de ${o.de}: ${o.motivo}`).join(' ');
      await this.renderCorreoEntrante(req, res, {
        donde: 'probar',
        aviso: `Revisados ${r.revisados}, agregados ${r.agregados}.${detalle ? ` Sin ligar: ${detalle}` : ''}`,
      });
    } catch (err) {
      await this.renderCorreoEntrante(req, res, { donde: 'probar', error: err instanceof Error ? err.message : 'No se pudo revisar' });
    }
  };

  probarWhatsappClientesPost = async (req: Request, res: Response): Promise<void> => {
    try {
      res.json(await this.configIntegraciones.probarWhatsAppClientes(req.user!, str(req.body?.telefono)));
    } catch (err) {
      res.status(422).json({ ok: false, detalle: err instanceof Error ? err.message : 'No se pudo probar' });
    }
  };

  probarWhatsappPost = async (req: Request, res: Response): Promise<void> => {
    try {
      const resultado = await this.configIntegraciones.probarWhatsApp(
        req.user!,
        str(req.body?.telefono),
        str(req.body?.apiKey),
      );
      res.json(resultado);
    } catch (err) {
      res.status(422).json({ ok: false, detalle: err instanceof Error ? err.message : 'No se pudo probar' });
    }
  };

  entregasCorreoPost = async (req: Request, res: Response): Promise<void> => {
    try {
      res.json(await this.configIntegraciones.entregasCorreo(req.user!, str(req.body?.email)));
    } catch (err) {
      res.status(422).json({ ok: false, detalle: err instanceof Error ? err.message : 'No se pudo consultar', eventos: [] });
    }
  };

  probarCorreoPost = async (req: Request, res: Response): Promise<void> => {
    try {
      const resultado = await this.configIntegraciones.probarCorreo(req.user!, str(req.body?.email));
      res.json(resultado);
    } catch (err) {
      res.status(422).json({ ok: false, detalle: err instanceof Error ? err.message : 'No se pudo probar' });
    }
  };

  calculadoraView = async (_req: Request, res: Response): Promise<void> => {
    res.render('pages/backoffice/configuracion/calculadora', {
      titulo: 'Configuración de la calculadora',
      config: await this.configCalculadora.obtener(),
      errores: {},
      guardado: false,
    });
  };

  calculadoraPost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    const lista = (v: unknown): string[] => ([] as unknown[]).concat(v ?? []).map(String);
    const primer = lista(b.equipoPrimer);
    const adicional = lista(b.equipoAdicional);
    try {
      await this.configCalculadora.actualizar({
        actor: req.user!,
        catalogoSistemas: lista(b.sistema),
        catalogoEquipos: lista(b.equipoNombre).map((nombre, i) => ({
          nombre,
          precioPrimerSistema: primer[i],
          precioAdicional: adicional[i],
        })),
        precioSQL: b.precioSQL,
      });
      await this.auditar(req, 'Calculadora Compac: catálogos y precios actualizados');
      res.render('pages/backoffice/configuracion/calculadora', {
        titulo: 'Configuración de la calculadora',
        config: await this.configCalculadora.obtener(),
        errores: {},
        guardado: true,
      });
    } catch (err) {
      res.status(422).render('pages/backoffice/configuracion/calculadora', {
        titulo: 'Configuración de la calculadora',
        config: await this.configCalculadora.obtener(),
        errores: camposDeError(err),
        guardado: false,
      });
    }
  };

  private async renderApariencia(
    res: Response,
    opts: { status?: number; errores?: Record<string, string> } = {},
  ): Promise<void> {
    const logo = await this.configLogo.obtener();
    res.status(opts.status ?? 200).render('pages/backoffice/configuracion/apariencia', {
      titulo: 'Apariencia',
      logo,
      errores: opts.errores ?? {},
    });
  }

  aparienciaView = async (_req: Request, res: Response): Promise<void> => {
    await this.renderApariencia(res);
  };

  /** Sube el logo: el navegador manda `{contentType, base64}` como JSON (igual que los
   * adjuntos de tickets), sin multer. */
  logoSubirPost = async (req: Request, res: Response): Promise<void> => {
    try {
      await this.configLogo.actualizar(req.user!, {
        contentType: str(req.body?.contentType),
        base64: str(req.body?.base64),
      });
      await this.auditar(req, 'Logo de la empresa actualizado');
      res.json({ ok: true });
    } catch (err) {
      res.status(422).json({ ok: false, error: err instanceof Error ? err.message : 'No se pudo subir el logo' });
    }
  };

  logoEliminarPost = async (req: Request, res: Response): Promise<void> => {
    await this.configLogo.eliminar(req.user!);
    await this.auditar(req, 'Logo de la empresa quitado');
    res.redirect('/app/configuracion/apariencia');
  };

  /** Ruta pública (sin sesión): así los correos y el portal pueden mostrar el logo. */
  logoArchivoGet = async (_req: Request, res: Response): Promise<void> => {
    const logo = await this.configLogo.obtener();
    if (!logo) {
      res.status(404).end();
      return;
    }
    const base64 = logo.data.slice(logo.data.indexOf(',') + 1);
    res.setHeader('Content-Type', logo.contentType);
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(Buffer.from(base64, 'base64'));
  };

  private async renderResumen(
    res: Response,
    opts: { status?: number; errores?: Record<string, string>; guardado?: boolean; enviadoA?: string[] } = {},
  ): Promise<void> {
    res.status(opts.status ?? 200).render('pages/backoffice/configuracion/resumen', {
      titulo: 'Resumen diario',
      config: await this.configResumen.obtenerConfig(),
      errores: opts.errores ?? {},
      guardado: opts.guardado ?? false,
      enviadoA: opts.enviadoA ?? null,
    });
  }

  resumenView = async (_req: Request, res: Response): Promise<void> => {
    await this.renderResumen(res);
  };

  resumenPost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    try {
      await this.configResumen.actualizarConfig({
        actor: req.user!,
        habilitado: b.habilitado === 'on' || b.habilitado === 'true',
        destinatarios: str(b.destinatarios),
        horaEnvio: b.horaEnvio,
      });
      await this.auditar(req, 'Resumen diario configurado');
      await this.renderResumen(res, { guardado: true });
    } catch (err) {
      await this.renderResumen(res, { status: 422, errores: camposDeError(err) });
    }
  };

  resumenEnviarPost = async (req: Request, res: Response): Promise<void> => {
    try {
      const { enviadoA } = await this.configResumen.enviarAhora(req.user!);
      await this.renderResumen(res, { enviadoA });
    } catch (err) {
      await this.renderResumen(res, { status: 422, errores: camposDeError(err) });
    }
  };
}

/** Renglones de «¿Quién recibe los avisos de cierre?»: tres listas paralelas (correo, 1/0, 1/0). */
function avisosDelForm(b: Record<string, unknown>): AvisoCierre[] {
  const lista = (v: unknown): string[] => ([] as unknown[]).concat(v ?? []).map((x) => String(x));
  const correos = lista(b.avisoCorreo);
  const cerrado = lista(b.avisoCerrado);
  const facturado = lista(b.avisoFacturado);
  const nuevo = lista(b.avisoNuevo);
  const respuestas = lista(b.avisoRespuestas);
  const avances = lista(b.avisoAvances);
  return correos.map((correo, i) => ({
    correo,
    cerrado: cerrado[i] === '1',
    facturado: facturado[i] === '1',
    // Una página abierta antes de existir estas columnas no las manda: se quedan como estaban.
    ...(nuevo.length ? { nuevo: nuevo[i] === '1' } : {}),
    ...(respuestas.length ? { respuestas: respuestas[i] === '1' } : {}),
    ...(avances.length ? { avances: avances[i] === '1' } : {}),
  }));
}
