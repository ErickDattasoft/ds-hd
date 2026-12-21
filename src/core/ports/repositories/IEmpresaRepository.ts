import type { Empresa } from '../../entities/Empresa.js';

/** Filtros para listar empresas. */
export interface ListarEmpresasFiltro {
  activa?: boolean;
  texto?: string;
  /** Solo empresas marcadas como favoritas. */
  favorita?: boolean;
  /** Solo empresas con este sistema contratado. */
  sistema?: string;
}

/** Persistencia de empresas (`empresas/{id}`). */
export interface IEmpresaRepository {
  findById(id: string): Promise<Empresa | null>;
  list(filtro?: ListarEmpresasFiltro): Promise<Empresa[]>;
  /** Cuántas hay, sin traerlas: lo resuelve el servidor con un conteo agregado. */
  contar(soloActivas?: boolean): Promise<number>;
  /** Guarda muchas de golpe (importaciones), agrupando las llamadas. */
  guardarVarias(empresas: Empresa[]): Promise<void>;
  /** Borra muchas de golpe, agrupando las llamadas. */
  eliminarVarias(ids: string[]): Promise<void>;
  save(empresa: Empresa): Promise<void>;
  /** Borrado permanente (solo desde la papelera). */
  eliminar(id: string): Promise<void>;
  /** ¿Hay otra empresa con ese nombre? Con `soloActivas`, las archivadas (papelera/unidas) no cuentan. */
  existePorNombre(nombre: string, exceptoId?: string, soloActivas?: boolean): Promise<boolean>;
  /** Empresas activas cuyo aniversario de fundación cae en alguno de esos `MM-DD` (máx. 30). */
  fundacionEn(mesDias: string[]): Promise<Empresa[]>;
}
