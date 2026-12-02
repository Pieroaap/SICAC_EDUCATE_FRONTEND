import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { getApiErrorMessage } from '../../../api/client';
import type { AttendancePeriodSummary, AttendanceState } from '../../../api/types';
import { Button } from '../../../components/ui/Button';
import { useToast } from '../../../components/ui/Toast';
import { cn } from '../../../lib/cn';
import { useAuth } from '../../auth/AuthProvider';
import {
  createReactivationRequest,
  getAttendanceBook,
  saveAttendance,
} from '../api/academicAttendanceApi';
import {
  adjacentClassDate,
  attendanceStateLabels,
  classDayStatus,
  countMarks,
  formatClassDate,
  pastClassDates,
  reactivationReasonSchema,
  todayIso,
} from '../academicAttendanceForms';

type Mark = AttendanceState | '';
type FormValues = { states: Record<string, Mark> };
const states = Object.keys(attendanceStateLabels) as AttendanceState[];
const plural = (count: number, singular: string, pluralForm: string) => `${count} ${count === 1 ? singular : pluralForm}`;

type Props = {
  courseId: string;
  date: string;
  summary: AttendancePeriodSummary | undefined;
  onDateChange: (date: string) => void;
  onDirtyChange: (dirty: boolean) => void;
};

