/** Un cambio del CRM para la «📝 Bitácora de cambios» de *Acerca de*. */
export interface CambioCRM {
  /** Día del cambio, `AAAA-MM-DD`. */
  fecha: string;
  /** nuevo = función nueva, arreglo = algo que fallaba, mejora = más rápido / menos consumo. */
  tipo: 'nuevo' | 'arreglo' | 'mejora';
  /** Apartado (tickets, eventos…); vacío si es general. */
  area: string;
  texto: string;
}

/** Un día de la bitácora, con sus cambios. */
export interface DiaCambios {
  fecha: string;
  /** «9 de diciembre». */
  etiqueta: string;
  cambios: CambioCRM[];
}

/** Un mes de la bitácora (`Diciembre 2026`), con sus días del más reciente al más viejo. */
export interface MesCambios {
  mes: string;
  total: number;
  dias: DiaCambios[];
}

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

/** Agrupa los cambios por mes y por día (conserva el orden: del más reciente al más viejo). */
export function cambiosPorMes(cambios: readonly CambioCRM[]): MesCambios[] {
  const meses: MesCambios[] = [];
  for (const c of cambios) {
    const [anio, mes] = c.fecha.split('-');
    const nombre = `${MESES[Number(mes) - 1] ?? mes} ${anio}`;
    let m = meses[meses.length - 1];
    if (!m || m.mes !== nombre) {
      m = { mes: nombre, total: 0, dias: [] };
      meses.push(m);
    }
    let d = m.dias[m.dias.length - 1];
    if (!d || d.fecha !== c.fecha) {
      d = { fecha: c.fecha, etiqueta: `${Number(c.fecha.slice(8, 10))} de ${(MESES[Number(mes) - 1] ?? '').toLowerCase()}`, cambios: [] };
      m.dias.push(d);
    }
    d.cambios.push(c);
    m.total++;
  }
  return meses;
}
