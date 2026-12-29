/** Lo mínimo de un contacto para poder elegirlo. */
interface ContactoElegible {
  id?: string;
  email: string | null;
  empresaId: string;
}

/** Quiénes están marcados en la empresa como principal y alternativo. */
interface EmpresaConContactos {
  id: string;
  contactoPrincipalId?: string | null;
  contactoAlternativoId?: string | null;
}

/**
 * El contacto que le toca a un ticket cuando solo se sabe la empresa: el principal, luego el
 * alternativo, luego cualquiera de la empresa. Gana quien tenga correo, porque sin él no se le
 * puede avisar al cliente. Devuelve null si la empresa no tiene contactos.
 */
export function contactoDeEmpresa<C extends ContactoElegible>(empresa: EmpresaConContactos, contactos: readonly C[]): C | null {
  const suyos = contactos.filter((c) => c.empresaId === empresa.id);
  const marcado = (id: string | null | undefined): C[] => (id ? suyos.filter((c) => c.id === id) : []);
  const enOrden = [...marcado(empresa.contactoPrincipalId), ...marcado(empresa.contactoAlternativoId), ...suyos];
  return enOrden.find((c) => c.email) ?? enOrden[0] ?? null;
}
