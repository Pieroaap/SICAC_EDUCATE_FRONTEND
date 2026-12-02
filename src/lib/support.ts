/** Número de WhatsApp de soporte con código de país, solo dígitos (p. ej. 51987654321). */
const number = (import.meta.env.VITE_SOPORTE_WHATSAPP ?? '').replace(/\D/g, '');

export const supportWhatsAppEnabled = number.length >= 8;

export function supportWhatsAppUrl(message: string) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
