import type { ReactNode } from 'react';
import { CircleAlert, Inbox } from 'lucide-react';
import { getApiErrorMessage } from '../../api/client';
import { Button } from './Button';

export function EmptyState({ title, description, action }: { title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <Inbox className="mb-3 size-6 text-faint" aria-hidden />
      <p className="text-[15px] font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-[14px] text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-14 text-center">
      <CircleAlert className="mb-3 size-6 text-danger" aria-hidden />
      <p className="text-[15px] font-semibold text-ink">No pudimos cargar esta información</p>
      <p className="mt-1 max-w-sm text-[14px] text-muted">{getApiErrorMessage(error, 'Intente otra vez en unos segundos.')}</p>
      {onRetry && (
        <Button className="mt-4" onClick={onRetry} variant="secondary">
          Reintentar
        </Button>
      )}
    </div>
  );
}

export function TableSkeleton({ rows = 6, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div aria-busy="true" aria-label="Cargando" className="divide-y divide-line">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex h-12 items-center gap-6 px-5">
          {Array.from({ length: columns }, (_, c) => (
            <div key={c} className="skeleton h-3.5" style={{ width: c === 0 ? '18%' : `${8 + ((r + c) % 4) * 4}%` }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function InlineAlert({ tone = 'danger', title, children }: { tone?: 'danger' | 'warning' | 'info'; title?: string; children: ReactNode }) {
  const styles = {
    danger: 'border-danger/30 bg-danger-wash text-danger',
    warning: 'border-warning/30 bg-warning-wash text-warning',
    info: 'border-info/30 bg-info-wash text-info',
  }[tone];
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={`rounded-md border px-4 py-3 text-[14px] ${styles}`}>
      {title && <p className="font-semibold">{title}</p>}
      <div className={title ? 'mt-0.5' : undefined}>{children}</div>
    </div>
  );
}
