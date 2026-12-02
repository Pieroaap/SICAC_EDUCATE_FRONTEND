import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { getApiErrorMessage } from '../../../api/client';
import { Button } from '../../../components/ui/Button';
import { Badge, PageHeader, Section, type Tone } from '../../../components/ui/Display';
import { ConfirmDialog, Dialog } from '../../../components/ui/Dialog';
import { Input } from '../../../components/ui/Input';
import { EmptyState, ErrorState, InlineAlert, TableSkeleton } from '../../../components/ui/States';
import { Table, Td, Th, THead } from '../../../components/ui/Table';
import { useToast } from '../../../components/ui/Toast';
import { useDebouncedValue } from '../../../lib/useDebouncedValue';
import { getPersonDetail } from '../../people/api/peopleApi';
import { getStudents } from '../../profiles/api/profilesApi';
import {
  cancelPreEnrollment,
  confirmPreEnrollment,
  listEligibilities,
  listPreEnrollments,
  recalculate,
  type PreEnrollment,
} from '../api/promotionApi';

const eligibilityLabel: Record<string, { label: string; tone: Tone }> = {
  habilitado: { label: 'Puede pasar de ciclo', tone: 'success' },
  sin_oferta: { label: 'Sin cursos abiertos', tone: 'warning' },
  requiere_revision: { label: 'Requiere revisión', tone: 'warning' },
  ultimo_ciclo: { label: 'Último ciclo', tone: 'info' },
};

const proposalLabel: Record<string, { label: string; tone: Tone }> = {
  propuesta: { label: 'Por confirmar', tone: 'warning' },
  requiere_revision: { label: 'Requiere revisión', tone: 'warning' },
  confirmada: { label: 'Confirmada', tone: 'success' },
  cancelada: { label: 'Cancelada', tone: 'neutral' },
};

const dateTime = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Las habilitaciones y propuestas solo traen el ID de la persona; el nombre se consulta aparte. */
function StudentName({ personaId }: { personaId: string }) {
  const person = useQuery({ queryKey: ['people', 'detail', personaId], queryFn: () => getPersonDetail(personaId), staleTime: 5 * 60_000 });
  if (person.isPending) return <span className="inline-block h-3.5 w-40 animate-pulse rounded bg-subtle" />;
  if (!person.data) return <span className="text-ink-muted">Alumno no disponible</span>;
  return <span className="font-semibold">{person.data.apellidoPaterno} {person.data.apellidoMaterno ?? ''} {person.data.nombres}</span>;
}

