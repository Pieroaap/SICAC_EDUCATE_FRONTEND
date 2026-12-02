import { describe, expect, it } from 'vitest';
import {
  createPersonSchema,
  studentProfileSchema,
  emptyCreatePersonValues,
  emptyPersonValues,
  emptyStudentProfileValues,
  toCreatePersonPayload,
  toPersonFormValues,
  toPersonPayload,
  toPersonUpdatePayload,
  toStudentProfilePayload,
} from './personForm';

describe('personForm helpers', () => {
  it('envía el porcentaje explícito de beca y crédito sin convertir la clasificación', () => {
    for (const beneficio of ['becado', 'credito'] as const) {
      expect(toStudentProfilePayload({ ...emptyStudentProfileValues, beneficio, tipoBeneficio: 'media_beca', porcentajeBeneficio: 27.35 }))
        .toMatchObject({ beneficio, porcentajeBeneficio: 27.35 });
    }
    expect(toStudentProfilePayload({ ...emptyStudentProfileValues, porcentajeBeneficio: 50 }).porcentajeBeneficio).toBeNull();
  });
  it.each([-1, 101, 25.555])('rechaza porcentaje %s', (porcentajeBeneficio) => {
    expect(studentProfileSchema.safeParse({ ...emptyStudentProfileValues, porcentajeBeneficio }).success).toBe(false);
  });
  it('conserva los ceros iniciales del DNI al preparar los datos', () => {
    expect(toPersonPayload({ ...emptyPersonValues, numeroDocumento: '01234567' }).numeroDocumento).toBe('01234567');
  });
  it('drops empty optional values before sending them to the API', () => {
    expect(toPersonPayload(emptyPersonValues)).toEqual({
      tipoDocumento: 'dni',
      numeroDocumento: '',
      nombres: '',
      apellidoPaterno: '',
      apellidoMaterno: undefined,
      correo: undefined,
      telefono: undefined,
      fechaNacimiento: undefined,
    });
  });

  it('maps null backend fields to empty form values', () => {
    expect(toPersonFormValues({
      tipoDocumento: 'dni',
      numeroDocumento: '12345678',
      nombres: 'Mariela',
      apellidoPaterno: 'Lopez',
      apellidoMaterno: null,
      correo: null,
      telefono: null,
      fechaNacimiento: null,
    })).toEqual({
      tipoDocumento: 'dni',
      numeroDocumento: '12345678',
      nombres: 'Mariela',
      apellidoPaterno: 'Lopez',
      apellidoMaterno: '',
      correo: '',
      telefono: '',
      fechaNacimiento: '',
    });
  });

  it('sends only dirty fields on update', () => {
    expect(toPersonUpdatePayload({
      ...emptyPersonValues,
      numeroDocumento: '12345678',
      nombres: 'Nadia',
      apellidoPaterno: 'Vega',
    }, {
      apellidoPaterno: true,
    })).toEqual({
      apellidoPaterno: 'Vega',
    });
  });

  it('sends null when clearing optional values on update', () => {
    expect(toPersonUpdatePayload({
      ...emptyPersonValues,
      numeroDocumento: '12345678',
      nombres: 'Nadia',
      apellidoPaterno: 'Vega',
      telefono: '',
    }, {
      telefono: true,
    })).toEqual({
      telefono: null,
    });
  });

  it('includes student profile and omits disabled tutor on create', () => {
    expect(toCreatePersonPayload(emptyCreatePersonValues)).toMatchObject({
      initialRole: 'ALUMNO',
      alumnoPerfil: {
        estado: 'activo',
        anioIngreso: new Date().getFullYear(),
        periodoIngreso: `${new Date().getFullYear()}-I`,
        beneficio: 'normal',
        tipoBeneficio: 'regular',
      },
      tutor: undefined,
    });
  });

  it('construye el ingreso histórico 2020-I sin depender del periodo operativo', () => {
    const payload = toCreatePersonPayload({
      ...emptyCreatePersonValues,
      alumnoPerfil: { ...emptyStudentProfileValues, anioIngreso: 2020, periodoIngreso: '2026-III', cicloIngreso: 'I' },
      initialRegistration: { carreraId: 'career-1', periodoInicioId: 'period-2026-iii' },
    });
    expect(payload.alumnoPerfil).toMatchObject({ anioIngreso: 2020, periodoIngreso: '2020-I' });
    expect(payload.initialRegistration?.periodoInicioId).toBe('period-2026-iii');
  });

  it('normalizes an empty medical condition to null', () => {
    expect(toStudentProfilePayload({
      ...emptyCreatePersonValues.alumnoPerfil!,
      condicionMedica: '   ',
    }).condicionMedica).toBeNull();
  });

  it('rejects medical conditions longer than 1000 characters', () => {
    const result = createPersonSchema.safeParse({
      ...emptyCreatePersonValues,
      numeroDocumento: '71629613',
      nombres: 'Astrid',
      apellidoPaterno: 'Ramos',
      alumnoPerfil: {
        ...emptyCreatePersonValues.alumnoPerfil!,
        condicionMedica: 'a'.repeat(1001),
      },
    });
    expect(result.success).toBe(false);
  });

  it('includes tutor data only when requested for student creation', () => {
    const payload = toCreatePersonPayload({
      ...emptyCreatePersonValues,
      includeTutor: true,
      tutor: {
        ...emptyPersonValues,
        numeroDocumento: '87654321',
        nombres: 'Tutor',
        apellidoPaterno: 'Principal',
        tipoRelacion: 'Madre',
      },
    });
    expect(payload.tutor).toMatchObject({
      numeroDocumento: '87654321',
      tipoRelacion: 'Madre',
    });
  });

  it('creates professor payload without student-only fields', () => {
    expect(toCreatePersonPayload({
      ...emptyCreatePersonValues,
      initialRole: 'PROFESOR',
    })).toMatchObject({
      initialRole: 'PROFESOR',
      alumnoPerfil: undefined,
      tutor: undefined,
    });
  });

  it('accepts a non-student role with empty hidden registration fields', () => {
    const result = createPersonSchema.safeParse({
      ...emptyCreatePersonValues,
      initialRole: 'GESTOR_ACADEMICO',
      numeroDocumento: '71629613',
      nombres: 'Astrid',
      apellidoPaterno: 'Ramos',
    });

    expect(result.success).toBe(true);
  });
});
