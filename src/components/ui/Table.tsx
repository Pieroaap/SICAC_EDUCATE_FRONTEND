import type { HTMLAttributes, KeyboardEvent, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('overflow-x-auto', className)}>
      <table className="w-full border-collapse text-[14px] max-sm:[&_td]:whitespace-nowrap max-sm:[&_th]:whitespace-nowrap">{children}</table>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return (
    <thead>
      <tr className="border-b border-line">{children}</tr>
    </thead>
  );
}

type Align = 'left' | 'right' | 'center';

export function Th({ align = 'left', className, ...rest }: ThHTMLAttributes<HTMLTableCellElement> & { align?: Align }) {
  return (
    <th
      scope="col"
      className={cn(
        'h-10 px-4 text-[12px] font-semibold tracking-wide whitespace-nowrap text-muted uppercase first:pl-5 last:pr-5',
        align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left',
        className,
      )}
      {...rest}
    />
  );
}

export function Td({ align = 'left', className, ...rest }: TdHTMLAttributes<HTMLTableCellElement> & { align?: Align }) {
  return (
    <td
      className={cn(
        'h-12 px-4 py-2 align-middle first:pl-5 last:pr-5',
        align === 'right' ? 'tabular text-right' : align === 'center' ? 'text-center' : 'text-left',
        className,
      )}
      {...rest}
    />
  );
}

/** Fila; si recibe onOpen se puede abrir con clic o Enter. */
export function Tr({ onOpen, className, children, ...rest }: HTMLAttributes<HTMLTableRowElement> & { onOpen?: () => void }) {
  const onKeyDown = (e: KeyboardEvent<HTMLTableRowElement>) => {
    if (onOpen && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onOpen();
    }
  };
  return (
    <tr
      className={cn('border-b border-line last:border-b-0', onOpen && 'cursor-pointer hover:bg-canvas focus-visible:bg-canvas', className)}
      onClick={onOpen}
      onKeyDown={onOpen ? onKeyDown : undefined}
      tabIndex={onOpen ? 0 : undefined}
      {...rest}
    >
      {children}
    </tr>
  );
}
