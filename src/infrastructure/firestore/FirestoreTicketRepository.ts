import type { DocumentData, DocumentReference, Firestore, WriteBatch } from 'firebase-admin/firestore';
import type { ITicketRepository } from '../../core/ports/repositories/ITicketRepository.js';
import type { Ticket } from '../../core/entities/Ticket.js';
import { esPlatica, type EventoTicket, type NotaTicket } from '../../core/entities/NotaTicket.js';
import { TicketMapper } from './mappers/TicketMapper.js';
import { Timestamp } from '../../core/entities/value-objects/Timestamp.js';

const COL = 'tickets';

/** Implementación Firestore de {@link ITicketRepository} (`tickets/{id}` + subcolecciones). */
export class FirestoreTicketRepository implements ITicketRepository {
  constructor(private readonly db: Firestore) {}

  async findById(id: string): Promise<Ticket | null> {
    const snap = await this.db.collection(COL).doc(id).get();
    return snap.exists ? TicketMapper.toDomain(snap.id, snap.data()!) : null;
  }

  async findByNumero(numero: number): Promise<Ticket | null> {
    // Un folio puede tener su ticket real y su marcador "eliminado": gana el real.
    const q = await this.db.collection(COL).where('numero', '==', numero).limit(2).get();
    const doc = q.docs.find((d) => d.data().eliminadoPorAdmin !== true) ?? q.docs[0];
    return doc ? TicketMapper.toDomain(doc.id, doc.data()) : null;
  }

  async save(ticket: Ticket): Promise<void> {
    await this.db.collection(COL).doc(ticket.id).set(TicketMapper.toDocument(ticket), { merge: true });
  }

  /** Borra un ticket con sus notas y eventos, leyendo solo las subcolecciones de ese ticket. */
  async eliminar(id: string): Promise<void> {
    const ref = this.db.collection(COL).doc(id);
    const refs = [];
    for (const sub of ['notas', 'eventos']) {
      const hijos = await ref.collection(sub).get();
      for (const h of hijos.docs) refs.push(h.ref);
    }
    refs.push(ref);
    await this.enTandas(refs, (batch, r) => batch.delete(r));
  }

  /**
   * Borrado permanente de varios tickets con sus notas y eventos.
   *
   * El coste está en las LECTURAS: preguntar por las dos subcolecciones de cada ticket son dos
   * peticiones por ticket (112 para vaciar una tabla de 56), y un worker tiene un tope por
   * request bastante más bajo que eso. Con una consulta de grupo por subcolección son dos
   * lecturas en total, se filtran por ticket en memoria y los borrados van en tandas.
   */
  async eliminarVarios(ids: string[]): Promise<void> {
    if (!ids.length) return;
    const objetivo = new Set(ids);
    const refs = [];
    for (const sub of ['notas', 'eventos']) {
      const hijos = await this.db.collectionGroup(sub).get();
      for (const h of hijos.docs) {
        // `tickets/<id>/<sub>/<doc>`: solo los hijos de los tickets que se están borrando.
        const partes = h.ref.path.split('/');
        if (partes[0] === COL && objetivo.has(partes[1] ?? '')) refs.push(h.ref);
      }
    }
    for (const id of ids) refs.push(this.db.collection(COL).doc(id));
    await this.enTandas(refs, (batch, ref) => batch.delete(ref));
  }

  async listarDetalleTodos(): Promise<Map<string, { notas: NotaTicket[]; eventos: EventoTicket[] }>> {
    const out = new Map<string, { notas: NotaTicket[]; eventos: EventoTicket[] }>();
    const de = (ticketId: string) => {
      let d = out.get(ticketId);
      if (!d) out.set(ticketId, (d = { notas: [], eventos: [] }));
      return d;
    };
    const [notas, eventos] = await Promise.all([
      this.db.collectionGroup('notas').get(),
      this.db.collectionGroup('eventos').get(),
    ]);
    // `tickets/<id>/<sub>/<doc>`: el grupo también trae subcolecciones homónimas de otras colecciones.
    for (const h of notas.docs) {
      const [col, ticketId] = h.ref.path.split('/');
      if (col === COL && ticketId) de(ticketId).notas.push(TicketMapper.notaToDomain(h.id, h.data()));
    }
    for (const h of eventos.docs) {
      const [col, ticketId] = h.ref.path.split('/');
      if (col === COL && ticketId) de(ticketId).eventos.push(TicketMapper.eventoToDomain(h.id, h.data()));
    }
    for (const d of out.values()) {
      d.notas.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
      d.eventos.sort((a, b) => a.at.getTime() - b.at.getTime());
    }
    return out;
  }

  /** Ticket + sus notas + sus eventos en una sola escritura. */
  async guardarConDetalle(
    ticket: Ticket,
    notas: NotaTicket[],
    eventos: EventoTicket[],
  ): Promise<void> {
    await this.guardarVariosConDetalle([{ ticket, notas, eventos }]);
  }

