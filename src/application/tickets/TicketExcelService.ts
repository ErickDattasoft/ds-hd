import type { FiltroTickets, ITicketQueries } from '../../core/ports/repositories/ITicketQueries.js';
import type { ColumnaExcel, IExcelIO } from '../../core/ports/services/IExcelIO.js';
import { etiquetaFacturacion } from '../../core/entities/value-objects/EstadoFacturacion.js';
import { descripcionSinFirma } from '../../core/entities/value-objects/descripcionHtml.js';

export const COLUMNAS_TICKETS: ColumnaExcel[] = [
  { header: 'Número', key: 'numero' },
  { header: 'Asunto', key: 'asunto', width: 34 },
  { header: 'Distribuidor', key: 'distribuidor', width: 14 },
  { header: 'Empresa', key: 'empresa', width: 26 },
  { header: 'Contacto', key: 'contacto', width: 22 },
  { header: 'Tipo', key: 'tipo' },
  { header: 'Sistema', key: 'sistema' },
  { header: 'Estado', key: 'estado' },
  { header: 'Prioridad', key: 'prioridad' },
  { header: 'Canal', key: 'canal' },
  { header: 'Agente asignado', key: 'agente', width: 22 },
  { header: 'Facturación', key: 'facturado', width: 16 },
  { header: 'Folio de factura', key: 'folioFactura', width: 16 },
  { header: 'Creado', key: 'creado', width: 14 },
  // Al final: puede ser texto largo.
  { header: 'Descripción', key: 'descripcion', width: 80 },
];

/** Export de Tickets a Excel (`.xlsx`) — solo lectura, no hay import (paridad con el CRM viejo). */
export class TicketExcelService {
  constructor(
    private readonly queries: ITicketQueries,
    private readonly excel: IExcelIO,
  ) {}

  async exportar(filtro: FiltroTickets): Promise<Buffer> {
    const filas = await this.filasParaExportar(filtro);
    return this.excel.escribir('Tickets', COLUMNAS_TICKETS, filas);
  }

  /** Filas listas para una hoja "Tickets" — reutilizado por el export unificado. */
  async filasParaExportar(filtro: FiltroTickets): Promise<Record<string, string>[]> {
    const tickets = await this.queries.listar(filtro);
    return tickets.map((t) => ({
      numero: String(t.numero),
      asunto: t.asunto,
      distribuidor: t.distribuidor,
      empresa: t.empresaNombre ?? '',
      contacto: t.contactoNombre ?? '',
      tipo: t.tipo,
      sistema: t.sistema ?? '',
      estado: t.estado,
      prioridad: t.prioridad,
      canal: t.canal,
      agente: t.agenteAsignadoNombre ?? '',
      facturado: etiquetaFacturacion(t.facturacion.estado),
      folioFactura: t.facturacion.folio ?? '',
      creado: t.createdAt.toISOString().slice(0, 10),
      descripcion: descripcionSinFirma(t.descripcion),
    }));
  }
}
