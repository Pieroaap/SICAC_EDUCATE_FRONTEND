import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getApiErrorMessage } from '../../../api/client';
import { StatusBadge } from '../../../components/StatusBadge';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/Dialog';
import { cn } from '../../../lib/cn';
import { useAuth } from '../../auth/AuthProvider';
import { getPersonDetail, updatePerson, updateTeacherRoleStatus } from '../api/peopleApi';
import { hasActiveRole, uniquePersonRoles } from '../personActions';
import {
  emptyPersonValues,
  personSchema,
  toPersonFormValues,
  toPersonUpdatePayload,
  type PersonValues,
} from '../personForm';
import { PersonAccessPanel } from './PersonAccessPanel';
import { PersonFormSections } from './PersonFormSections';
import { PersonGuardiansPanel } from './PersonGuardiansPanel';
import { PersonStudentProfilePanel } from './PersonStudentProfilePanel';
import { PersonCareerEnrollmentsPanel } from './PersonCareerEnrollmentsPanel';
import { PersonAcademicRecordsPanel } from './PersonAcademicRecordsPanel';
import { PersonRegularAcademicHistoryPanel } from './PersonRegularAcademicHistoryPanel';
import { PersonRolesPanel } from './PersonRolesPanel';

type TabKey = 'datos' | 'roles' | 'alumno' | 'tutores' | 'trayectoria';

const documentTypeLabel: Record<string, string> = { dni: 'DNI', pasaporte: 'Pasaporte', carnet_extranjeria: 'Carné de extranjería', otro: 'Otro' };

