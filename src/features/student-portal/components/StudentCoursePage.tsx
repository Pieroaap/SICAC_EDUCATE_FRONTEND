import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, CalendarCheck, CalendarClock, Download, FileText, Megaphone, MapPin } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getApiErrorMessage } from '../../../api/client';
import { SupportLink } from '../../../components/SupportLink';
import { downloadDocument } from '../../documents/api/documentsApi';
import { getPortalCourse } from '../api/studentPortalApi';
import { attendanceStatus, scheduleLine } from '../portalFormat';
import { PortalEmptyState, PortalErrorState, PortalLoadingState } from './PortalStates';

const fullDate = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium' });
const attendanceLabel: Record<string, string> = {
  presente: 'Presente', tardanza: 'Tardanza', falta: 'Falta', justificada: 'Justificada',
};

export function StudentCoursePage() {
  const { courseId = '' } = useParams();
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const detail = useQuery({
    queryKey: ['portal', 'course', courseId],
    queryFn: () => getPortalCourse(courseId),
    enabled: Boolean(courseId),
  });

  if (detail.isPending) return <main className="page-shell student-detail-page"><PortalLoadingState rows={4} /></main>;
  if (detail.isError) return <main className="page-shell student-detail-page"><Link className="student-back-link" to="/portal"><ArrowLeft size={18} /> Volver a mi portal</Link><PortalErrorState onRetry={() => void detail.refetch()} /><p className="student-detail-error">{getApiErrorMessage(detail.error, 'No pudimos abrir este curso.')}</p></main>;

  const { course, assessments, partialAverage, attendance, attendanceSummary, documents, finalResult } = detail.data;
  const status = attendanceStatus(course.estado, attendanceSummary);
  const canOpenWall = course.estado === 'activo' || course.estado === 'completado';
  const download = async (id: string) => {
    setDownloadError(null);
    try {
      await downloadDocument(id);
    } catch (error) {
      setDownloadError(getApiErrorMessage(error, 'No pudimos descargar el documento. Inténtalo de nuevo.'));
    }
  };

  return (
    <main className="page-shell student-detail-page">
      <Link className="student-back-link" to="/portal"><ArrowLeft size={18} /> Volver a mi portal</Link>
      <header className="student-course-hero">
        <div><p className="eyebrow">{course.cursoCodigo} · Ciclo {course.ciclo}</p><h1>{course.cursoNombre}</h1><p>{course.periodoNombre}</p></div>
        {canOpenWall ? <Link className="student-wall-action" to={`/muro/${course.cursoProgramadoId}`}><Megaphone size={18} /> Abrir muro</Link> : null}
      </header>

      {status ? (
        <div className={`student-alert is-${status.tone}`} role={status.tone === 'danger' ? 'alert' : 'status'}>
          <AlertTriangle aria-hidden size={20} />
          <div>
            <strong>{status.label}</strong>
            <p>{status.detail}</p>
            {status.tone === 'danger' ? <SupportLink message={`Hola, tengo una consulta sobre mi asistencia en ${course.cursoNombre}.`}>Consultar a secretaría</SupportLink> : null}
          </div>
        </div>
      ) : null}

      <section className="student-course-overview" aria-label="Resumen del curso">
        <div><CalendarClock size={18} /><span>Horario</span><strong>{course.horarios.length ? course.horarios.map((item) => <span className="student-schedule-line" key={`${item.dia}-${item.horaInicio}`}>{scheduleLine(item)}</span>) : 'Por confirmar'}</strong></div>
        <div><MapPin size={18} /><span>Modalidad y lugar</span><strong>{course.horarios[0] ? `${course.horarios[0].modalidad} · ${course.horarios[0].ubicacion || 'Por confirmar'}` : 'Por confirmar'}</strong></div>
        <div><CalendarCheck size={18} /><span>Asistencia</span><strong>{attendanceSummary.porcentaje === null ? 'Sin registros' : `${attendanceSummary.porcentaje}%`}</strong></div>
      </section>

      <div className="student-course-columns">
        <section className="student-course-panel" aria-labelledby="assessment-title">
          <header>
            <div><p className="eyebrow">Evaluación</p><h2 id="assessment-title">Notas y actividades</h2></div>
            {finalResult
              ? <strong className={`grade-letter is-${finalResult.letra}`}>{finalResult.notaFinal} · {finalResult.letra}</strong>
              : partialAverage ? <strong className={`grade-letter is-${partialAverage.letra}`}>{partialAverage.nota.toFixed(2)} · {partialAverage.letra}</strong> : null}
          </header>
          {finalResult
            ? <p className="student-final-result">Nota final publicada: <strong>{finalResult.resultado}</strong></p>
            : partialAverage
              ? <p className="student-grade-note">Promedio parcial sobre el {partialAverage.pesoEvaluado}% evaluado hasta ahora. No es la nota final: esa se publica al cierre del curso.</p>
              : null}
          {assessments.length ? (
            <div className="student-assessment-list">
              {assessments.map((item) => (
                <article key={item.id}>
                  <div><small>{item.tipo ?? 'Actividad'} · {Number(item.porcentaje)}%</small><strong>{item.nombre}</strong></div>
                  {item.nota !== null && item.nota !== undefined
                    ? <span className={`student-grade is-${item.letra}`}><b>{item.nota.toFixed(2)}</b> {item.letra}</span>
                    : <span>{item.fechaProgramada ? fullDate.format(new Date(item.fechaProgramada)) : 'Sin nota aún'}</span>}
                </article>
              ))}
            </div>
          ) : <PortalEmptyState icon={CalendarClock} title="Sin evaluaciones programadas" message="Tu profesor todavía no ha registrado las evaluaciones de este curso." />}
        </section>

        <section className="student-course-panel" aria-labelledby="attendance-title">
          <header><div><p className="eyebrow">Seguimiento</p><h2 id="attendance-title">Mi asistencia</h2></div>{attendanceSummary.porcentaje !== null ? <strong>{attendanceSummary.porcentaje}%</strong> : null}</header>
          {attendanceSummary.registradas ? (
            <dl className="student-attendance-counts">
              <div><dt>Faltas</dt><dd>{attendanceSummary.faltas}</dd></div>
              <div><dt>Tardanzas</dt><dd>{attendanceSummary.tardanzas}</dd></div>
              <div><dt>Justificadas</dt><dd>{attendanceSummary.justificadas}</dd></div>
            </dl>
          ) : null}
          <p className="student-grade-note">3 tardanzas cuentan como 1 falta. Con 3 faltas el sistema te retira del curso.</p>
          {attendance.length ? <div className="student-attendance-list">{attendance.map((item) => <article key={item.id}><time dateTime={item.fecha}>{fullDate.format(new Date(`${item.fecha}T12:00:00`))}</time><span className={`is-${item.estado}`}>{attendanceLabel[item.estado] ?? item.estado}</span></article>)}</div> : <PortalEmptyState icon={CalendarCheck} title="Sin asistencia registrada" message="Los registros de este curso aparecerán aquí." />}
        </section>
      </div>

      <section className="student-course-panel" aria-labelledby="documents-title">
        <header><div><p className="eyebrow">Materiales</p><h2 id="documents-title">Documentos del curso</h2></div></header>
        {downloadError ? <p className="student-download-error" role="alert">{downloadError}</p> : null}
        {documents.length ? <div className="student-document-list">{documents.map((document) => <article key={document.id}><span aria-hidden="true"><FileText size={20} /></span><div><small>{document.tipo.replaceAll('_', ' ')}</small><strong>{document.nombreOriginal}</strong></div><button aria-label={`Descargar ${document.nombreOriginal}`} onClick={() => void download(document.id)} type="button"><Download size={18} /> Descargar</button></article>)}</div> : <PortalEmptyState icon={FileText} title="No hay documentos del curso" message="Los materiales que comparta tu profesor aparecerán aquí y en el muro. Los reglamentos están en Documentos del club." />}
      </section>
    </main>
  );
}
