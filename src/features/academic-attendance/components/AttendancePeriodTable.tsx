import type { AttendancePeriodSummary } from '../../../api/types';
import { EmptyState, ErrorState } from '../../../components/ui/States';
import { cn } from '../../../lib/cn';
import { attendanceStateLabels, formatClassDate, pastClassDates } from '../academicAttendanceForms';

type Props = {
  summary: AttendancePeriodSummary | undefined;
  isPending: boolean;
  error: unknown;
  onRetry: () => void;
  onOpenDate: (fecha: string) => void;
};

export function AttendancePeriodTable({ summary, isPending, error, onRetry, onOpenDate }: Props) {
  if (isPending) return <div className="table-state">Cargando resumen…</div>;
  if (error || !summary) return <ErrorState error={error} onRetry={onRetry} />;
  const dates = pastClassDates(summary.dates);
  if (summary.students.length === 0) {
    return <EmptyState title="No hay alumnos inscritos" description="Cuando haya alumnos en el curso verás aquí su asistencia por clase." />;
  }
  if (dates.length === 0) {
    return <EmptyState title="Aún no hay clases dictadas" description="El resumen se llena a medida que se registra la asistencia de cada clase." />;
  }
  return (
    <section aria-label="Resumen de asistencia del periodo" className="grid gap-3">
      <ul aria-label="Leyenda" className="attendance-legend">
        {Object.entries(attendanceStateLabels).map(([state, item]) => (
          <li key={state}><span className={cn('attendance-cell', `is-${state}`)}>{item.short}</span>{item.label}</li>
        ))}
        <li><span className="attendance-cell">–</span>Sin registro</li>
        <li className="text-muted">Haz clic en una fecha para corregir esa clase.</li>
      </ul>
      <div className="attendance-matrix">
        <table>
          <thead>
            <tr>
              <th scope="col">Alumno</th>
              {dates.map((fecha) => (
                <th key={fecha} scope="col">
                  <button
                    aria-label={`Abrir la clase del ${formatClassDate(fecha, { weekday: 'long', day: 'numeric', month: 'long' })}`}
                    onClick={() => onOpenDate(fecha)}
                    type="button"
                  >
                    <span>{formatClassDate(fecha, { weekday: 'short' })}</span>
                    {formatClassDate(fecha, { day: '2-digit', month: 'short' })}
                  </button>
                </th>
              ))}
              <th scope="col" title="Faltas">F</th>
              <th scope="col" title="Tardanzas">T</th>
              <th scope="col" title="Faltas equivalentes: 3 tardanzas = 1 falta">F. eq.</th>
              <th scope="col">Estado</th>
            </tr>
          </thead>
          <tbody>
            {summary.students.map((student) => {
              const status = student.withdrawalId ? 'retirado' : student.summary.alert ? 'riesgo' : 'regular';
              return (
                <tr key={student.enrollmentId}>
                  <th scope="row">
                    {student.apellidoPaterno} {student.apellidoMaterno ?? ''} {student.nombres}
                    <span>{student.dni}</span>
                  </th>
                  {dates.map((fecha) => {
                    const mark = student.marks[fecha];
                    return (
                      <td key={fecha}>
                        <span
                          className={cn('attendance-cell', mark && `is-${mark}`)}
                          title={mark ? attendanceStateLabels[mark].label : 'Sin registro'}
                        >
                          {mark ? attendanceStateLabels[mark].short : '–'}
                        </span>
                      </td>
                    );
                  })}
                  <td className="is-total">{student.summary.absences}</td>
                  <td className="is-total">{student.summary.lateArrivals}</td>
                  <td className="is-total">{student.summary.equivalentAbsences}</td>
                  <td><span className={`attendance-risk is-${status}`}>{status === 'retirado' ? 'Retirado' : status === 'riesgo' ? 'En riesgo' : 'Regular'}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
