import { MessageCircle } from 'lucide-react';
import { cn } from '../lib/cn';
import { supportWhatsAppEnabled, supportWhatsAppUrl } from '../lib/support';

/** Enlace a la secretaría por WhatsApp. No se muestra si el número no está configurado. */
export function SupportLink({
  children = 'Escríbenos por WhatsApp',
  message = 'Hola, necesito ayuda con mi acceso a SICAC.',
  className,
}: { children?: React.ReactNode; message?: string; className?: string }) {
  if (!supportWhatsAppEnabled) return null;
  return (
    <a
      className={cn('support-link', className)}
      href={supportWhatsAppUrl(message)}
      rel="noopener noreferrer"
      target="_blank"
    >
      <MessageCircle aria-hidden size={17} />
      <span>{children}</span>
    </a>
  );
}
