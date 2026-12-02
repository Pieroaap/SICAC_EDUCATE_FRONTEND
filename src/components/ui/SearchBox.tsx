import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { Input } from './Field';

/** Buscador que espera a que la persona deje de escribir antes de filtrar. */
export function SearchBox({ value, onChange, label, placeholder }: { value: string; onChange: (v: string) => void; label: string; placeholder: string }) {
  const [text, setText] = useState(value);
  const latest = useRef(onChange);
  useEffect(() => {
    latest.current = onChange;
  });
  useEffect(() => {
    if (text === value) return;
    const t = setTimeout(() => latest.current(text), 300);
    return () => clearTimeout(t);
  }, [text, value]);
  return (
    <div className="relative min-w-[220px] flex-1">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <Input type="search" aria-label={label} placeholder={placeholder} className="pl-9" value={text} onChange={(e) => setText(e.target.value)} />
    </div>
  );
}
