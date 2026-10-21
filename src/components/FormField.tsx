import type { ReactNode } from 'react';

type FormFieldProps = {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
};

export function FormField({ label, htmlFor, error, children }: FormFieldProps) {
  return (
    <div className="grid gap-1.5">
      <label className="text-[13px] font-semibold text-ink" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-[13px] text-danger" id={`${htmlFor}-error`} role="alert">{error}</p>
      ) : null}
    </div>
  );
}
