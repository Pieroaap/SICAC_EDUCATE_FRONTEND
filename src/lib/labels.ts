/** Textos en español para los códigos que devuelve la API (con tildes y sin guiones bajos). */
export const benefitLabel: Record<string, string> = {
  normal: 'Sin beneficio',
  becado: 'Becado',
  credito: 'Crédito',
  becado_credito: 'Becado y crédito',
};

export const benefitTypeLabel: Record<string, string> = {
  regular: 'Regular',
  media_beca: 'Media beca',
  tercio_beca: 'Tercio de beca',
  especial: 'Especial',
  beca_completa: 'Beca completa',
};

/** Último recurso para un código desconocido: "sin_contestar" → "Sin contestar". */
export function humanizeCode(value: string | null | undefined): string {
  if (!value) return '—';
  const text = value.replaceAll('_', ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const weekdayLabel: Record<string, string> = {
  lunes: 'Lunes', martes: 'Martes', miercoles: 'Miércoles', jueves: 'Jueves', viernes: 'Viernes', sabado: 'Sábado', domingo: 'Domingo',
};

const shortDate = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const shortDateYear = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "2027-01-11" y "2027-02-26" → "11 ene – 26 feb 2027". */
export function formatDateRange(from: string, to: string): string {
  const a = new Date(`${from.slice(0, 10)}T00:00:00Z`);
  const b = new Date(`${to.slice(0, 10)}T00:00:00Z`);
  const sameYear = a.getUTCFullYear() === b.getUTCFullYear();
  const left = (sameYear ? shortDate : shortDateYear).format(a).replaceAll('.', '');
  return `${left} – ${shortDateYear.format(b).replaceAll('.', '')}`;
}

export const modalityLabel: Record<string, string> = { presencial: 'Presencial', virtual: 'Virtual', hibrido: 'Híbrido' };
