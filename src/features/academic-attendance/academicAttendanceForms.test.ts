import { describe, expect, it } from 'vitest';
import {
  adjacentClassDate, attendanceBatchSchema, clampAttendanceDate, classDayStatus, countMarks,
  pastClassDates, pickDefaultClassDate, reactivationReasonSchema, todayIso,
} from './academicAttendanceForms';

describe('navegación entre clases', () => {
  const dates = [{ fecha: '2026-03-02' }, { fecha: '2026-03-05' }, { fecha: '2026-03-09' }];

  it('abre la clase de hoy o la última dictada, nunca una futura', () => {
    expect(pickDefaultClassDate(dates, '2026-03-05')).toBe('2026-03-05');
    expect(pickDefaultClassDate(dates, '2026-03-07')).toBe('2026-03-05');
    expect(pastClassDates(dates, '2026-03-07')).toEqual(['2026-03-02', '2026-03-05']);
  });

  it('usa hoy cuando todavía no hubo clases', () => {
    expect(pickDefaultClassDate(dates, '2026-03-01')).toBe('2026-03-01');
    expect(pickDefaultClassDate([], '2026-03-01')).toBe('2026-03-01');
  });

  it('salta a la clase anterior o siguiente aunque la fecha actual no sea de clase', () => {
    const list = dates.map((item) => item.fecha);
    expect(adjacentClassDate(list, '2026-03-05', -1)).toBe('2026-03-02');
    expect(adjacentClassDate(list, '2026-03-05', 1)).toBe('2026-03-09');
    expect(adjacentClassDate(list, '2026-03-03', 1)).toBe('2026-03-05');
    expect(adjacentClassDate(list, '2026-03-02', -1)).toBeNull();
  });

  it('distingue días completos, incompletos y pendientes', () => {
    expect(classDayStatus(0, 10)).toBe('pendiente');
    expect(classDayStatus(4, 10)).toBe('parcial');
    expect(classDayStatus(10, 10)).toBe('completa');
  });

  it('cuenta las marcas, incluidas las pendientes', () => {
    expect(countMarks(['presente', 'falta', '', 'presente'])).toEqual({
      presente: 2, tardanza: 0, falta: 1, justificada: 0, pendiente: 1,
    });
  });
});

describe('formularios de asistencia', () => {
  it('valida estados y al menos una fila', () => {
    expect(attendanceBatchSchema.safeParse({ fecha: '2026-07-03', entries: [] }).success).toBe(false);
    expect(attendanceBatchSchema.safeParse({
      fecha: '2026-07-03',
      entries: [{ enrollmentId: crypto.randomUUID(), state: 'presente' }],
    }).success).toBe(true);
  });

  it('limita la fecha al periodo', () => {
    expect(clampAttendanceDate('2026-01-01', '2026-06-01', '2026-07-31')).toBe('2026-06-01');
  });

  it('exige motivo suficiente', () => {
    expect(reactivationReasonSchema.safeParse('breve').success).toBe(false);
  });

  it('usa la fecha local del equipo como valor inicial', () => {
    const now = new Date();
    const expected = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');
    expect(todayIso()).toBe(expected);
  });
});
