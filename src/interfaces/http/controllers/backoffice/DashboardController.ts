import { MESES_GRAFICA_OPCIONES, mesesGrafica } from '../../../../application/dashboard/ObtenerMetricasService.js';
import type { BackupService } from '../../../../application/configuracion/BackupService.js';
import type { Request, Response } from 'express';
import type { ObtenerMetricasService } from '../../../../application/dashboard/ObtenerMetricasService.js';
import type { AgendaService } from '../../../../application/dashboard/AgendaService.js';
import type { CumpleanosService } from '../../../../application/dashboard/CumpleanosService.js';
import type { RespuestasSinLeerService } from '../../../../application/tickets/RespuestasSinLeerService.js';
import type { ConsumoFirestoreService } from '../../../../application/dashboard/ConsumoFirestoreService.js';
import type { NotasPersonalesService } from '../../../../application/notas/NotasPersonalesService.js';
import { cuandoNota, diaCorto, hoyMexico } from './NotasController.js';

const str = (v: unknown): string => (typeof v === 'string' ? v : '');

/** Dashboard del back-office con métricas resumidas + calendario de agenda. */
export class DashboardController {
  constructor(
    private readonly metricas: ObtenerMetricasService,
    private readonly agenda: AgendaService,
    private readonly backup?: BackupService,
    private readonly cumpleanos?: CumpleanosService,
    private readonly respuestas?: RespuestasSinLeerService,
    private readonly consumo?: ConsumoFirestoreService,
    private readonly notas?: NotasPersonalesService,
  ) {}

  ver = async (req: Request, res: Response): Promise<void> => {
    // El aviso de backup atrasado (7+ días) solo a quien puede descargarlo, como el viejo.
    const verBackup = this.backup && req.user!.permisos.includes('configuracion:integraciones');
    // Meses de la gráfica «Tickets por mes»: lo elegido se recuerda en una cookie.
    const pedido = typeof req.query.meses === 'string' ? req.query.meses : req.cookies?.dash_meses;
    const meses = mesesGrafica(pedido);
    if (typeof req.query.meses === 'string') {
      res.cookie('dash_meses', String(meses), { maxAge: 365 * 86_400_000, sameSite: 'lax', httpOnly: true });
    }
    const verRespuestas = this.respuestas && req.user!.permisos.includes('tickets:leer');
    const hoy = hoyMexico(new Date());
    const [m, backup, fechasEspeciales, respuestas, consumo, misNotas] = await Promise.all([
      this.metricas.ejecutar(req.user!, { mesesGrafica: meses }),
      verBackup ? this.backup!.estado().catch(() => null) : Promise.resolve(null),
      // Un fallo aquí (p. ej. cuota) no debe tumbar el tablero entero.
      this.cumpleanos ? this.cumpleanos.proximos(req.user!).catch(() => null) : Promise.resolve(null),
      // «💬 Respuestas sin leer»: lo mismo que la campana 🔔 (una lectura chica).
      verRespuestas ? this.respuestas!.listarPara(req.user!).catch(() => null) : Promise.resolve(null),
      // 📊 Consumo de Firebase de hoy (1 lectura): para ver venir el corte de la cuota.
      this.consumo ? this.consumo.hoy().catch(() => null) : Promise.resolve(null),
      // 🗒️ Sus notas (1 lectura: el documento de sus notas), solo si prendió Mis notas en Mi perfil:
      // el recuadro de pendientes y los ⏰ recordatorios de hoy o atrasados.
      this.notas && req.user!.usarNotas ? this.notas.listarTodo(req.user!.uid).catch(() => null) : Promise.resolve(null),
    ]);
    const vivas = misNotas ? [...misNotas.activas, ...misNotas.conTicket] : [];
    const recordatorios = vivas
      .filter((n) => n.recordarEn && n.recordarEn <= hoy)
      .sort((a, b) => a.recordarEn!.localeCompare(b.recordarEn!));
    const visibles = misNotas ? misNotas.activas.filter((n) => !n.oculta) : [];
    res.render('pages/backoffice/dashboard', {
      titulo: 'Dashboard',
      m,
      meses,
      mesesOpciones: MESES_GRAFICA_OPCIONES,
      backupAtrasado: backup?.atrasado ? backup : null,
      fechasEspeciales,
      respuestas,
      consumo,
      recordatorios: recordatorios.map((n) => ({
        id: n.id,
        // 🙈 Las ocultas recuerdan, pero sin enseñar el texto.
        texto: n.oculta ? '🙈 Nota oculta' : n.texto.trim().split('\n')[0]!.slice(0, 140) || '(nota vacía)',
        atrasado: n.recordarEn! < hoy,
        dia: diaCorto(n.recordarEn!),
      })),
      // Pendientes de pasar a ticket (sin ticket todavía): 📌 fijadas primero, luego las más nuevas.
      // Las 👤 personales salen después, sin 🎫 y sin contar como pendientes; las 🙈 ocultas no salen.
      notasDash: misNotas
        ? {
            total: visibles.filter((n) => !n.personal).length,
            personales: visibles.filter((n) => n.personal).length,
            lista: [
              ...visibles.filter((n) => !n.personal).slice(0, 12),
              ...visibles.filter((n) => n.personal).slice(0, 12),
            ].map((n) => ({
              personal: n.personal === true,
              id: n.id,
              color: n.color,
              fijada: n.fijada,
              sticky: !!n.sticky,
              titulo: n.texto.trim().split('\n')[0]!.slice(0, 80) || '(nota vacía)',
              resto: n.texto.trim().split('\n').slice(1).join(' ').replace(/\s+/g, ' ').trim().slice(0, 160),
              texto: n.texto,
              cuando: cuandoNota(n.creadaEn),
            })),
          }
        : null,
      hoyIso: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' }),
    });
  };

  calendario = async (req: Request, res: Response): Promise<void> => {
    const hoy = new Date();
    const m = /^(\d{4})-(\d{1,2})$/.exec(str(req.query.mes));
    const anio = m ? Number(m[1]) : hoy.getFullYear();
    const mes = m ? Math.min(11, Math.max(0, Number(m[2]) - 1)) : hoy.getMonth();
    res.render('pages/backoffice/agenda', {
      titulo: 'Calendario',
      cal: await this.agenda.mes(req.user!, anio, mes),
    });
  };
}
