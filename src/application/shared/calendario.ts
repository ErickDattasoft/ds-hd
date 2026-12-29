/** Una cita para «Agregar a calendario» (Google, Outlook, Apple). */
export interface CitaCalendario {
  /** Identificador estable: si se vuelve a agregar el .ics, el calendario actualiza la misma cita. */
  uid: string;
  titulo: string;
  inicio: Date;
  duracionMs: number;
  detalle?: string;
  lugar?: string;
  /** Minutos antes para el aviso del .ics (Google usa los avisos de la cuenta de cada quien). */
  avisoMinutos?: number;
}

const fechaIcs = (d: Date): string => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const escaparIcs = (t: string): string => t.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const fin = (c: CitaCalendario): Date => new Date(c.inicio.getTime() + c.duracionMs);

/** Link que abre Google Calendar con la cita ya llena (la persona revisa y guarda). */
export function linkGoogleCalendar(c: CitaCalendario): string {
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: c.titulo,
    dates: `${fechaIcs(c.inicio)}/${fechaIcs(fin(c))}`,
    details: c.detalle ?? '',
    location: c.lugar ?? '',
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

/** Archivo .ics de la cita, para Outlook / Apple / cualquier calendario. */
export function archivoIcs(c: CitaCalendario, ahora: Date = new Date()): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DATTASOFT//CRM//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${c.uid}@dattasoft`,
    `DTSTAMP:${fechaIcs(ahora)}`,
    `DTSTART:${fechaIcs(c.inicio)}`,
    `DTEND:${fechaIcs(fin(c))}`,
    `SUMMARY:${escaparIcs(c.titulo)}`,
    c.detalle ? `DESCRIPTION:${escaparIcs(c.detalle)}` : '',
    c.lugar ? `LOCATION:${escaparIcs(c.lugar)}` : '',
    ...(c.avisoMinutos
      ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escaparIcs(c.titulo)}`, `TRIGGER:-PT${c.avisoMinutos}M`, 'END:VALARM']
      : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter(Boolean)
    .join('\r\n');
}
