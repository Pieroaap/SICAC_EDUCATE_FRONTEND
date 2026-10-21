import { useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from './Button';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Evita cerrar con Escape o clic afuera mientras se guarda. */
  busy?: boolean;
  /** El contenido maneja su propio desplazamiento y pie (formularios largos). */
  flush?: boolean;
}

/** Diálogo modal nativo (<dialog>): foco atrapado y Escape sin librerías. */
export function Dialog({ open, onClose, title, description, children, footer, size = 'md', busy, flush }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) onClose();
      }}
      className={cn(
        'm-auto max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-line bg-surface p-0 text-ink shadow-pop',
        size === 'sm' ? 'max-w-md' : size === 'lg' ? 'max-w-3xl' : size === 'xl' ? 'max-w-5xl' : 'max-w-xl',
      )}
    >
      {open && (
        <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
          <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-6 py-4">
            <div>
              <h2 id="dialog-title" className="text-[18px] font-bold tracking-[-0.01em]">
                {title}
              </h2>
              {description && <p className="mt-1 text-[14px] text-ink-muted">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="-mr-2 rounded-md p-1.5 text-ink-muted hover:bg-brand-wash hover:text-brand disabled:opacity-40"
              aria-label="Cerrar"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          {flush ? children : <div className="dialog-body overflow-y-auto px-6 py-5">{children}</div>}
          {footer && <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-line bg-canvas px-6 py-3">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  busy?: boolean;
  tone?: 'primary' | 'danger';
}

export function ConfirmDialog({ open, title, children, confirmLabel, onConfirm, onClose, busy, tone = 'primary' }: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      busy={busy}
      footer={
        <>
          <Button onClick={onClose} disabled={busy} variant="secondary">
            Cancelar
          </Button>
          <Button variant={tone === 'danger' ? 'destructive' : 'primary'} onClick={onConfirm} disabled={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-[14px] leading-relaxed text-ink-secondary">{children}</div>
    </Dialog>
  );
}

interface ReasonDialogProps {
  open: boolean;
  title: string;
  description?: ReactNode;
  label: string;
  confirmLabel: string;
  onConfirm: (reason: string) => void;
  onClose: () => void;
  busy?: boolean;
  tone?: 'primary' | 'danger';
  minLength?: number;
}

/** Confirmación que pide un motivo escrito (reemplaza a window.prompt). */
export function ReasonDialog({ open, title, description, label, confirmLabel, onConfirm, onClose, busy, tone = 'primary', minLength = 3 }: ReasonDialogProps) {
  return open ? (
    <ReasonDialogContent
      busy={busy}
      confirmLabel={confirmLabel}
      description={description}
      label={label}
      minLength={minLength}
      onClose={onClose}
      onConfirm={onConfirm}
      title={title}
      tone={tone}
    />
  ) : null;
}

function ReasonDialogContent({ title, description, label, confirmLabel, onConfirm, onClose, busy, tone, minLength = 3 }: Omit<ReasonDialogProps, 'open'>) {
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const short = reason.trim().length < minLength;
  return (
    <ConfirmDialog
      busy={busy}
      confirmLabel={confirmLabel}
      onClose={onClose}
      onConfirm={() => {
        setTouched(true);
        if (!short) onConfirm(reason.trim());
      }}
      open
      title={title}
      tone={tone}
    >
      {description ? <div className="mb-3">{description}</div> : null}
      <label className="block text-[13px] font-semibold text-ink" htmlFor="reason-dialog-text">{label}</label>
      <textarea
        aria-invalid={touched && short ? true : undefined}
        className="mt-1.5 block min-h-20 w-full rounded-md border border-control-line bg-control px-3 py-2 text-[14px] text-ink focus:border-ink focus:outline-none"
        id="reason-dialog-text"
        onChange={(event) => setReason(event.target.value)}
        value={reason}
      />
      {touched && short ? <p className="mt-1 text-[13px] text-danger">Escribe al menos {minLength} caracteres.</p> : null}
    </ConfirmDialog>
  );
}
