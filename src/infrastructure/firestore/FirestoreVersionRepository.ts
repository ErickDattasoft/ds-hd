import { type DocumentData, type Firestore } from 'firebase-admin/firestore';
import { Timestamp } from '../../core/entities/value-objects/Timestamp.js';
import type { IVersionRepository } from '../../core/ports/repositories/IVersionRepository.js';
import type { CacheColecciones } from './CacheColecciones.js';
import { VersionSistema } from '../../core/entities/VersionSistema.js';

const COL = 'versiones_sistemas';

const toDomain = (id: string, d: DocumentData): VersionSistema =>
  new VersionSistema({
    id,
    sistema: String(d.sistema ?? ''),
    versionActual: String(d.versionActual ?? ''),
    fechaLiberacion: d.fechaLiberacion ?? null,
    notasVersion: d.notasVersion ?? null,
    linkDescarga: d.linkDescarga ?? null,
    linkCartaTecnica: d.linkCartaTecnica ?? null,
    servicePacks: d.servicePacks,
    updatedAt: d.updatedAt instanceof Timestamp ? d.updatedAt.toDate() : new Date(),
    actualizadoPorUid: d.actualizadoPorUid ?? null,
  });

export class FirestoreVersionRepository implements IVersionRepository {
  /** `cache`: copia en memoria con sello de cambios (el Dashboard y Empresas la leen en cada visita). */
  constructor(
    private readonly db: Firestore,
    private readonly cache?: CacheColecciones,
  ) {}

  async findById(id: string): Promise<VersionSistema | null> {
    const s = await this.db.collection(COL).doc(id).get();
    return s.exists ? toDomain(s.id, s.data()!) : null;
  }

  async list(): Promise<VersionSistema[]> {
    const docs = this.cache
      ? await this.cache.todos(COL)
      : (await this.db.collection(COL).get()).docs.map((d) => ({ id: d.id, data: d.data() }));
    return docs
      .map((d) => toDomain(d.id, d.data))
      .sort((a, b) => a.sistema.localeCompare(b.sistema, 'es'));
  }

  async save(v: VersionSistema): Promise<void> {
    await this.db.collection(COL).doc(v.id).set(
      {
        sistema: v.sistema,
        versionActual: v.versionActual,
        fechaLiberacion: v.fechaLiberacion,
        notasVersion: v.notasVersion,
        linkDescarga: v.linkDescarga,
        linkCartaTecnica: v.linkCartaTecnica,
        servicePacks: v.servicePacks,
        updatedAt: Timestamp.fromDate(v.updatedAt),
        actualizadoPorUid: v.actualizadoPorUid,
      },
      { merge: true },
    );
  }

  async eliminar(id: string): Promise<void> {
    await this.db.collection(COL).doc(id).delete();
  }

  /** Borra muchos de golpe: uno por uno son tantas peticiones HTTP como versións, y una carga
   *  masiva (modo "sustituir" de la importación) se come el presupuesto del worker. */
  async eliminarVarios(ids: string[]): Promise<void> {
    if (!ids.length) return;
    const batch = this.db.batch();
    for (const id of ids) batch.delete(this.db.collection(COL).doc(id));
    await batch.commit();
  }
}
