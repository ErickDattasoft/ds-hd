import { zipSync } from 'fflate';
import type { IAdjuntoTicketRepository } from '../../core/ports/repositories/IAdjuntoTicketRepository.js';
import type { ITicketQueries } from '../../core/ports/repositories/ITicketQueries.js';
import { sanearNombreArchivo, type AdjuntoTicket } from '../../core/entities/AdjuntoTicket.js';
import { ForbiddenError } from '../../core/errors/DomainError.js';
import type { SessionUser } from '../shared/SessionUser.js';
import type { INotaImagenRepository } from '../../core/ports/repositories/INotaImagenRepository.js';

/** Tickets que tienen archivos adjuntos (imágenes, PDF, XML…), para avisar al respaldar. */
export interface ResumenImagenes {
  total: number;
  /** 🖼 Imágenes pegadas en 🗒️ Mis notas (de todo el equipo); van en la carpeta `notas/` del .zip. */
  notas?: number;
  tickets: { numero: number; imagenes: number }[];
}

const EXTENSION: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

/**
 * Los archivos de los tickets (imágenes pegadas o adjuntas, y también PDF, XML, Excel…) no van
 * en el JSON del respaldo: viven aparte, en `tickets_adjuntos`. Al respaldar se avisa qué tickets
 * tienen y se bajan en un .zip, cada uno con el folio de su ticket en el nombre
 * (`ticket-1059-1.png`, `ticket-1059-2-factura.pdf`). (El campo `imagenes` del resumen cuenta
 * todos los archivos del ticket; se llama así por compatibilidad con la página.)
 */
export class ImagenesRespaldoService {
  constructor(
    private readonly adjuntos: IAdjuntoTicketRepository,
    private readonly tickets: ITicketQueries,
    private readonly notaImagenes?: INotaImagenRepository,
  ) {}

  async resumen(actor: SessionUser): Promise<ResumenImagenes> {
    const porTicket = await this.agrupar(actor);
    const notas = this.notaImagenes ? (await this.notaImagenes.listarTodas()).length : 0;
    return {
      ...(notas ? { notas } : {}),
      total: porTicket.reduce((n, g) => n + g.imagenes.length, 0),
      tickets: porTicket.map((g) => ({ numero: g.numero, imagenes: g.imagenes.length })),
    };
  }

  /** Zip con los archivos de los folios indicados (todos, si no se pasa la lista) y, si se pide, las imágenes de Mis notas. */
  async zip(actor: SessionUser, soloFolios?: readonly number[], conNotas = false): Promise<Buffer> {
    const archivos: Record<string, Uint8Array> = {};
    // Sin lista = todo; con lista (aunque venga vacía, p. ej. solo se marcaron las notas) = solo esos.
    const elegidos = soloFolios ? new Set(soloFolios) : null;
    for (const g of await this.agrupar(actor)) {
      if (elegidos && !elegidos.has(g.numero)) continue;
      g.imagenes.forEach((adj, i) => {
        const base64 = adj.data.slice(adj.data.indexOf(',') + 1);
        // Imágenes: solo el folio y el orden. Otros archivos: además su nombre original.
        const nombre = adj.contentType.startsWith('image/')
          ? `ticket-${g.numero}-${i + 1}.${EXTENSION[adj.contentType] ?? adj.contentType.split('/')[1] ?? 'img'}`
          : `ticket-${g.numero}-${i + 1}-${sanearNombreArchivo(adj.nombre).replace(/[^\w.-]+/g, '-') || 'archivo'}`;
        archivos[nombre] = new Uint8Array(Buffer.from(base64, 'base64'));
      });
    }
    // 🗒️ Imágenes de las notas (en el respaldo completo o si se marcaron): `notas/<uid>/…`.
    if ((!elegidos || conNotas) && this.notaImagenes) {
      for (const img of await this.notaImagenes.listarTodas()) {
        const ext = EXTENSION[img.contentType] ?? 'img';
        const base = img.nombre.replace(/\.[^.]+$/, '').replace(/[^\w.-]+/g, '-').slice(0, 60) || 'imagen';
        archivos[`notas/${img.uid}/${img.notaId.slice(0, 8)}-${base}-${img.id.slice(0, 6)}.${ext}`] = new Uint8Array(
          Buffer.from(img.data.slice(img.data.indexOf(',') + 1), 'base64'),
        );
      }
    }
    // Casi todo ya viene comprimido (imágenes, PDF): nivel bajo, rápido; los XML sí se achican.
    return Buffer.from(zipSync(archivos, { level: 1 }));
  }

  /** Archivos agrupados por folio, en orden de folio y, dentro de cada ticket, de subida. */
  private async agrupar(actor: SessionUser): Promise<{ numero: number; imagenes: AdjuntoTicket[] }[]> {
    if (!actor.permisos.includes('configuracion:integraciones')) {
      throw new ForbiddenError('No puedes descargar respaldos');
    }
    const imagenes = await this.adjuntos.listarConContenido();
    if (!imagenes.length) return [];
    const folio = new Map((await this.tickets.listar({})).map((t) => [t.id, t.numero]));
    const grupos = new Map<number, AdjuntoTicket[]>();
    for (const img of imagenes) {
      const numero = folio.get(img.ticketId);
      if (numero === undefined) continue; // imagen de un ticket que ya no existe
      grupos.set(numero, [...(grupos.get(numero) ?? []), img]);
    }
    return [...grupos]
      .sort(([a], [b]) => a - b)
      .map(([numero, lista]) => ({
        numero,
        imagenes: lista.sort((x, y) => x.createdAt.getTime() - y.createdAt.getTime()),
      }));
  }
}
