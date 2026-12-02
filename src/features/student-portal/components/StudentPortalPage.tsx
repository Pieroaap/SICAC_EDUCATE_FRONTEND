import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowRight, BookOpen, CalendarClock, MapPin, NotebookTabs, Presentation } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthProvider';
import { SupportLink } from '../../../components/SupportLink';
import { getPortalCourses, getPortalStart, getPortalWorkshops, type PortalAssessment, type PortalCourse } from '../api/studentPortalApi';
import { attendanceStatus, scheduleSummary } from '../portalFormat';
import { PortalEmptyState, PortalErrorState, PortalLoadingState } from './PortalStates';

const dateTime = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeStyle: 'short' });

function nextAssessment(items: PortalAssessment[] | undefined) {
  const now = Date.now();
  return [...(items ?? [])]
    .filter((item) => item.fechaProgramada && new Date(item.fechaProgramada).getTime() >= now)
    .sort((a, b) => new Date(a.fechaProgramada!).getTime() - new Date(b.fechaProgramada!).getTime())[0];
}

const courseStateLabel: Record<string, string> = { completado: 'Completado', retirado: 'Retirado', anulado: 'Anulado' };
const workshopStateLabel: Record<string, string> = { activa: 'Inscrito', completada: 'Completado', retirada: 'Retirado', anulada: 'Anulado' };

function CourseLink({ course }: { course: PortalCourse }) {
  const status = course.periodoEstado === 'activo' ? attendanceStatus(course.estado, course.asistencia) : null;
  return (
    <Link to={`/portal/cursos/${course.cursoProgramadoId}`}>
      <span className="student-course-list__mark" aria-hidden="true"><BookOpen size={20} /></span>
      <div>
        <small>{course.cursoCodigo} · Ciclo {course.ciclo}</small>
        <strong>{course.cursoNombre}</strong>
        <span>{course.periodoNombre}</span>
        {status ? <em className={`student-course-flag is-${status.tone}`}><AlertTriangle aria-hidden size={13} /> {status.label}</em>
          : course.estado !== 'activo' && courseStateLabel[course.estado] ? <em className="student-course-flag">{courseStateLabel[course.estado]}</em> : null}
      </div>
      <div className="student-course-list__schedule"><CalendarClock size={16} /><span>{scheduleSummary(course.horarios)}</span></div>
      <ArrowRight aria-hidden="true" size={20} />
    </Link>
  );
}

export function StudentPortalPage() {
  const { profile } = useAuth();
  const start = useQuery({ queryKey: ['portal', 'start'], queryFn: getPortalStart });
  const courses = useQuery({ queryKey: ['portal', 'courses'], queryFn: getPortalCourses });
  const workshops = useQuery({ queryKey: ['portal', 'workshops'], queryFn: getPortalWorkshops });
  const upcoming = nextAssessment(start.data?.proximasEvaluaciones);
  const currentCourses = courses.data?.filter((course) => course.periodoEstado === 'activo') ?? [];
  const previousCourses = courses.data?.filter((course) => course.periodoEstado !== 'activo') ?? [];

  return (
    <main className="page-shell student-home">
      <header className="student-home__heading">
        <div><p className="eyebrow">Mi espacio académico</p><h1>Hola, {profile?.nombres.split(' ')[0] ?? 'alumno'}</h1><p>Revisa lo próximo y entra directamente al curso que necesitas.</p></div>
        <div className="student-home__actions">
          <Link className="student-history-link" to="/portal/historial"><NotebookTabs size={18} /> Mi historial</Link>
          <SupportLink className="student-history-link" message="Hola, tengo una consulta sobre SICAC.">Ayuda por WhatsApp</SupportLink>
        </div>
      </header>

      <section aria-labelledby="next-title" className="student-call-sheet">
        <div className="student-call-sheet__label"><CalendarClock size={18} /><span>Próximo en tu agenda</span></div>
        {start.isPending ? <PortalLoadingState rows={1} /> : start.isError ? <PortalErrorState onRetry={() => void start.refetch()} /> : upcoming ? (
          <div className="student-call-sheet__content">
            <div><p>{upcoming.tipo ?? 'Evaluación'}{upcoming.cursoNombre ? ` · ${upcoming.cursoNombre}` : ''}</p><h2 id="next-title">{upcoming.nombre}</h2><strong>{dateTime.format(new Date(upcoming.fechaProgramada!))}</strong></div>
            <span>{Number(upcoming.porcentaje)}% de la evaluación</span>
          </div>
        ) : <PortalEmptyState icon={CalendarClock} title="Tu agenda está despejada" message="Aún no tienes evaluaciones programadas." />}
      </section>

      <section aria-labelledby="courses-title" className="student-section">
        <header><div><p className="eyebrow">Periodo activo</p><h2 id="courses-title">Mis cursos</h2></div><span>{currentCourses.filter((course) => course.estado === 'activo').length} activos</span></header>
        {courses.isPending ? <PortalLoadingState rows={2} /> : courses.isError ? <PortalErrorState onRetry={() => void courses.refetch()} /> : currentCourses.length ? (
          <div className="student-course-list">
            {currentCourses.map((course) => <CourseLink course={course} key={course.cursoProgramadoId} />)}
          </div>
        ) : <PortalEmptyState icon={BookOpen} title="No tienes cursos en este periodo" message="Cuando se confirme tu matrícula, tus cursos aparecerán aquí." />}
        {previousCourses.length ? (
          <details className="student-previous-courses">
            <summary>Periodos anteriores ({previousCourses.length})</summary>
            <div className="student-course-list">
              {previousCourses.map((course) => <CourseLink course={course} key={course.cursoProgramadoId} />)}
            </div>
          </details>
        ) : null}
      </section>

      <section aria-labelledby="workshops-title" className="student-section">
        <header><div><p className="eyebrow">Formación complementaria</p><h2 id="workshops-title">Mis talleres</h2></div></header>
        {workshops.isPending ? <PortalLoadingState rows={1} /> : workshops.isError ? <PortalErrorState onRetry={() => void workshops.refetch()} /> : workshops.data?.length ? (
          <div className="student-workshop-list">
            {workshops.data.map((workshop) => (
              <article key={workshop.id}>
                <span aria-hidden="true"><Presentation size={20} /></span>
                <div><small>{workshopStateLabel[workshop.estado] ?? workshop.estado}</small><h3>{workshop.nombre}</h3><p><MapPin size={15} /> {workshop.modalidad} · {workshop.ubicacion || 'Ubicación por confirmar'}</p></div>
                <time dateTime={workshop.fechaInicio}>{new Date(`${workshop.fechaInicio}T12:00:00`).toLocaleDateString('es-PE', { day: '2-digit', month: 'short' })}</time>
              </article>
            ))}
          </div>
        ) : <PortalEmptyState icon={Presentation} title="Aún no estás inscrito en talleres" message="Tus talleres confirmados aparecerán en esta sección." />}
      </section>
    </main>
  );
}