/** Evaluar si un alumno puede pasar al siguiente ciclo, buscándolo por nombre o DNI. */
function EvaluateDialog({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const client = useQueryClient();
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search.trim(), 300);
  const results = useQuery({
    queryKey: ['students', { search: debounced, page: 1, pageSize: 8 }],
    queryFn: () => getStudents({ search: debounced, page: 1, pageSize: 8 }),
    enabled: debounced.length >= 2,
  });
  const evaluate = useMutation({
    mutationFn: (personaId: string) => recalculate(personaId),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['promotion'] });
      notify('Evaluación lista. Revisa la propuesta en la lista.');
      onClose();
    },
  });

  return (
    <Dialog description="Calcula si ya aprobó lo necesario y, si hay cursos abiertos, arma la propuesta para el siguiente ciclo." onClose={onClose} open title="Evaluar promoción de un alumno" busy={evaluate.isPending}>
      <div className="space-y-3">
        <div className="relative">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" />
          <Input aria-label="Buscar alumno" autoFocus className="pl-9" onChange={(event) => setSearch(event.target.value)} placeholder="Nombre, apellido o DNI" value={search} />
        </div>
        {evaluate.isError ? <InlineAlert tone="warning">{getApiErrorMessage(evaluate.error, 'No se pudo evaluar al alumno.')}</InlineAlert> : null}
        {debounced.length < 2 ? (
          <p className="text-[13px] text-ink-muted">Escribe al menos 2 letras o números.</p>
        ) : results.isPending ? (
          <p className="text-[13px] text-ink-muted">Buscando…</p>
        ) : results.data?.data.length ? (
          <ul className="divide-y divide-line rounded-md border border-line">
            {results.data.data.map((student) => (
              <li className="flex items-center justify-between gap-3 px-4 py-2.5" key={student.id}>
                <span>
                  <span className="block text-[14px] font-semibold">{student.apellidos} {student.nombres}</span>
                  <span className="block text-[12px] text-ink-muted">DNI {student.dni} · {student.carrera ?? 'Sin matrícula'}</span>
                </span>
                <Button disabled={evaluate.isPending} onClick={() => evaluate.mutate(student.id)} variant="secondary">Evaluar</Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-ink-muted">No hay alumnos con ese nombre o DNI.</p>
        )}
      </div>
    </Dialog>
  );
}

export function PromotionPage() {
  const client = useQueryClient();
  const notify = useToast();
  const [evaluating, setEvaluating] = useState(false);
  const [pending, setPending] = useState<{ action: 'confirm' | 'cancel'; item: PreEnrollment } | null>(null);
  const eligible = useQuery({ queryKey: ['promotion', 'eligibilities'], queryFn: listEligibilities });
  const proposals = useQuery({ queryKey: ['promotion', 'proposals'], queryFn: listPreEnrollments });
  const refresh = () => client.invalidateQueries({ queryKey: ['promotion'] });
  const confirm = useMutation({ mutationFn: confirmPreEnrollment, onSuccess: async () => { await refresh(); notify('Preinscripción confirmada: el alumno quedó matriculado en el siguiente ciclo.'); } });
  const cancel = useMutation({ mutationFn: cancelPreEnrollment, onSuccess: async () => { await refresh(); notify('Propuesta cancelada.'); } });
  const busy = confirm.isPending || cancel.isPending;
  const personOf = (item: PreEnrollment) => eligible.data?.data.find((e) => e.id === item.habilitacionId)?.personaId;
  const actionError = confirm.error ?? cancel.error;

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-8">
      <PageHeader
        actions={<Button onClick={() => setEvaluating(true)}>Evaluar un alumno</Button>}
        description="Revisa quién puede pasar al siguiente ciclo y confirma su preinscripción. Nada se matricula solo: cada propuesta se confirma aquí."
        title="Promoción de ciclo"
      />

      <div className="space-y-6">
        <Section title="Propuestas de preinscripción">
          {proposals.isPending ? <TableSkeleton columns={4} /> : proposals.isError ? (
            <ErrorState error={proposals.error} onRetry={() => void proposals.refetch()} />
          ) : proposals.data.data.length === 0 ? (
            <EmptyState description="Cuando evalúes a un alumno que puede pasar de ciclo, su propuesta aparecerá aquí para confirmarla." title="No hay propuestas pendientes" />
          ) : (
            <Table>
              <THead>
                <Th>Alumno</Th>
                <Th>Cursos propuestos</Th>
                <Th>Estado</Th>
                <Th><span className="sr-only">Acciones</span></Th>
              </THead>
              <tbody>
                {proposals.data.data.map((item) => {
                  const status = proposalLabel[item.estado] ?? { label: item.estado, tone: 'neutral' as Tone };
                  const open = !['confirmada', 'cancelada'].includes(item.estado);
                  return (
                    <tr className="border-b border-line last:border-b-0" key={item.id}>
                      <Td>{personOf(item) ? <StudentName personaId={personOf(item)!} /> : <span className="text-ink-muted">—</span>}</Td>
                      <Td className="text-ink-secondary">{item.cursos.length} {item.cursos.length === 1 ? 'curso' : 'cursos'}{item.cursos.some((c) => c.estado === 'sin_oferta') ? ' · alguno sin oferta' : ''}</Td>
                      <Td><Badge tone={status.tone}>{status.label}</Badge></Td>
                      <Td align="right">
                        {open ? (
                          <span className="inline-flex gap-2">
                            <Button onClick={() => setPending({ action: 'cancel', item })} variant="ghost">Cancelar</Button>
                            <Button onClick={() => setPending({ action: 'confirm', item })}>Confirmar</Button>
                          </span>
                        ) : null}
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Section>

        <Section title="Alumnos evaluados">
          {eligible.isPending ? <TableSkeleton columns={4} /> : eligible.isError ? (
            <ErrorState error={eligible.error} onRetry={() => void eligible.refetch()} />
          ) : eligible.data.data.length === 0 ? (
            <EmptyState description="Usa «Evaluar un alumno» para calcular si ya puede pasar de ciclo." title="Aún no se evaluó a ningún alumno" />
          ) : (
            <Table>
              <THead>
                <Th>Alumno</Th>
                <Th>Ciclo</Th>
                <Th>Resultado</Th>
                <Th>Evaluado</Th>
              </THead>
              <tbody>
                {eligible.data.data.map((item) => {
                  const status = eligibilityLabel[item.estado] ?? { label: item.estado, tone: 'neutral' as Tone };
                  return (
                    <tr className="border-b border-line last:border-b-0" key={item.id}>
                      <Td><StudentName personaId={item.personaId} /></Td>
                      <Td className="whitespace-nowrap text-ink-secondary">Ciclo {item.cicloOrigen} → {item.cicloDestino ? `ciclo ${item.cicloDestino}` : 'egreso'}</Td>
                      <Td><Badge tone={status.tone}>{status.label}</Badge></Td>
                      <Td className="whitespace-nowrap text-ink-secondary">{dateTime.format(new Date(item.evaluadaAt))}</Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Section>
      </div>

      {evaluating ? <EvaluateDialog onClose={() => setEvaluating(false)} /> : null}
      <ConfirmDialog
        busy={busy}
        confirmLabel={pending?.action === 'confirm' ? 'Confirmar preinscripción' : 'Cancelar propuesta'}
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (!pending) return;
          const mutation = pending.action === 'confirm' ? confirm : cancel;
          mutation.mutate(pending.item.id, { onSuccess: () => setPending(null) });
        }}
        open={!!pending}
        title={pending?.action === 'confirm' ? '¿Confirmar la preinscripción?' : '¿Cancelar esta propuesta?'}
        tone={pending?.action === 'cancel' ? 'danger' : 'primary'}
      >
        {pending?.action === 'confirm'
          ? `Se creará la matrícula del siguiente ciclo y se inscribirá al alumno en ${pending.item.cursos.length} cursos.`
          : 'La propuesta quedará cancelada. Podrás volver a evaluar al alumno.'}
        {actionError ? <div className="mt-3"><InlineAlert>{getApiErrorMessage(actionError, 'No se pudo completar la acción.')}</InlineAlert></div> : null}
      </ConfirmDialog>
    </main>
  );
}
