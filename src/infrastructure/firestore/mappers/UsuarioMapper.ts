import { type DocumentData } from 'firebase-admin/firestore';
import { Timestamp } from '../../../core/entities/value-objects/Timestamp.js';
import { Usuario } from '../../../core/entities/Usuario.js';
import { parseRoles } from '../../../core/entities/value-objects/Rol.js';

const fecha = (v: unknown): Date | undefined =>
  v instanceof Timestamp ? v.toDate() : v instanceof Date ? v : undefined;

/** Traduce entre la entidad `Usuario` y el documento Firestore `usuarios/{uid}`. */
export const UsuarioMapper = {
  toDomain(uid: string, data: DocumentData): Usuario {
    return new Usuario({
      uid,
      email: String(data.email ?? ''),
      nombre: String(data.nombre ?? ''),
      // Documentos nuevos traen `roles: string[]`; los viejos solo `rol: string`.
      roles: parseRoles(Array.isArray(data.roles) ? data.roles.map(String) : data.rol),
      permisosExtra: Array.isArray(data.permisosExtra) ? data.permisosExtra.map(String) : [],
      permisosRevocados: Array.isArray(data.permisosRevocados)
        ? data.permisosRevocados.map(String)
        : [],
      activo: data.activo !== false,
      empresaId: data.empresaId ?? null,
      empresasAdicionales: Array.isArray(data.empresasAdicionales) ? data.empresasAdicionales.map(String) : [],
      agente: {
        grupo: data.agente?.grupo ?? null,
        capacidadMax: Number(data.agente?.capacidadMax ?? 0),
        disponibleAsignacion: data.agente?.disponibleAsignacion !== false,
      },
      distribuidor: data.distribuidor ?? null,
      firma: data.firma ?? null,
      encabezado: data.encabezado ?? null,
      predeterminadosTicket: data.predeterminadosTicket ?? null,
      contactosSoporte: Array.isArray(data.contactosSoporte) ? data.contactosSoporte : [],
      totpSecreto: data.totpSecreto ?? null,
      totpActivo: data.totpActivo === true,
      usarNotas: data.usarNotas === true,
      stickyDesde: typeof data.stickyDesde === 'string' ? data.stickyDesde : null,
      conectorSticky:
        data.conectorSticky && typeof data.conectorSticky.hash === 'string'
          ? {
              hash: data.conectorSticky.hash,
              creadoEn: fecha(data.conectorSticky.creadoEn) ?? new Date(),
              ultimaSync: fecha(data.conectorSticky.ultimaSync) ?? null,
              ultimoResumen: typeof data.conectorSticky.ultimoResumen === 'string' ? data.conectorSticky.ultimoResumen : null,
            }
          : null,
      createdAt: fecha(data.createdAt) ?? new Date(),
      updatedAt: fecha(data.updatedAt) ?? new Date(),
      lastLoginAt: fecha(data.lastLoginAt) ?? null,
    });
  },

  toDocument(u: Usuario): DocumentData {
    return {
      email: u.email.value,
      nombre: u.nombre,
      roles: u.roles,
      permisosExtra: u.permisosExtra,
      permisosRevocados: u.permisosRevocados,
      activo: u.activo,
      empresaId: u.empresaId,
      empresasAdicionales: u.empresasAdicionales,
      agente: {
        grupo: u.agente.grupo,
        capacidadMax: u.agente.capacidadMax,
        disponibleAsignacion: u.agente.disponibleAsignacion,
      },
      distribuidor: u.distribuidor,
      firma: u.firma,
      encabezado: u.encabezado,
      predeterminadosTicket: u.predeterminadosTicket,
      contactosSoporte: u.contactosSoporte,
      totpSecreto: u.totpSecreto,
      totpActivo: u.totpActivo,
      usarNotas: u.usarNotas,
      stickyDesde: u.stickyDesde,
      conectorSticky: u.conectorSticky
        ? {
            hash: u.conectorSticky.hash,
            creadoEn: Timestamp.fromDate(u.conectorSticky.creadoEn),
            ultimaSync: u.conectorSticky.ultimaSync ? Timestamp.fromDate(u.conectorSticky.ultimaSync) : null,
            ultimoResumen: u.conectorSticky.ultimoResumen,
          }
        : null,
      createdAt: Timestamp.fromDate(u.createdAt),
      updatedAt: Timestamp.fromDate(u.updatedAt),
      lastLoginAt: u.lastLoginAt ? Timestamp.fromDate(u.lastLoginAt) : null,
      emailLower: u.email.value,
    };
  },
};
