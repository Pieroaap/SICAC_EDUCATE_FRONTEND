import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return (
      <input
        ref={ref}
        className={cn(
          'h-10 w-full rounded-md border border-control-line bg-control px-3 text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-ink focus:ring-2 focus:ring-ink/10 aria-[invalid=true]:border-danger disabled:cursor-not-allowed disabled:bg-subtle disabled:text-ink-muted',
          className,
        )}
        {...props}
      />
    );
  },
);
