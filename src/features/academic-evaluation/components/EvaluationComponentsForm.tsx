import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import type { EvaluationComponent } from '../../../api/types';
import { Button } from '../../../components/ui/Button';
import { InlineAlert } from '../../../components/ui/States';
import { cn } from '../../../lib/cn';
import {
  componentsSchema,
  type ComponentsInput,
  type ComponentsValues,
} from '../academicEvaluationForms';

type Props = {
  components: EvaluationComponent[];
  disabled: boolean;
  error?: string | undefined;
  pending: boolean;
  onCancel: () => void;
  onSave: (values: ComponentsValues) => void;
};

const control = 'h-9 w-full min-w-0 rounded-md border border-control-line bg-control px-2.5 text-[14px] text-ink outline-none transition-colors focus:border-ink focus:ring-2 focus:ring-ink/10 disabled:bg-subtle disabled:text-ink-muted';
// Columnas: n.º, nombre, tipo, fecha, estado, peso y quitar.
const columns = 'md:grid-cols-[24px_minmax(0,1fr)_120px_190px_124px_84px_36px]';

/** Editor de evaluaciones del curso: una fila por evaluación y el total del peso siempre a la vista. */
export function EvaluationComponentsForm({
  components,
  disabled,
  error,
  pending,
  onCancel,
  onSave,
}: Props) {
  const form = useForm<ComponentsInput, unknown, ComponentsValues>({
    resolver: zodResolver(componentsSchema),
    defaultValues: { components: [{ nombre: '', porcentaje: 100, orden: 1, tipo: null, fechaProgramada: null, estado: 'programada' }] },
  });
  const fields = useFieldArray({ control: form.control, name: 'components' });
  const watched = useWatch({ control: form.control, name: 'components' });
  const total = watched.reduce((sum, item) => sum + Number(item.porcentaje || 0), 0);
  const complete = Math.abs(total - 100) < 0.001;
  const locked = disabled || pending;

  useEffect(() => {
    if (components.length) {
      form.reset({
        components: components.map((item) => ({
          id: item.id,
          nombre: item.nombre,
          porcentaje: Number(item.porcentaje),
          orden: item.orden,
          tipo: item.tipo,
          fechaProgramada: item.fechaProgramada?.slice(0, 16) ?? null,
          estado: item.estado,
        })),
      });
    }
  }, [components, form]);

  const rowErrors = form.formState.errors.components;

  return (
    <form className="flex min-h-0 flex-1 flex-col" noValidate onSubmit={form.handleSubmit(onSave)}>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
        <div className={cn('hidden gap-3 px-1 pb-2 text-[12px] font-semibold text-ink-muted md:grid', columns)}>
          <span>N.º</span>
          <span>Evaluación</span>
          <span>Tipo</span>
          <span>Fecha y hora</span>
          <span>Estado</span>
          <span className="text-right">Peso %</span>
          <span />
        </div>

        <ol className="divide-y divide-line rounded-lg border border-line">
          {fields.fields.map((field, index) => {
            const rowError = rowErrors?.[index];
            const message = rowError?.nombre?.message ?? rowError?.porcentaje?.message ?? rowError?.orden?.message ?? rowError?.id?.message;
            return (
              <li className="px-3 py-3" key={field.id}>
                <div className={cn('grid grid-cols-2 items-center gap-3', columns)}>
                  <span className="hidden text-[13px] font-semibold text-ink-muted tabular-nums md:block">{index + 1}</span>
                  <input
                    aria-invalid={rowError?.nombre ? true : undefined}
                    aria-label={`Nombre de evaluación ${index + 1}`}
                    className={cn(control, 'col-span-2 md:col-span-1')}
                    disabled={locked}
                    placeholder="Ej.: Práctica 1"
                    {...form.register(`components.${index}.nombre`)}
                  />
                  <select
                    aria-label={`Tipo de evaluación ${index + 1}`}
                    className={control}
                    disabled={locked}
                    {...form.register(`components.${index}.tipo`, { setValueAs: (value) => value || null })}
                  >
                    <option value="">Otro</option>
                    <option value="tarea">Tarea</option>
                    <option value="practica">Práctica</option>
                    <option value="examen">Examen</option>
                    <option value="proyecto">Proyecto</option>
                  </select>
                  <input
                    aria-label={`Fecha de evaluación ${index + 1}`}
                    className={control}
                    disabled={locked}
                    type="datetime-local"
                    {...form.register(`components.${index}.fechaProgramada`, { setValueAs: (value) => value || null })}
                  />
                  <select
                    aria-label={`Estado de evaluación ${index + 1}`}
                    className={control}
                    disabled={locked}
                    {...form.register(`components.${index}.estado`)}
                  >
                    <option value="programada">Programada</option>
                    <option value="en_curso">En curso</option>
                    <option value="cerrada">Cerrada</option>
                  </select>
                  <input
                    aria-invalid={rowError?.porcentaje ? true : undefined}
                    aria-label={`Peso de evaluación ${index + 1}`}
                    className={cn(control, 'text-right tabular-nums')}
                    disabled={locked}
                    max={100}
                    min={0.01}
                    step="0.01"
                    type="number"
                    {...form.register(`components.${index}.porcentaje`, { valueAsNumber: true })}
                  />
                  <input type="hidden" {...form.register(`components.${index}.id`)} />
                  <input type="hidden" value={index + 1} {...form.register(`components.${index}.orden`, { valueAsNumber: true })} />
                  {!disabled ? (
                    <button
                      aria-label={`Eliminar evaluación ${index + 1}`}
                      className="grid size-9 place-items-center justify-self-end rounded-md text-ink-muted transition-colors hover:bg-brand-wash hover:text-brand disabled:pointer-events-none disabled:opacity-30"
                      disabled={pending || fields.fields.length === 1}
                      onClick={() => fields.remove(index)}
                      type="button"
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                    </button>
                  ) : <span />}
                </div>
                {message ? <p className="mt-1.5 text-[13px] text-danger">{message}</p> : null}
              </li>
            );
          })}
        </ol>

        {!disabled ? (
          <button
            className="mt-3 inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[14px] font-semibold text-brand hover:bg-brand-wash disabled:opacity-50"
            disabled={pending}
            onClick={() => fields.append({
              nombre: '',
              porcentaje: 0,
              orden: fields.fields.length + 1,
              tipo: null,
              fechaProgramada: null,
              estado: 'programada',
            })}
            type="button"
          >
            <Plus aria-hidden="true" className="size-4" /> Agregar evaluación
          </button>
        ) : null}

        {rowErrors?.message ? <p className="mt-3 text-[13px] text-danger">{rowErrors.message}</p> : null}
        {error ? <div className="mt-3"><InlineAlert>{error}</InlineAlert></div> : null}
      </div>

      <footer className="flex flex-wrap items-center gap-3 border-t border-line bg-canvas px-6 py-3">
        <div className="mr-auto min-w-[200px]">
          <p className="text-[13px] text-ink-secondary">
            Peso total:{' '}
            <strong className={cn('tabular-nums', complete ? 'text-success' : 'text-warning')}>
              {Number(total.toFixed(2))} %
            </strong>
            {complete ? null : <span className="text-ink-muted"> · debe sumar 100 % para cerrar el acta</span>}
          </p>
          <div aria-hidden="true" className="mt-1.5 h-1.5 w-48 overflow-hidden rounded-full bg-subtle">
            <div
              className={cn('h-full rounded-full', complete ? 'bg-success' : total > 100 ? 'bg-danger' : 'bg-warning')}
              style={{ width: `${Math.min(total, 100)}%` }}
            />
          </div>
        </div>
        <Button disabled={pending} onClick={onCancel} variant="secondary">
          {disabled ? 'Cerrar' : 'Cancelar'}
        </Button>
        {!disabled ? (
          <Button disabled={pending} type="submit">
            {pending ? 'Guardando…' : 'Guardar componentes'}
          </Button>
        ) : null}
      </footer>
    </form>
  );
}
