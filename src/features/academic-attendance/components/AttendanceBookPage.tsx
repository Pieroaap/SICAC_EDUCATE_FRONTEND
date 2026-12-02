import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useRef } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { cn } from '../../../lib/cn';
import { getAttendanceSummary } from '../api/academicAttendanceApi';
import { pickDefaultClassDate, todayIso } from '../academicAttendanceForms';
import { AttendanceDayView } from './AttendanceDayView';
import { AttendancePeriodTable } from './AttendancePeriodTable';

type View = 'dia' | 'resumen';
const views: Array<{ key: View; label: string }> = [
  { key: 'dia', label: 'Tomar asistencia' },
  { key: 'resumen', label: 'Resumen del periodo' },
];
const UNSAVED_MESSAGE = 'Tienes cambios de asistencia sin guardar. ¿Quieres descartarlos?';

export function AttendanceBookPage() {
  const { courseId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const dirty = useRef(false);
  const summary = useQuery({
    queryKey: ['attendance', 'summary', courseId],
    queryFn: () => getAttendanceSummary(courseId),
    enabled: Boolean(courseId),
  });
  const view: View = searchParams.get('vista') === 'resumen' ? 'resumen' : 'dia';
  const date = searchParams.get('fecha')
    ?? (summary.data ? pickDefaultClassDate(summary.data.dates) : summary.isError ? todayIso() : null);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  const navigate = useCallback((changes: { fecha?: string; vista?: View }) => {
    if (dirty.current && !window.confirm(UNSAVED_MESSAGE)) return;
    dirty.current = false;
    setSearchParams((params) => {
      if (changes.fecha) params.set('fecha', changes.fecha);
      if (changes.vista) params.set('vista', changes.vista);
      return params;
    }, { replace: true });
  }, [setSearchParams]);
  const handleDirtyChange = useCallback((value: boolean) => { dirty.current = value; }, []);

  const course = summary.data?.course;
  return (
    <main className="page-shell attendance-page">
      <Link className="back-link" to="/asistencia"><ArrowLeft size={17} /> Volver a Asistencia</Link>
      <header className="page-heading">
        <div>
          <p className="eyebrow">{course?.periodName ?? 'Asistencia'}</p>
          <h1>{course ? `${course.courseCode} · ${course.courseName}` : 'Cargando curso…'}</h1>
          <p>Marca la asistencia de cada clase y revisa el acumulado del periodo.</p>
        </div>
      </header>
      <nav aria-label="Vistas de asistencia" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line" role="tablist">
        {views.map((item) => (
          <button
            aria-selected={view === item.key}
            className={cn(
              '-mb-px shrink-0 border-b-2 px-3.5 py-2.5 text-[14px] font-semibold whitespace-nowrap transition-colors',
              view === item.key ? 'border-brand text-brand' : 'border-transparent text-ink-secondary hover:border-brand/40 hover:text-brand',
            )}
            key={item.key}
            onClick={() => navigate({ vista: item.key })}
            role="tab"
            type="button"
          >
            {item.label}
          </button>
        ))}
      </nav>
      {view === 'dia' ? (
        date ? (
          <AttendanceDayView
            courseId={courseId}
            date={date}
            onDateChange={(fecha) => navigate({ fecha })}
            onDirtyChange={handleDirtyChange}
            summary={summary.data}
          />
        ) : <div className="table-state">Cargando clases…</div>
      ) : (
        <AttendancePeriodTable
          error={summary.error}
          isPending={summary.isPending}
          onOpenDate={(fecha) => navigate({ fecha, vista: 'dia' })}
          onRetry={() => void summary.refetch()}
          summary={summary.data}
        />
      )}
    </main>
  );
}
