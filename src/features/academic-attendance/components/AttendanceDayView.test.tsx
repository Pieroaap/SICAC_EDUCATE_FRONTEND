import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AttendanceBook } from '../../../api/types';
import { getAttendanceBook, saveAttendance } from '../api/academicAttendanceApi';
import { AttendanceDayView } from './AttendanceDayView';

vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => ({ profile: { roles: [{ codigo: 'PROFESOR' }] } }) }));
vi.mock('../api/academicAttendanceApi', () => ({
  getAttendanceBook: vi.fn(),
  saveAttendance: vi.fn(async () => ({})),
  createReactivationRequest: vi.fn(),
}));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const course = {
  id: 'course-1', professorId: 'prof-1', periodState: 'activo' as const, startDate: '2026-03-01',
  endDate: '2026-07-31', periodName: 'Actuación 2026-I', courseCode: 'ACT101', courseName: 'Expresión corporal',
};
const summary = { absences: 0, lateArrivals: 0, equivalentAbsences: 0, alert: false, withdrawn: false };
type Student = AttendanceBook['students'][number];

function student(id: string, apellido: string, attendance: Student['attendance'] = null): Student {
  return {
    enrollmentId: id, enrollmentState: 'activo', personId: `p-${id}`, dni: '00000000', nombres: 'Alumno',
    apellidoPaterno: apellido, apellidoMaterno: null, withdrawalId: null, attendance, summary,
    eligibleForReactivation: false, pendingRequestId: null,
  };
}

function renderDay(students: Student[]) {
  vi.mocked(getAttendanceBook).mockResolvedValue({ course, date: '2026-03-02', students });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AttendanceDayView
        courseId="course-1"
        date="2026-03-02"
        onDateChange={vi.fn()}
        onDirtyChange={vi.fn()}
        summary={{ course, weekdays: ['lunes'], dates: [{ fecha: '2026-03-02', programada: true, registros: 0 }], students: [] }}
      />
    </QueryClientProvider>,
  );
}

describe('toma de asistencia diaria', () => {
  it('muestra un día sin registrar sin asumir presentes', async () => {
    renderDay([student('a', 'Quispe'), student('b', 'Rojas')]);
    expect(await screen.findByText('Sin registrar')).toBeInTheDocument();
    expect(screen.getByText(/2 sin marcar/)).toBeInTheDocument();
    for (const radio of screen.getAllByRole('radio')) expect(radio).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('button', { name: 'Sin cambios' })).toBeDisabled();
  });

  it('marca excepciones y completa el resto como presentes con un clic', async () => {
    renderDay([student('a', 'Quispe'), student('b', 'Rojas')]);
    const user = userEvent.setup();
    const rojas = await screen.findByRole('radiogroup', { name: 'Asistencia de Alumno Rojas' });
    await user.click(within(rojas).getByRole('radio', { name: 'Falta' }));
    await user.click(screen.getByRole('button', { name: 'Resto presentes' }));
    await user.click(screen.getByRole('button', { name: 'Guardar asistencia' }));
    await waitFor(() => expect(saveAttendance).toHaveBeenCalledWith('course-1', '2026-03-02', [
      { enrollmentId: 'a', state: 'presente' },
      { enrollmentId: 'b', state: 'falta' },
    ]));
  });

  it('guarda solo los alumnos marcados y avisa de los pendientes', async () => {
    renderDay([student('a', 'Quispe'), student('b', 'Rojas')]);
    const user = userEvent.setup();
    const quispe = await screen.findByRole('radiogroup', { name: 'Asistencia de Alumno Quispe' });
    await user.click(within(quispe).getByRole('radio', { name: 'Tardanza' }));
    expect(screen.getByText(/Quedan 1 alumno sin marcar/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Guardar asistencia' }));
    await waitFor(() => expect(saveAttendance).toHaveBeenCalledWith('course-1', '2026-03-02', [
      { enrollmentId: 'a', state: 'tardanza' },
    ]));
  });

  it('carga las marcas ya registradas como día completo', async () => {
    renderDay([student('a', 'Quispe', { id: 'r1', estadoAsistencia: 'justificada', fecha: '2026-03-02' })]);
    expect(await screen.findByText('Registrada')).toBeInTheDocument();
    const quispe = screen.getByRole('radiogroup', { name: 'Asistencia de Alumno Quispe' });
    expect(within(quispe).getByRole('radio', { name: 'Justificada' })).toHaveAttribute('aria-checked', 'true');
  });
});
