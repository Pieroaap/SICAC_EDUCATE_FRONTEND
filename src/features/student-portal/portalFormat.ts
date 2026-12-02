import { weekdayLabel } from '../../lib/labels';
import type { PortalAttendanceSummary, PortalSchedule } from './api/studentPortalApi';

export const ATTENDANCE_WITHDRAWAL_LIMIT = 3;

export function scheduleLine(schedule: PortalSchedule) {
  return `${weekdayLabel[schedule.dia] ?? schedule.dia} ${schedule.horaInicio.slice(0, 5)}–${schedule.horaFin.slice(0, 5)}`;
}

/** Todos los bloques del curso, por ejemplo «Lunes 18:00–20:00 · Jueves 18:00–20:00». */
export function scheduleSummary(horarios: PortalSchedule[]) {
  return horarios.length ? horarios.map(scheduleLine).join(' · ') : 'Horario por confirmar';
}

export type AttendanceStatus = { tone: 'danger' | 'warning'; label: string; detail: string } | null;

/** Lo que el alumno debe saber de su asistencia en un curso, con los mismos umbrales que usa el docente. */
export function attendanceStatus(courseState: string, summary: PortalAttendanceSummary | undefined): AttendanceStatus {
  if (courseState === 'retirado') {
    return {
      tone: 'danger',
      label: 'Retirado del curso',
      detail: 'Fuiste retirado de este curso por asistencia. Si hubo un error en el registro, habla con tu profesor: él puede solicitar tu reactivación.',
    };
  }
  if (!summary) return null;
  if (summary.alcanzaRetiro) {
    return {
      tone: 'danger',
      label: 'Límite de faltas alcanzado',
      detail: 'Alcanzaste el límite de faltas del curso. Habla con tu profesor lo antes posible.',
    };
  }
  if (summary.enRiesgo) {
    const restantes = ATTENDANCE_WITHDRAWAL_LIMIT - summary.faltasEquivalentes;
    return {
      tone: 'warning',
      label: 'En riesgo por asistencia',
      detail: restantes > 0
        ? `Llevas ${summary.faltasEquivalentes} ${summary.faltasEquivalentes === 1 ? 'falta' : 'faltas'} (contando tardanzas). Con ${restantes} ${restantes === 1 ? 'falta más' : 'faltas más'} el sistema te retira del curso.`
        : 'Estás cerca del límite de faltas del curso. Cuida tu asistencia.',
    };
  }
  return null;
}
