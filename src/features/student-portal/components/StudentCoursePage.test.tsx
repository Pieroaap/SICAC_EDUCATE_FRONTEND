import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PortalCourseDetail } from '../api/studentPortalApi';
import { getPortalCourse } from '../api/studentPortalApi';
import { attendanceStatus, scheduleSummary } from '../portalFormat';
import { StudentCoursePage } from './StudentCoursePage';

vi.mock('../api/studentPortalApi', () => ({ getPortalCourse: vi.fn() }));
vi.mock('../../documents/api/documentsApi', () => ({ downloadDocument: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const summary = {
  registradas: 4, presentes: 2, tardanzas: 1, faltas: 1, justificadas: 0,
  faltasEquivalentes: 1, enRiesgo: false, alcanzaRetiro: false, porcentaje: 75,
};

function detail(overrides: Partial<PortalCourseDetail> = {}): PortalCourseDetail {
  return {
    course: {
      matriculaCursoId: 'm1', cursoProgramadoId: 'c1', cursoCodigo: 'ACT101', cursoNombre: 'Actuación I', ciclo: 1,
      carreraId: 'k1', carreraNombre: 'Club Escuela', periodoId: 'p1', periodoNombre: 'Club Escuela 2026-III',
      periodoEstado: 'activo', estado: 'activo',
      horarios: [
        { dia: 'lunes', horaInicio: '18:00:00', horaFin: '20:00:00', modalidad: 'presencial', ubicacion: 'Sala 1' },
        { dia: 'jueves', horaInicio: '18:00:00', horaFin: '20:00:00', modalidad: 'presencial', ubicacion: 'Sala 1' },
      ],
    },
    assessments: [
      { id: 'e1', nombre: 'Práctica 1', porcentaje: '30.00', orden: 1, tipo: 'Práctica', fechaProgramada: null, fechaLimite: null, estado: 'cerrada', nota: 16, letra: 'A' },
      { id: 'e2', nombre: 'Muestra final', porcentaje: '70.00', orden: 2, tipo: 'Examen', fechaProgramada: null, fechaLimite: null, estado: 'programada', nota: null, letra: null },
    ],
    partialAverage: { nota: 16, letra: 'A', descripcion: 'Sobresaliente', pesoEvaluado: 30 },
    attendance: [],
    attendanceSummary: summary,
    documents: [],
    finalResult: null,
    ...overrides,
  };
}

function renderCourse(data: PortalCourseDetail) {
  vi.mocked(getPortalCourse).mockResolvedValue(data);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/portal/cursos/c1']}>
        <Routes><Route element={<StudentCoursePage />} path="/portal/cursos/:courseId" /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('detalle del curso en el portal del alumno', () => {
  it('muestra las notas parciales y aclara que el promedio no es la nota final', async () => {
    renderCourse(detail());
    expect(await screen.findByText('16.00')).toBeInTheDocument();
    expect(screen.getByText('Sin nota aún')).toBeInTheDocument();
    expect(screen.getByText(/Promedio parcial sobre el 30% evaluado/)).toBeInTheDocument();
  });

  it('muestra todos los horarios y el conteo de asistencia', async () => {
    renderCourse(detail());
    expect(await screen.findByText('Lunes 18:00–20:00')).toBeInTheDocument();
    expect(screen.getByText('Jueves 18:00–20:00')).toBeInTheDocument();
    expect(screen.getByText('Tardanzas').nextElementSibling).toHaveTextContent('1');
  });

  it('avisa del retiro por asistencia y oculta el muro', async () => {
    const base = detail();
    renderCourse({ ...base, course: { ...base.course, estado: 'retirado' } });
    expect(await screen.findByRole('alert')).toHaveTextContent('Retirado del curso');
    expect(screen.queryByRole('link', { name: /Abrir muro/ })).not.toBeInTheDocument();
  });
});

describe('estado de asistencia del alumno', () => {
  it('advierte el riesgo con las faltas que le quedan', () => {
    expect(attendanceStatus('activo', { ...summary, enRiesgo: true, faltasEquivalentes: 2 }))
      .toMatchObject({ tone: 'warning', detail: expect.stringContaining('Con 1 falta más') });
  });

  it('no muestra aviso si la asistencia está bien', () => {
    expect(attendanceStatus('activo', summary)).toBeNull();
  });

  it('resume horarios vacíos', () => {
    expect(scheduleSummary([])).toBe('Horario por confirmar');
  });
});