export function PersonDetailPage() {
  const { personId = '' } = useParams();
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [confirmStatus, setConfirmStatus] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    register,
    handleSubmit,
    reset,
    formState: { dirtyFields, errors, isDirty },
  } = useForm<PersonValues>({
    resolver: zodResolver(personSchema),
    defaultValues: emptyPersonValues,
  });

  const personDetail = useQuery({
    queryKey: ['person', personId],
    queryFn: () => getPersonDetail(personId),
    enabled: Boolean(personId),
  });

  useEffect(() => {
    if (personDetail.data) {
      reset(toPersonFormValues(personDetail.data));
    }
  }, [personDetail.data, reset]);

  const saveMutation = useMutation({
    mutationFn: (values: PersonValues) => updatePerson(personId, toPersonUpdatePayload(values, dirtyFields)),
    onSuccess: async () => {
      setFeedback({ type: 'success', message: 'La persona fue actualizada correctamente.' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['people'] }),
        queryClient.invalidateQueries({ queryKey: ['students'] }),
        queryClient.invalidateQueries({ queryKey: ['teachers'] }),
        queryClient.invalidateQueries({ queryKey: ['person', personId] }),
      ]);
    },
    onError: (error) => {
      setFeedback({ type: 'error', message: getApiErrorMessage(error, 'No pudimos actualizar la persona.') });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (estado: 'activo' | 'inactivo') => updatePerson(personId, { estado }),
    onSuccess: async (_, estado) => {
      setFeedback({
        type: 'success',
        message: estado === 'activo'
          ? 'La persona fue reactivada correctamente.'
          : 'La persona fue inactivada correctamente.',
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['people'] }),
        queryClient.invalidateQueries({ queryKey: ['students'] }),
        queryClient.invalidateQueries({ queryKey: ['teachers'] }),
        queryClient.invalidateQueries({ queryKey: ['person', personId] }),
      ]);
    },
    onError: (error) => {
      setFeedback({ type: 'error', message: getApiErrorMessage(error, 'No pudimos cambiar el estado de la persona.') });
    },
  });

  const teacherStatusMutation = useMutation({
    mutationFn: (input: { targetId: string; estado: 'activo' | 'inactivo' }) => (
      updateTeacherRoleStatus(input.targetId, { estado: input.estado })
    ),
    onSuccess: async (_, input) => {
      setFeedback({
        type: 'success',
        message: input.estado === 'activo'
          ? 'El rol Profesor fue reactivado correctamente.'
          : 'El rol Profesor fue inactivado correctamente.',
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['people'] }),
        queryClient.invalidateQueries({ queryKey: ['teachers'] }),
        queryClient.invalidateQueries({ queryKey: ['person', input.targetId] }),
      ]);
    },
    onError: (error) => {
      setFeedback({ type: 'error', message: getApiErrorMessage(error, 'No pudimos actualizar el rol Profesor.') });
    },
  });

  const onSubmit = handleSubmit((values) => {
    setFeedback(null);
    saveMutation.mutate(values);
  });

  if (personDetail.isError) {
    return (
      <main className="page-shell table-state is-error">
        <h1>No pudimos cargar la ficha</h1>
        <p>Revisa la conexión o vuelve al listado para intentarlo otra vez.</p>
        <Button asChild variant="secondary"><Link to="/personas">Volver a Personas</Link></Button>
      </main>
    );
  }

  if (personDetail.isPending || !personDetail.data) {
    return <main className="page-shell table-state">Cargando persona…</main>;
  }

  const person = personDetail.data;
  const actorRoles = profile?.roles.map((role) => role.codigo) ?? [];
  const personName = [person.apellidoPaterno, person.apellidoMaterno, person.nombres]
    .filter(Boolean)
    .join(' ');
  const currentRoles = uniquePersonRoles(person.roles.filter((role) => (
    role.estado === 'activo' && !role.fechaFin
  )));
  const isStudent = hasActiveRole(person, 'ALUMNO');
  const teacherRole = person.roles.find((role) => role.codigo === 'PROFESOR' && !role.fechaFin);
  const canUpdateTeacherRole = actorRoles.some((role) => (
    role === 'ADMINISTRADOR_SISTEMA'
    || role === 'DIRECTOR_ACADEMICO'
    || role === 'GESTOR_ACADEMICO'
  ));
  const nextTeacherStatus = teacherRole?.estado === 'activo' ? 'inactivo' : 'activo';
  const nextStatus = person.estado === 'activo' ? 'inactivo' : 'activo';
  const statusActionLabel = nextStatus === 'inactivo' ? 'Inactivar registro' : 'Reactivar registro';
  const statusPrompt = nextStatus === 'inactivo'
    ? `Se marcará a ${person.nombres} ${person.apellidoPaterno} como inactivo.`
    : `Se reactivará a ${person.nombres} ${person.apellidoPaterno}.`;

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'datos', label: 'Datos personales' },
    { key: 'roles', label: 'Roles y acceso' },
    ...(isStudent ? [
      { key: 'alumno', label: 'Perfil de alumno' },
      { key: 'tutores', label: 'Tutores' },
      { key: 'trayectoria', label: 'Trayectoria académica' },
    ] satisfies { key: TabKey; label: string }[] : []),
  ];
  const requestedTab = searchParams.get('seccion');
  const activeTab: TabKey = tabs.find((tab) => tab.key === requestedTab)?.key ?? 'datos';

  function toggleStatus() {
    setConfirmStatus(true);
  }

  return (
    <main className="page-shell detail-page">
      <Link className="back-link" to="/personas">
        <ArrowLeft size={17} />
        Volver a Personas
      </Link>

      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[26px] leading-tight font-bold tracking-[-0.02em] text-ink">{personName}</h1>
          <StatusBadge active={person.estado === 'activo'} />
          {currentRoles.map((role) => (
            <span className="rounded-sm bg-subtle px-2 py-0.5 text-[12px] font-semibold text-ink-secondary" key={role.codigo}>{role.nombre}</span>
          ))}
        </div>
        <p className="mt-1.5 text-[14px] text-ink-muted">
          {documentTypeLabel[person.tipoDocumento] ?? person.tipoDocumento} {person.numeroDocumento}
          {' · '}{person.correo ?? 'Sin correo'}
          {' · '}{person.telefono ?? 'Sin teléfono'}
          {' · '}{person.tieneAcceso ? 'Con acceso al sistema' : 'Sin acceso al sistema'}
        </p>
      </header>

      {feedback ? (
        <div className={feedback.type === 'error' ? 'error-banner' : 'success-banner'} role="status">
          {feedback.message}
        </div>
      ) : null}

      <nav aria-label="Secciones de la ficha" className="mb-6 flex gap-1 overflow-x-auto border-b border-line" role="tablist">
        {tabs.map((tab) => (
          <button
            aria-controls={`ficha-${tab.key}`}
            aria-selected={activeTab === tab.key}
            className={cn(
              '-mb-px shrink-0 border-b-2 px-3.5 py-2.5 text-[14px] font-semibold whitespace-nowrap transition-colors',
              activeTab === tab.key ? 'border-brand text-brand' : 'border-transparent text-ink-secondary hover:border-brand/40 hover:text-brand',
            )}
            id={`tab-${tab.key}`}
            key={tab.key}
            onClick={() => setSearchParams((params) => {
              params.set('seccion', tab.key);
              return params;
            }, { replace: true })}
            role="tab"
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div aria-labelledby="tab-datos" hidden={activeTab !== 'datos'} id="ficha-datos" role="tabpanel">
        <form className="entity-form person-tab-form" noValidate onSubmit={onSubmit}>
          <PersonFormSections errors={errors} register={register} />

          <footer className="form-actions form-actions--split">
            <Button
              className="status-toggle-button"
              disabled={statusMutation.isPending}
              onClick={toggleStatus}
              type="button"
              variant={nextStatus === 'inactivo' ? 'destructive' : 'secondary'}
            >
              {statusMutation.isPending ? <LoaderCircle className="animate-spin" size={18} /> : null}
              {statusActionLabel}
            </Button>

            <div className="form-actions__primary">
              <Button disabled={saveMutation.isPending || !isDirty} type="submit">
                {saveMutation.isPending ? <LoaderCircle className="animate-spin" size={18} /> : null}
                Guardar cambios
              </Button>
            </div>
          </footer>
        </form>
      </div>

      <div aria-labelledby="tab-roles" className="person-tab-grid" hidden={activeTab !== 'roles'} id="ficha-roles" role="tabpanel">
        <div className="grid content-start gap-4">
          <div className="detail-panel">
            <h3>Roles asignados</h3>
            {person.roles.length === 0 ? (
              <p>No hay roles asignados.</p>
            ) : (
              <ul className="detail-list">
                {person.roles.map((role) => (
                  <li key={`${role.codigo}-${role.fechaInicio}`}>
                    <div>
                      <strong>{role.nombre}</strong>
                      <span>{role.estado === 'activo' ? 'Activo' : 'Inactivo'}</span>
                    </div>
                    <small>
                      Desde {role.fechaInicio}
                      {role.fechaFin ? ` · Hasta ${role.fechaFin}` : ''}
                    </small>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <PersonRolesPanel
            actorPersonaId={profile?.personaId}
            actorRoles={actorRoles}
            onFeedback={setFeedback}
            person={person}
          />
        </div>
        <div className="grid content-start gap-4">
          <PersonAccessPanel
            actorPersonaId={profile?.personaId}
            actorRoles={actorRoles}
            onFeedback={setFeedback}
            person={person}
          />
          {teacherRole ? (
            <div className="detail-panel action-panel">
              <h3>Estado docente</h3>
              <p>
                El listado de profesores usa el estado del rol Profesor, independiente del estado base de la persona.
              </p>
              <p>
                Estado actual: <strong>{teacherRole.estado === 'activo' ? 'Activo' : 'Inactivo'}</strong>
              </p>
              <Button
                disabled={!canUpdateTeacherRole || teacherStatusMutation.isPending}
                onClick={() => {
                  setFeedback(null);
                  teacherStatusMutation.mutate({ targetId: person.id, estado: nextTeacherStatus });
                }}
                type="button"
                variant="secondary"
              >
                {teacherStatusMutation.isPending ? <LoaderCircle className="animate-spin" size={17} /> : null}
                {nextTeacherStatus === 'activo' ? 'Reactivar profesor' : 'Inactivar profesor'}
              </Button>
              {!canUpdateTeacherRole ? <small>No tienes permisos para cambiar el estado docente.</small> : null}
            </div>
          ) : null}
        </div>
      </div>

      {isStudent ? (
        <>
          <div aria-labelledby="tab-alumno" className="max-w-3xl" hidden={activeTab !== 'alumno'} id="ficha-alumno" role="tabpanel">
            <PersonStudentProfilePanel
              actorRoles={actorRoles}
              onFeedback={setFeedback}
              person={person}
            />
          </div>
          <div aria-labelledby="tab-tutores" className="max-w-3xl" hidden={activeTab !== 'tutores'} id="ficha-tutores" role="tabpanel">
            <PersonGuardiansPanel
              actorRoles={actorRoles}
              onFeedback={setFeedback}
              person={person}
            />
          </div>
          <div aria-labelledby="tab-trayectoria" className="person-tab-grid" hidden={activeTab !== 'trayectoria'} id="ficha-trayectoria" role="tabpanel">
            <PersonCareerEnrollmentsPanel actorRoles={actorRoles} personId={person.id} />
            <PersonAcademicRecordsPanel actorRoles={actorRoles} personId={person.id} />
            <PersonRegularAcademicHistoryPanel personId={person.id} />
          </div>
        </>
      ) : null}
      <ConfirmDialog
        busy={statusMutation.isPending}
        confirmLabel={statusActionLabel}
        onClose={() => setConfirmStatus(false)}
        onConfirm={() => {
          setFeedback(null);
          statusMutation.mutate(nextStatus, { onSettled: () => setConfirmStatus(false) });
        }}
        open={confirmStatus}
        title={`¿${statusActionLabel}?`}
        tone={nextStatus === 'inactivo' ? 'danger' : 'primary'}
      >
        {statusPrompt}
      </ConfirmDialog>
    </main>
  );
}
