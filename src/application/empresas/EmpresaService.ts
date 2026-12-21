import type { IEmpresaRepository, ListarEmpresasFiltro } from '../../core/ports/repositories/IEmpresaRepository.js';
import type { IClock } from '../../core/ports/services/IClock.js';
import type { IIdGenerator } from '../../core/ports/services/IIdGenerator.js';
import { Empresa } from '../../core/entities/Empresa.js';
import { normalizarFechaISO } from '../../core/entities/value-objects/fechasEspeciales.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../../core/errors/DomainError.js';
import type { BitacoraService } from '../shared/BitacoraService.js';
import type { SessionUser } from '../shared/SessionUser.js';
import type { IWebhookPublisher } from '../../core/ports/services/IWebhookPublisher.js';
import { nombreEmpresa } from '../../core/entities/value-objects/nombres.js';

/** Datos editables de una empresa (alta o edición). */
export interface DatosEmpresa {
  nombre: string;
  rfc?: string;
  razonSocial?: string;
  direccion?: string;
  telefono?: string;
  telefonoAlternativo?: string;
  email?: string;
  emailAlternativo?: string;
  /** Contactos marcados como principal y alternativo; deben ser de esta empresa (lo cuida el controlador). */
  contactoPrincipalId?: string | null;
  contactoAlternativoId?: string | null;
  sistemasContratados?: string[];
  /** Fecha de vigencia de licencia por sistema, formato ISO `YYYY-MM-DD`. */
  vigencias?: Record<string, string>;
  /** Versión instalada por sistema (texto libre). */
  versionesInstaladas?: Record<string, string>;
  /** Campos personalizados libres. */
  camposExtra?: { etiqueta: string; valor: string }[];
  notas?: string;
  /** ISO `YYYY-MM-DD`; vacío lo borra; sin definir no se toca (p. ej. al importar Excel). */
  fechaFundacion?: string | null;
}

/** Gestión de empresas (CRUD + archivar). */
export class EmpresaService {
  constructor(
    private readonly repo: IEmpresaRepository,
    private readonly ids: IIdGenerator,
    private readonly clock: IClock,
    private readonly bitacora: BitacoraService,
    private readonly webhooks?: IWebhookPublisher,
  ) {}

  listar(filtro?: ListarEmpresasFiltro): Promise<Empresa[]> {
    return this.repo.list(filtro);
  }

  async obtener(id: string): Promise<Empresa> {
    const e = await this.repo.findById(id);
    if (!e) throw new NotFoundError('Empresa', id);
    return e;
  }

  private assertPuedeEscribir(actor: SessionUser): void {
    if (!actor.permisos.includes('empresas:crear') && !actor.permisos.includes('empresas:editar')) {
      throw new ForbiddenError('No puedes modificar empresas');
    }
  }

  /**
   * `notificar: false` para altas masivas (importar Excel): el aviso de "empresa nueva" al
   * equipo es por cada alta a mano, como en el CRM viejo.
   */
  async crear(actor: SessionUser, datos: DatosEmpresa, opciones: { notificar?: boolean } = {}): Promise<Empresa> {
    if (!actor.permisos.includes('empresas:crear')) throw new ForbiddenError('No puedes crear empresas');
    if (await this.repo.existePorNombre(datos.nombre)) {
      throw new ConflictError(`Ya existe una empresa llamada "${datos.nombre}"`);
    }
    const empresa = new Empresa({
      id: this.ids.newId(),
      ...datos,
      creadoPorUid: actor.uid,
      createdAt: this.clock.now(),
    });
    await this.repo.save(empresa);
    await this.bitacora.registrar({
      actor,
      accion: 'crear',
      modulo: 'empresas',
      entidadTipo: 'Empresa',
      entidadId: empresa.id,
      resumen: `Empresa creada: ${empresa.nombre}`,
    });
    if (opciones.notificar !== false) {
      await this.webhooks?.publicar({
        evento: 'empresa.creada',
        canal: 'empresas',
        payload: { id: empresa.id, nombre: empresa.nombre, rfc: empresa.rfc ?? '', registradaPor: actor.nombre },
      });
    }
    return empresa;
  }

