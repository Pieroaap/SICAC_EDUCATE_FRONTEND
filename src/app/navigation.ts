import {
  BookOpen,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  FileText,
  GraduationCap,
  House,
  Layers,
  LibraryBig,
  ListChecks,
  Megaphone,
  NotebookPen,
  Palette,
  RotateCcw,
  ShieldCheck,
  ShieldQuestion,
  TrendingUp,
  UserRound,
  Users,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import type { RoleCode } from '../api/types';

type NavigationItem = {
  label: string;
  to: string;
  icon: LucideIcon;
  allowed?: RoleCode[];
};

type NavigationGroup = {
  /** Sin etiqueta: accesos principales arriba del menú. */
  label?: string;
  items: NavigationItem[];
};

const identityManagers: RoleCode[] = [
  'ADMINISTRADOR_SISTEMA',
  'DIRECTOR_ACADEMICO',
  'GESTOR_ACADEMICO',
];
const exceptionManagers: RoleCode[] = ['ADMINISTRADOR_SISTEMA', 'DIRECTOR_ACADEMICO'];
const evaluationRoles: RoleCode[] = [...identityManagers, 'PROFESOR'];
const attendanceApprovers: RoleCode[] = ['DIRECTOR_ACADEMICO', 'GESTOR_ACADEMICO'];

/** Agrupado por tarea, como en Finanzas: lo de todos los días primero. */
const navigation: NavigationGroup[] = [
  {
    items: [
      { label: 'Inicio', to: '/', icon: House, allowed: [...identityManagers, 'PROFESOR'] },
      { label: 'Mi portal', to: '/portal', icon: House, allowed: ['ALUMNO'] },
      { label: 'Mi historial', to: '/portal/historial', icon: GraduationCap, allowed: ['ALUMNO'] },
    ],
  },
  {
    label: 'Personas',
    items: [
      { label: 'Alumnos', to: '/alumnos', icon: GraduationCap, allowed: identityManagers },
      { label: 'Profesores', to: '/profesores', icon: UserRound, allowed: identityManagers },
      { label: 'Todas las personas', to: '/personas', icon: Users, allowed: identityManagers },
    ],
  },
  {
    label: 'Periodo académico',
    items: [
      { label: 'Matrículas', to: '/operacion/matriculas', icon: ClipboardCheck, allowed: identityManagers },
      { label: 'Cursos programados', to: '/operacion/cursos-programados', icon: CalendarDays, allowed: identityManagers },
      { label: 'Promoción de ciclo', to: '/promociones', icon: TrendingUp, allowed: identityManagers },
      { label: 'Excepciones', to: '/operacion/excepciones', icon: ShieldQuestion, allowed: exceptionManagers },
      { label: 'Talleres', to: '/talleres', icon: Palette, allowed: identityManagers },
    ],
  },
  {
    label: 'Docencia',
    items: [
      { label: 'Notas', to: '/evaluacion', icon: NotebookPen, allowed: evaluationRoles },
      { label: 'Asistencia', to: '/asistencia', icon: ListChecks, allowed: evaluationRoles },
      { label: 'Reactivaciones', to: '/asistencia/reactivaciones', icon: RotateCcw, allowed: attendanceApprovers },
    ],
  },
  {
    label: 'Plan de estudios',
    items: [
      { label: 'Carreras y planes', to: '/estructura/carreras', icon: Layers, allowed: identityManagers },
      { label: 'Cursos', to: '/estructura/cursos', icon: BookOpen, allowed: identityManagers },
      { label: 'Cursos por plan', to: '/estructura/plan-cursos', icon: UsersRound, allowed: identityManagers },
      { label: 'Periodos académicos', to: '/estructura/periodos-academicos', icon: CalendarRange, allowed: identityManagers },
    ],
  },
  {
    label: 'Institucional',
    items: [
      { label: 'Noticias', to: '/noticias', icon: Megaphone },
      { label: 'Documentos institucionales', to: '/biblioteca', icon: LibraryBig },
      { label: 'Gestionar documentos', to: '/documentos', icon: FileText, allowed: identityManagers },
      { label: 'Privacidad', to: '/privacidad', icon: ShieldCheck, allowed: ['ADMINISTRADOR_SISTEMA'] },
    ],
  },
];

export function getNavigationGroups(roleCodes: RoleCode[]) {
  const granted = new Set(roleCodes);
  return navigation
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => (
        !item.allowed || item.allowed.some((role) => granted.has(role))
      )),
    }))
    .filter((group) => group.items.length > 0);
}