  /**
   * Muchos tickets con su detalle, agrupados en tandas de 500 escrituras.
   *
   * Un commit por ticket ya eran 56 peticiones en el respaldo real, por encima del tope de
   * subpeticiones de un worker por sí solas. Así, los 56 tickets con sus 148 entradas de
   * actividad caben en una sola llamada.
   */
  async guardarVariosConDetalle(
    items: { ticket: Ticket; notas: NotaTicket[]; eventos: EventoTicket[] }[],
  ): Promise<void> {
    const escrituras: { ref: DocumentReference; datos: DocumentData; merge: boolean }[] = [];
    for (const { ticket, notas, eventos } of items) {
      const ref = this.db.collection(COL).doc(ticket.id);
      const datos = TicketMapper.toDocument(ticket);
      escrituras.push({ ref, datos: notas.some(esPlatica) ? { ...datos, conPlatica: true } : datos, merge: true });
      for (const n of notas) {
        escrituras.push({ ref: ref.collection('notas').doc(n.id), datos: TicketMapper.notaToDoc(n), merge: false });
      }
      for (const e of eventos) {
        escrituras.push({ ref: ref.collection('eventos').doc(e.id), datos: TicketMapper.eventoToDoc(e), merge: false });
      }
    }
    await this.enTandas(escrituras, (batch, w) => batch.set(w.ref, w.datos, { merge: w.merge }));
  }

  /** Aplica `op` a cada elemento repartiéndolos en lotes de 500 (el máximo de un commit). */
  private async enTandas<T>(items: T[], op: (batch: WriteBatch, item: T) => void): Promise<void> {
    for (let i = 0; i < items.length; i += 500) {
      const batch = this.db.batch();
      for (const item of items.slice(i, i + 500)) op(batch, item);
      await batch.commit();
    }
  }

  async contarNotas(ticketId: string): Promise<number> {
    return (await this.db.collection(COL).doc(ticketId).collection('notas').count().get()).data().count;
  }

  async agregarNota(ticketId: string, nota: NotaTicket): Promise<void> {
    const ref = this.db.collection(COL).doc(ticketId);
    if (!esPlatica(nota)) {
      await ref.collection('notas').doc(nota.id).set(TicketMapper.notaToDoc(nota));
      return;
    }
    const batch = this.db.batch();
    batch.set(ref.collection('notas').doc(nota.id), TicketMapper.notaToDoc(nota));
    batch.set(ref, { conPlatica: true, cacheMod: Timestamp.now() }, { merge: true });
    await batch.commit();
  }

  async editarNota(ticketId: string, notaId: string, cuerpo: string, editadaEn: Date): Promise<void> {
    await this.db
      .collection(COL)
      .doc(ticketId)
      .collection('notas')
      .doc(notaId)
      .set({ cuerpo, editadaEn: Timestamp.fromDate(editadaEn) }, { merge: true });
  }

  async eliminarNota(ticketId: string, notaId: string): Promise<void> {
    const ref = this.db.collection(COL).doc(ticketId);
    await ref.collection('notas').doc(notaId).delete();
    const quedan = await this.listarNotas(ticketId);
    if (!quedan.some(esPlatica)) await ref.set({ conPlatica: false, cacheMod: Timestamp.now() }, { merge: true });
  }

  async marcarConPlatica(): Promise<number> {
    const [notas, yaMarcados] = await Promise.all([
      this.db.collectionGroup('notas').get(),
      this.db.collection(COL).where('conPlatica', '==', true).get(),
    ]);
    const marcados = new Set(yaMarcados.docs.map((d) => d.id));
    const pendientes = new Set<string>();
    for (const h of notas.docs) {
      const ticket = h.ref.parent.parent;
      if (ticket?.parent.id === COL && !marcados.has(ticket.id) && esPlatica(TicketMapper.notaToDomain(h.id, h.data()))) {
        pendientes.add(ticket.id);
      }
    }
    await this.enTandas([...pendientes], (batch, id) =>
      batch.set(this.db.collection(COL).doc(id), { conPlatica: true, cacheMod: Timestamp.now() }, { merge: true }),
    );
    return pendientes.size;
  }

  async renombrarEstado(viejo: string, nuevo: string): Promise<number> {
    const snap = await this.db.collection(COL).where('estado', '==', viejo).get();
    await this.enTandas(snap.docs, (batch, d) =>
      batch.set(d.ref, { estado: nuevo, estadoSlug: nuevo.toLowerCase(), cacheMod: Timestamp.now() }, { merge: true }),
    );
    return snap.docs.length;
  }

  async renombrarEstadoSinMayusculas(viejo: string, nuevo: string): Promise<number> {
    const [exacto, porSlug] = await Promise.all([
      this.db.collection(COL).where('estado', '==', viejo).get(),
      this.db.collection(COL).where('estadoSlug', '==', viejo.toLowerCase()).get(),
    ]);
    const docs = new Map([...exacto.docs, ...porSlug.docs].map((d) => [d.id, d]));
    const pendientes = [...docs.values()].filter((d) => d.data().estado !== nuevo);
    await this.enTandas(pendientes, (batch, d) =>
      batch.set(d.ref, { estado: nuevo, estadoSlug: nuevo.toLowerCase(), cacheMod: Timestamp.now() }, { merge: true }),
    );
    return pendientes.length;
  }

  async listarNotas(ticketId: string): Promise<NotaTicket[]> {
    const snap = await this.db
      .collection(COL)
      .doc(ticketId)
      .collection('notas')
      .orderBy('createdAt', 'asc')
      .get();
    return snap.docs.map((d) => TicketMapper.notaToDomain(d.id, d.data()));
  }

  async registrarEvento(ticketId: string, evento: EventoTicket): Promise<void> {
    await this.db
      .collection(COL)
      .doc(ticketId)
      .collection('eventos')
      .doc(evento.id)
      .set(TicketMapper.eventoToDoc(evento));
  }

  async listarEventos(ticketId: string): Promise<EventoTicket[]> {
    const snap = await this.db
      .collection(COL)
      .doc(ticketId)
      .collection('eventos')
      .orderBy('at', 'asc')
      .get();
    return snap.docs.map((d) => TicketMapper.eventoToDomain(d.id, d.data()));
  }
}
