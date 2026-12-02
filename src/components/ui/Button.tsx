import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

const buttonVariants = cva(
  'inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 text-sm font-semibold leading-none transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        // Acción principal en rojo institucional; el resto, neutro con acento rojo al pasar.
        primary: 'bg-brand text-white hover:bg-brand-hover',
        secondary: 'border border-line-strong bg-surface text-ink hover:border-brand hover:text-brand',
        ghost: 'px-2.5 text-ink-secondary hover:bg-brand-wash hover:text-brand',
        destructive: 'border border-danger/40 bg-surface text-danger hover:bg-danger-wash',
      },
      size: {
        md: '',
        sm: 'h-8 px-3 text-[13px]',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>
  & VariantProps<typeof buttonVariants>
  & { asChild?: boolean };

export function Button({
  asChild,
  className,
  variant,
  size,
  type = 'button',
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot : 'button';
  return (
    <Component
      className={cn(buttonVariants({ variant, size }), className)}
      {...(asChild ? props : { type, ...props })}
    />
  );
}
