import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CalendarDays } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader, Section } from '../../../components/ui/Display';
import { ErrorState, InlineAlert, TableSkeleton } from '../../../components/ui/States';
import { useAuth } from '../../auth/AuthProvider';
import { getDashboard } from '../api/dashboardApi';

/** Algunos enlaces del resumen apuntan a rutas antiguas; se corrigen aquí. */
const routeFixes: Record<string, string> = {
  '/operacion/cursos': '/operacion/cursos-programados',
  '/administracion/usuarios': '/personas',
};
const fixRoute = (to: string) => routeFixes[to] ?? to;

const dateFormat = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
const formatDay = (day: string) => dateFormat.format(new Date(`${day}T00:00:00Z`)).replace('.', '');

export function DashboardPage() {
  const { profile } = useAuth();
  const dashboard = useQuery({ queryKey: ['dashboard'], queryFn: getDashboard });
  const firstName = profile?.nombres.split(' ')[0] ?? '';
  const period = dashboard.data?.periodoActivo;

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-8">
      <PageHeader
        title={`Hola, ${firstName}`}
        description={
          period ? (
            <span>
              <CalendarDays aria-hidden="true" className="mr-1.5 inline size-4 align-[-3px]" />
              Periodo activo: <strong className="font-semibold text-ink">{period.nombre}</strong> · del {formatDay(period.fechaInicio)} al {formatDay(period.fechaFin)}
            </span>
          ) : dashboard.isSuccess ? 'No hay un periodo académico activo.' : undefined
        }
      />

      {dashboard.isPending ? (
        <div className="rounded-lg border border-line bg-surface"><TableSkeleton rows={4} columns={4} /></div>
      ) : dashboard.isError ? (
        <div className="rounded-lg border border-line bg-surface">
          <ErrorState error={dashboard.error} onRetry={() => void dashboard.refetch()} />
        </div>
      ) : (
        <div className="space-y-6">
          {dashboard.data.alerts.length > 0 ? (
            <InlineAlert tone="warning" title="Requiere atención">
              <ul className="mt-1 space-y-0.5">
                {dashboard.data.alerts.map((alert) => (
                  <li key={alert.key}>
                    <Link className="font-semibold underline underline-offset-2" to={fixRoute(alert.to)}>
                      {alert.count} {alert.label.toLowerCase()}
                    </Link>
                  </li>
                ))}
              </ul>
            </InlineAlert>
          ) : null}

          {dashboard.data.metrics.length > 0 ? (
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
              {dashboard.data.metrics.map((metric) => (
                <Link className="group bg-surface px-5 py-4 transition-colors hover:bg-brand-wash sm:px-6 sm:py-5" key={metric.key} to={fixRoute(metric.to)}>
                  <p className="text-[13px] font-semibold text-ink-muted group-hover:text-brand">{metric.label}</p>
                  <p className="mt-1 text-[28px] leading-tight font-bold tracking-[-0.02em] tabular-nums text-ink">
                    {metric.value.toLocaleString('es-PE')}
                  </p>
                </Link>
              ))}
            </div>
          ) : null}

          {dashboard.data.quickActions.length > 0 ? (
            <Section title="Accesos rápidos" className="max-w-xl">
              <ul className="divide-y divide-line">
                {dashboard.data.quickActions.map((action) => (
                  <li key={action.key}>
                    <Link className="group flex items-center gap-3 px-5 py-3 text-[14px] transition-colors hover:bg-brand-wash hover:text-brand" to={fixRoute(action.to)}>
                      <span className="flex-1">{action.label}</span>
                      <ArrowRight aria-hidden="true" className="size-4 text-faint group-hover:text-brand" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          {dashboard.data.metrics.length === 0 && dashboard.data.alerts.length === 0 ? (
            <p className="text-[14px] text-ink-muted">No tienes pendientes por ahora.</p>
          ) : null}
        </div>
      )}
    </main>
  );
}
