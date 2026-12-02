import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { GraduationCap } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { ActiveState, StudentState } from '../../../api/types';
import { Button } from '../../../components/ui/Button';
import { cn } from '../../../lib/cn';
import { benefitLabel, humanizeCode } from '../../../lib/labels';
import { useDebouncedValue } from '../../../lib/useDebouncedValue';
import { getStudents } from '../api/profilesApi';
import { DirectoryPagination, DirectoryToolbar } from './DirectoryControls';
import { DirectoryAccessButton } from './DirectoryAccessButton';
import { useDirectoryAccess } from './useDirectoryAccess';

const PAGE_SIZE = 20;
const states: StudentState[] = [
  'activo', 'en_pausa', 'retirado', 'sin_contestar', 'graduado',
];
const personStates: ActiveState[] = ['activo', 'inactivo'];
const stateLabels: Record<StudentState, string> = {
  activo: 'Activo',
  en_pausa: 'En pausa',
  retirado: 'Retirado',
  sin_contestar: 'Sin contestar',
  graduado: 'Graduado',
};


export function StudentsListPage() {
  const access = useDirectoryAccess();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') ?? '';
  const statusParam = searchParams.get('estado');
  const estado = states.find((state) => state === statusParam);
  const personStatusParam = searchParams.get('estadoPersona');
  const estadoPersona = personStates.find((state) => state === personStatusParam);
  const rawPage = Number(searchParams.get('page') ?? '1');
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const [searchDraft, setSearchDraft] = useState(search);
  const debouncedSearch = useDebouncedValue(searchDraft.trim(), 350);
  const students = useQuery({
    queryKey: ['students', { search, estado, estadoPersona, page, pageSize: PAGE_SIZE }],
    queryFn: () => getStudents({
      search: search || undefined,
      estado,
      estadoPersona,
      page,
      pageSize: PAGE_SIZE,
    }),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (debouncedSearch !== searchDraft.trim()) return;
    if (debouncedSearch === search) return;
    const params = new URLSearchParams(searchParams);
    if (debouncedSearch) params.set('search', debouncedSearch);
    else params.delete('search');
    params.delete('page');
    setSearchParams(params, { replace: true });
  }, [debouncedSearch, search, searchDraft, searchParams, setSearchParams]);

  function updateParams(next: {
    search?: string;
    estado?: string;
    estadoPersona?: string;
    page?: number;
  }) {
    const params = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(next)) {
      if (value && !(key === 'page' && value === 1)) params.set(key, String(value));
      else params.delete(key);
    }
    if (!('page' in next)) params.delete('page');
    setSearchParams(params);
  }

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    updateParams({ search: searchDraft.trim() });
  }

  const result = students.data;
  const hasFilters = Boolean(search || estado || estadoPersona);
  const isSearching = searchDraft.trim() !== search || students.isFetching;

  return (
    <main className="page-shell">
      <header className="page-heading">
        <div>
          <p className="eyebrow">Identidad</p>
          <h1>Alumnos</h1>
        </div>
        <Button asChild>
          <Link to="/personas/nueva?rol=ALUMNO">Crear alumno</Link>
        </Button>
      </header>

      {access.feedback ? <div className={access.feedback.type === 'error' ? 'error-banner' : 'success-banner'} role={access.feedback.type === 'error' ? 'alert' : 'status'}>{access.feedback.message}</div> : null}

      <DirectoryToolbar
        isSearching={isSearching}
        onSearchChange={setSearchDraft}
        onSearchSubmit={submitSearch}
        onStatusChange={(value) => updateParams({ estado: value })}
        searchDraft={searchDraft}
        status={estado ?? ''}
        statusLabel="Estado del alumno"
        statusOptions={states.map((state) => ({ label: stateLabels[state], value: state }))}
        extraFilters={(
          <label className="select-filter">
            <span>Estado del registro</span>
            <select
              aria-label="Estado del registro"
              onChange={(event) => updateParams({ estadoPersona: event.target.value })}
              value={estadoPersona ?? ''}
            >
              <option value="">Todos</option>
              <option value="activo">Activos</option>
              <option value="inactivo">Inactivos</option>
            </select>
          </label>
        )}
      />

      {students.isError ? (
        <section className="table-state is-error">
          <p>No pudimos cargar los alumnos.</p>
          <button onClick={() => void students.refetch()} type="button">Reintentar</button>
        </section>
      ) : students.isPending || !result ? (
        <section className="table-state">Cargando alumnos…</section>
      ) : result.data.length === 0 ? (
        <section className="table-state">
          <GraduationCap size={30} />
          <h2>{hasFilters ? 'No encontramos coincidencias' : 'Aún no hay alumnos'}</h2>
          <p>{hasFilters ? 'Prueba con otros términos o limpia los filtros.' : 'Los perfiles de alumno aparecerán aquí.'}</p>
          {hasFilters ? (
            <button onClick={() => { setSearchDraft(''); setSearchParams({}); }} type="button">
              Limpiar filtros
            </button>
          ) : null}
        </section>
      ) : (
        <>
          <div className="data-table-wrap">
            <table className="data-table profile-table">
              <thead>
                <tr>
                  <th>Alumno</th>
                  <th>Ingreso</th>
                  <th>Trayectoria</th>
                  <th>Beneficio</th>
                  <th>Acceso</th>
                  <th>Estado del alumno</th>
                                  </tr>
              </thead>
              <tbody>
                {result.data.map((student) => (
                  <tr
                    data-href={`/personas/${student.id}`}
                    key={student.id}
                    onClick={(event) => {
                      if ((event.target as HTMLElement).closest('button, a')) return;
                      navigate(`/personas/${student.id}`);
                    }}
                  >
                    <td>
                      <Link className="font-semibold text-ink hover:underline" to={`/personas/${student.id}`}>{student.apellidos} {student.nombres}</Link>
                      <span>DNI {student.dni}</span>
                    </td>
                    <td>
                      <span className="document-value">{student.periodoIngreso}</span>
                      <small>Año {student.anioIngreso}</small>
                    </td>
                    <td>
                      <strong className="table-primary">{student.carrera ?? 'Sin matrícula'}</strong>
                      <span>{student.plan ?? 'Sin plan asignado'}</span>
                    </td>
                    <td>
                      <strong className="table-primary">{benefitLabel[student.beneficio] ?? humanizeCode(student.beneficio)}</strong>
                      {student.beneficio !== 'normal' ? <span>{student.porcentajeBeneficio == null ? 'Porcentaje no registrado' : `${student.porcentajeBeneficio} %`}</span> : null}
                    </td>
                    <td>
                      {student.tieneAcceso ? 'Habilitado' : access.canGiveAccess ? (
<DirectoryAccessButton
                        disabled={access.mutation.isPending || students.isPlaceholderData}
                        pending={access.mutation.isPending && access.mutation.variables?.personId === student.id}
                        onClick={() => access.mutation.mutate({ personId: student.id, name: `${student.apellidos} ${student.nombres}`, initialRole: 'ALUMNO' })}
                      />
                      ) : 'Sin acceso'}
                    </td>
                    <td>
                      <span className={cn('profile-state', `is-${student.estado}`)}>
                        {stateLabels[student.estado]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <DirectoryPagination
            noun="alumnos"
            onPageChange={(nextPage) => updateParams({ page: nextPage })}
            page={result.pagination.page}
            total={result.pagination.total}
            totalPages={result.pagination.totalPages}
          />
        </>
      )}
    </main>
  );
}