export function AttendanceDayView({ courseId, date, summary, onDateChange, onDirtyChange }: Props) {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const notify = useToast();
  const [requestTarget, setRequestTarget] = useState<{ id: string; name: string } | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const selectedChip = useRef<HTMLButtonElement>(null);
  const form = useForm<FormValues>({ defaultValues: { states: {} } });
  const marks = useWatch({ control: form.control, name: 'states' }) ?? {};
  const { isDirty } = form.formState;
  const book = useQuery({
    queryKey: ['attendance', 'book', courseId, date],
    queryFn: () => getAttendanceBook(courseId, date),
  });

  useEffect(() => {
    if (!book.data) return;
    form.reset({
      states: Object.fromEntries(book.data.students.map((student) => [
        student.enrollmentId,
        student.attendance?.estadoAsistencia ?? '',
      ])),
    });
  }, [book.data, form]);
  useEffect(() => { onDirtyChange(isDirty); }, [isDirty, onDirtyChange]);
  useEffect(() => { selectedChip.current?.scrollIntoView?.({ block: 'nearest', inline: 'center' }); }, [date, summary]);

  const save = useMutation({
    mutationFn: (values: FormValues) => saveAttendance(
      courseId,
      date,
      Object.entries(values.states)
        .filter((entry): entry is [string, AttendanceState] => Boolean(entry[1]))
        .map(([enrollmentId, state]) => ({ enrollmentId, state })),
    ),
    onSuccess: async () => {
      notify(`Asistencia del ${formatClassDate(date)} guardada`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['attendance', 'book', courseId] }),
        queryClient.invalidateQueries({ queryKey: ['attendance', 'summary', courseId] }),
      ]);
    },
  });
  const request = useMutation({
    mutationFn: ({ id, motivo }: { id: string; motivo: string }) => createReactivationRequest(id, motivo),
    onSuccess: async () => {
      dialogRef.current?.close();
      setRequestTarget(null);
      setReason('');
      await queryClient.invalidateQueries({ queryKey: ['attendance', 'book', courseId] });
    },
  });

  const today = todayIso();
  const classDates = summary ? pastClassDates(summary.dates, today) : [];
  const stripDates = classDates.includes(date) ? classDates : [...classDates, date].sort();
  const registrosByDate = new Map(summary?.dates.map((item) => [item.fecha, item.registros]));
  const nextClass = summary?.dates.find((item) => item.programada && item.fecha > today)?.fecha;
  const previous = adjacentClassDate(classDates, date, -1);
  const next = adjacentClassDate(classDates, date, 1);
  const isProfessor = profile?.roles.some((role) => role.codigo === 'PROFESOR') ?? false;

  const setMark = (enrollmentId: string, state: AttendanceState) => {
    form.setValue(`states.${enrollmentId}`, state, { shouldDirty: true });
  };
  const fillPending = () => {
    for (const student of book.data?.students ?? []) {
      if (!marks[student.enrollmentId]) setMark(student.enrollmentId, 'presente');
    }
  };

  const students = book.data?.students ?? [];
  const counts = countMarks(students.map((student) => marks[student.enrollmentId] ?? ''));
  const recorded = students.filter((student) => student.attendance).length;
  const dayStatus = classDayStatus(recorded, students.length);
  const readOnly = book.data?.course.periodState === 'culminado' || date > today;

  return (
    <div className="grid gap-4">
      <section aria-label="Clases del periodo" className="attendance-days">
        <Button
          aria-label="Clase anterior"
          disabled={!previous}
          onClick={() => previous && onDateChange(previous)}
          size="sm"
          variant="secondary"
        >
          <ChevronLeft />
        </Button>
        <div className="attendance-days__strip">
          {stripDates.length === 0 ? (
            <p className="attendance-days__empty">Este curso no tiene horario registrado; elige la fecha manualmente.</p>
          ) : stripDates.map((fecha) => {
            const status = fecha === date && book.data
              ? dayStatus
              : classDayStatus(registrosByDate.get(fecha) ?? 0, summary?.students.length ?? 0);
            return (
              <button
                aria-current={fecha === date ? 'date' : undefined}
                aria-label={`${formatClassDate(fecha, { weekday: 'long', day: 'numeric', month: 'long' })}: ${status === 'completa' ? 'registrada' : status === 'parcial' ? 'registro incompleto' : 'sin registrar'}`}
                className={cn('attendance-day', `is-${status}`, fecha === date && 'is-selected')}
                key={fecha}
                onClick={() => onDateChange(fecha)}
                ref={fecha === date ? selectedChip : undefined}
                type="button"
              >
                <span className="attendance-day__top">
                  <span>{formatClassDate(fecha, { weekday: 'short' })}</span>
                  <i aria-hidden>{status === 'completa' ? <Check size={10} strokeWidth={3} /> : null}</i>
                </span>
                <strong>{formatClassDate(fecha, { day: '2-digit', month: 'short' })}</strong>
              </button>
            );
          })}
        </div>
        <Button
          aria-label="Clase siguiente"
          disabled={!next}
          onClick={() => next && onDateChange(next)}
          size="sm"
          variant="secondary"
        >
          <ChevronRight />
        </Button>
        <label className="attendance-days__other">
          Otra fecha
          <input
            max={summary && summary.course.endDate < today ? summary.course.endDate : today}
            min={summary?.course.startDate}
            onChange={(event) => event.target.value && onDateChange(event.target.value)}
            type="date"
            value={date}
          />
        </label>
      </section>
      {nextClass ? <p className="attendance-days__next">Próxima clase: {formatClassDate(nextClass, { weekday: 'long', day: 'numeric', month: 'long' })}</p> : null}

      {book.isPending ? <div className="table-state">Cargando asistencia…</div> : null}
      {book.isError ? <div className="table-state is-error">{getApiErrorMessage(book.error, 'No pudimos cargar la asistencia.')}</div> : null}
      {save.error ? <div className="error-banner">{getApiErrorMessage(save.error, 'No pudimos guardar la asistencia.')}</div> : null}

      {book.data ? (
        <form className="attendance-book" onSubmit={form.handleSubmit((values) => save.mutate(values))}>
          <header>
            <div>
              <h2 className="first-letter:uppercase">{formatClassDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
              <p>
                <span className={cn('attendance-status', `is-${dayStatus}`)}>
                  {dayStatus === 'completa' ? 'Registrada' : dayStatus === 'parcial' ? 'Registro incompleto' : 'Sin registrar'}
                </span>
                {' '}
                {[
                  counts.presente ? plural(counts.presente, 'presente', 'presentes') : null,
                  counts.tardanza ? plural(counts.tardanza, 'tardanza', 'tardanzas') : null,
                  counts.falta ? plural(counts.falta, 'falta', 'faltas') : null,
                  counts.justificada ? plural(counts.justificada, 'justificada', 'justificadas') : null,
                  counts.pendiente ? plural(counts.pendiente, 'sin marcar', 'sin marcar') : null,
                ].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="attendance-book__actions">
              {counts.pendiente > 0 && !readOnly ? (
                <Button onClick={fillPending} variant="secondary">
                  {counts.pendiente === students.length ? 'Todos presentes' : 'Resto presentes'}
                </Button>
              ) : null}
              <Button disabled={readOnly || save.isPending || !isDirty || counts.pendiente === students.length} type="submit">
                {save.isPending ? 'Guardando…' : isDirty ? 'Guardar asistencia' : 'Sin cambios'}
              </Button>
            </div>
          </header>
          {counts.pendiente > 0 && counts.pendiente < students.length && isDirty ? (
            <p className="attendance-book__hint">Quedan {plural(counts.pendiente, 'alumno', 'alumnos')} sin marcar; solo se guardarán los marcados.</p>
          ) : null}
          {students.length === 0 ? <div className="table-state">No hay alumnos inscritos en este curso.</div> : null}
          <div className="attendance-roster">
            {students.map((student) => {
              const summaryRow = student.summary;
              const status = student.withdrawalId ? 'retirado' : summaryRow.alert ? 'riesgo' : 'regular';
              const name = `${student.apellidoPaterno} ${student.apellidoMaterno ?? ''} ${student.nombres}`.replace(/\s+/g, ' ');
              const current = marks[student.enrollmentId] ?? '';
              return (
                <article className={`attendance-student is-${status}`} key={student.enrollmentId}>
                  <div className="attendance-student__identity">
                    <strong>{name}</strong>
                    <span>{student.dni}</span>
                  </div>
                  <div aria-label={`Asistencia de ${student.nombres} ${student.apellidoPaterno}`} className="attendance-marks" role="radiogroup">
                    {states.map((state) => (
                      <button
                        aria-checked={current === state}
                        className={cn('attendance-mark', `is-${state}`)}
                        disabled={readOnly}
                        key={state}
                        onClick={() => setMark(student.enrollmentId, state)}
                        role="radio"
                        title={attendanceStateLabels[state].label}
                        type="button"
                      >
                        <span aria-hidden>{attendanceStateLabels[state].short}</span>
                        <span className="sr-only">{attendanceStateLabels[state].label}</span>
                      </button>
                    ))}
                  </div>
                  <dl className="attendance-summary" aria-label="Acumulado del periodo">
                    <div><dt>Faltas</dt><dd>{summaryRow.absences}</dd></div>
                    <div><dt>Tardanzas</dt><dd>{summaryRow.lateArrivals}</dd></div>
                    <div><dt title="Faltas más tardanzas convertidas a faltas (3 tardanzas = 1 falta)">Faltas equiv.</dt><dd>{summaryRow.equivalentAbsences}</dd></div>
                  </dl>
                  <span className={`attendance-risk is-${status}`}>
                    {status === 'retirado' ? 'Retirado' : status === 'riesgo' ? 'En riesgo' : 'Regular'}
                  </span>
                  {isProfessor && student.eligibleForReactivation && !student.pendingRequestId && student.withdrawalId ? (
                    <Button
                      onClick={() => {
                        setRequestTarget({ id: student.withdrawalId!, name: `${student.nombres} ${student.apellidoPaterno}` });
                        dialogRef.current?.showModal();
                      }}
                      size="sm"
                      variant="secondary"
                    >
                      <RotateCcw /> Solicitar reactivación
                    </Button>
                  ) : null}
                  {student.pendingRequestId ? <small>Reactivación pendiente de aprobación</small> : null}
                </article>
              );
            })}
          </div>
          <p className="attendance-book__hint">Corregir una asistencia recalcula el riesgo, pero no reactiva retiros. 3 tardanzas equivalen a 1 falta.</p>
        </form>
      ) : null}

      <dialog className="attendance-dialog" ref={dialogRef}>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const parsed = reactivationReasonSchema.safeParse(reason);
            if (!parsed.success) {
              setReasonError('Explica el motivo con al menos 10 caracteres.');
              return;
            }
            if (requestTarget) request.mutate({ id: requestTarget.id, motivo: parsed.data });
          }}
        >
          <header><p className="eyebrow">Reactivación</p><h2>Solicitar revisión</h2><p>{requestTarget?.name}</p></header>
          <label>Motivo<textarea onChange={(event) => { setReason(event.target.value); setReasonError(null); }} value={reason} /></label>
          {reasonError ? <p className="field-error">{reasonError}</p> : null}
          {request.error ? <div className="error-banner">{getApiErrorMessage(request.error, 'No pudimos crear la solicitud.')}</div> : null}
          <footer>
            <Button onClick={() => dialogRef.current?.close()} variant="secondary">Cancelar</Button>
            <Button disabled={request.isPending} type="submit">{request.isPending ? 'Enviando…' : 'Enviar solicitud'}</Button>
          </footer>
        </form>
      </dialog>
    </div>
  );
}
