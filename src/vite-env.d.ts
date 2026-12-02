/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  /** WhatsApp de soporte con código de país (p. ej. 51987654321). Sin valor, no se muestra el enlace. */
  readonly VITE_SOPORTE_WHATSAPP?: string;
}
