import { describe, expect, it } from 'vitest';
import { getNavigationGroups } from './navigation';

describe('getNavigationGroups', () => {
  it('a un profesor solo le muestra inicio, docencia e institucional', () => {
    expect(getNavigationGroups(['PROFESOR']).map((group) => group.label))
      .toEqual([undefined, 'Docencia', 'Institucional']);
  });

  it('a un alumno le muestra su portal y lo institucional, sin gestión', () => {
    const items = getNavigationGroups(['ALUMNO']).flatMap((group) => group.items.map((item) => item.label));
    expect(items).toEqual(['Mi portal', 'Mi historial', 'Noticias', 'Documentos institucionales']);
  });

  it('muestra una sola vez cada opción al combinar roles gestores', () => {
    const items = getNavigationGroups(['DIRECTOR_ACADEMICO', 'GESTOR_ACADEMICO'])
      .flatMap((group) => group.items.map((item) => item.label));

    expect(items).toEqual([
      'Inicio',
      'Alumnos',
      'Profesores',
      'Todas las personas',
      'Matrículas',
      'Cursos programados',
      'Promoción de ciclo',
      'Excepciones',
      'Talleres',
      'Notas',
      'Asistencia',
      'Reactivaciones',
      'Carreras y planes',
      'Cursos',
      'Cursos por plan',
      'Periodos académicos',
      'Noticias',
      'Documentos institucionales',
      'Gestionar documentos',
    ]);
  });
});
