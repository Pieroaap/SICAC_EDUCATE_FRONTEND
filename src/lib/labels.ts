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
