import { describe, expect, it } from 'vitest';
import { contactoDeEmpresa } from '../../src/application/contactos/contactoDeEmpresa.js';

const c = (id: string, email: string | null, empresaId = 'e1') => ({ id, email, empresaId });

describe('contactoDeEmpresa', () => {
  const empresa = { id: 'e1', contactoPrincipalId: 'p', contactoAlternativoId: 'a' };
  it('principal → alternativo → cualquiera, y gana quien tenga correo', () => {
    expect(contactoDeEmpresa(empresa, [c('x', 'x@x.mx'), c('a', 'a@x.mx'), c('p', 'p@x.mx')])?.id).toBe('p');
    expect(contactoDeEmpresa(empresa, [c('x', 'x@x.mx'), c('a', 'a@x.mx'), c('p', null)])?.id).toBe('a');
    expect(contactoDeEmpresa(empresa, [c('x', null), c('p', null)])?.id).toBe('p');
  });
  it('nunca toma el de otra empresa', () => {
    expect(contactoDeEmpresa(empresa, [c('p', 'p@x.mx', 'e2')])).toBeNull();
  });
});
