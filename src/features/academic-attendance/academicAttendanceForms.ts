import { z } from 'zod';
import type { AttendanceState } from '../../api/types';

export const attendanceStateSchema = z.enum(['presente', 'tardanza', 'falta', 'justificada']);
export const attendanceBatchSchema = z.object({
  fecha: z.string().date(),
  entries: z.array(z.object({
    enrollmentId: z.string().uuid(),
    state: attendanceStateSchema,
  })).min(1),
});
export const reactivationReasonSchema = z.string().trim().min(10).max(1000);

export function todayIso() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const attendanceStateLabels: Record<AttendanceState, { short: string; label: string }> = {
  presente: { short: 'P', label: 'Presente' },
  tardanza: { short: 'T', label: 'Tardanza' },
  falta: { short: 'F', label: 'Falta' },
  justificada: { short: 'J', label: 'Justificada' },
};

/** Fechas de clase hasta hoy; si el curso no tiene horario, solo las que ya tienen registros. */
export function pastClassDates(dates: Array<{ fecha: string }>, today = todayIso()) {
  return dates.map((item) => item.fecha).filter((fecha) => fecha <= today);
}

/** Abre en la clase de hoy o, si hoy no hay clase, en la última dictada. */
export function pickDefaultClassDate(dates: Array<{ fecha: string }>, today = todayIso()) {
  return pastClassDates(dates, today).at(-1) ?? today;
}

export function adjacentClassDate(dates: string[], current: string, direction: -1 | 1) {
  if (direction < 0) return dates.filter((fecha) => fecha < current).at(-1) ?? null;
  return dates.find((fecha) => fecha > current) ?? null;
}

export function classDayStatus(registros: number, students: number): 'completa' | 'parcial' | 'pendiente' {
  if (registros === 0) return 'pendiente';
  return registros >= students ? 'completa' : 'parcial';
}

export function formatClassDate(fecha: string, options: Intl.DateTimeFormatOptions = { weekday: 'short', day: '2-digit', month: 'short' }) {
  return new Intl.DateTimeFormat('es-PE', options).format(new Date(`${fecha}T12:00:00`)).replace(/\./g, '');
}

export function countMarks(states: Array<AttendanceState | ''>) {
  const counts = { presente: 0, tardanza: 0, falta: 0, justificada: 0, pendiente: 0 };
  for (const state of states) counts[state || 'pendiente'] += 1;
  return counts;
}

export function clampAttendanceDate(date: string, start: string, end: string) {
  const maximum = end < todayIso() ? end : todayIso();
  if (date < start) return start;
  if (date > maximum) return maximum;
  return date;
}