  async actualizar(actor: SessionUser, id: string, datos: DatosEmpresa): Promise<Empresa> {
    this.assertPuedeEscribir(actor);
    const empresa = await this.obtener(id);
    // Una archivada (en la papelera o ya unida con otra) con ese nombre no impide renombrar.
    if (datos.nombre !== empresa.nombre && (await this.repo.existePorNombre(datos.nombre, id, true))) {
      throw new ConflictError(`Ya existe otra empresa llamada "${datos.nombre}"`);
    }
    const ahora = this.clock.now();
    empresa.nombre = nombreEmpresa(datos.nombre);
    empresa.rfc = datos.rfc?.trim().toUpperCase() || null;
    empresa.razonSocial = datos.razonSocial?.trim() || null;
    empresa.direccion = datos.direccion?.trim() || null;
    empresa.telefono = datos.telefono?.trim() || null;
    empresa.telefonoAlternativo = datos.telefonoAlternativo?.trim() || null;
    empresa.email = datos.email?.trim().toLowerCase() || null;
    empresa.emailAlternativo = datos.emailAlternativo?.trim().toLowerCase() || null;
    if (datos.contactoPrincipalId !== undefined) empresa.contactoPrincipalId = datos.contactoPrincipalId || null;
    if (datos.contactoAlternativoId !== undefined) empresa.contactoAlternativoId = datos.contactoAlternativoId || null;
    empresa.sistemasContratados = [...new Set((datos.sistemasContratados ?? []).map((s) => s.trim()).filter(Boolean))];
    empresa.vigencias = Empresa.sanearVigencias(datos.vigencias, empresa.sistemasContratados);
    empresa.versionesInstaladas = Empresa.sanearMapaSistemas(datos.versionesInstaladas, empresa.sistemasContratados);
    empresa.camposExtra = (datos.camposExtra ?? [])
      .map((c) => ({ etiqueta: c.etiqueta.trim(), valor: c.valor.trim() }))
      .filter((c) => c.etiqueta || c.valor);
    empresa.notas = datos.notas?.trim() || null;
    if (datos.fechaFundacion !== undefined) empresa.fechaFundacion = normalizarFechaISO(datos.fechaFundacion);
    empresa.updatedAt = ahora;
    await this.repo.save(empresa);
    await this.bitacora.registrar({
      actor,
      accion: 'editar',
      modulo: 'empresas',
      entidadTipo: 'Empresa',
      entidadId: id,
      resumen: `Empresa editada: ${empresa.nombre}`,
    });
    return empresa;
  }

  /** Marca qué contacto es el principal y cuál el alternativo (lo que no se pase no cambia). */
  async marcarContactos(
    actor: SessionUser,
    id: string,
    marcas: { principal?: string | null; alternativo?: string | null },
  ): Promise<void> {
    this.assertPuedeEscribir(actor);
    const empresa = await this.obtener(id);
    if (marcas.principal !== undefined) empresa.contactoPrincipalId = marcas.principal;
    if (marcas.alternativo !== undefined) empresa.contactoAlternativoId = marcas.alternativo;
    empresa.updatedAt = this.clock.now();
    await this.repo.save(empresa);
  }

  async alternarFavorita(actor: SessionUser, id: string, favorita: boolean): Promise<void> {
    if (!actor.permisos.includes('empresas:editar')) {
      throw new ForbiddenError('No puedes marcar empresas como favoritas');
    }
    const empresa = await this.obtener(id);
    empresa.marcarFavorita(favorita, this.clock.now());
    await this.repo.save(empresa);
    await this.bitacora.registrar({
      actor,
      accion: favorita ? 'favorita' : 'quitar_favorita',
      modulo: 'empresas',
      entidadTipo: 'Empresa',
      entidadId: id,
      resumen: `${favorita ? '⭐ Marcada' : 'Quitada de'} favoritas: ${empresa.nombre}`,
    });
  }

  async archivar(actor: SessionUser, id: string, archivar: boolean): Promise<void> {
    if (!actor.permisos.includes('empresas:eliminar')) throw new ForbiddenError('No puedes archivar empresas');
    const empresa = await this.obtener(id);
    const ahora = this.clock.now();
    if (archivar) empresa.archivar(ahora);
    else empresa.restaurar(ahora);
    await this.repo.save(empresa);
    await this.bitacora.registrar({
      actor,
      accion: archivar ? 'archivar' : 'restaurar',
      modulo: 'empresas',
      entidadTipo: 'Empresa',
      entidadId: id,
      resumen: `${archivar ? 'Archivada' : 'Restaurada'}: ${empresa.nombre}`,
    });
  }
}
