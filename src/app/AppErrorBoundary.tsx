import { Component, type ErrorInfo, type ReactNode } from 'react';
import { SupportLink } from '../components/SupportLink';

const RELOAD_FLAG = 'sicac.recargaPorVersion';

/** Tras publicar una versión nueva, una pestaña abierta puede pedir archivos que ya no existen. */
export function isStaleChunkError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported|ChunkLoadError/i.test(message);
}

type State = { error: unknown };

export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    // Una sola recarga automática para tomar la versión nueva; si vuelve a fallar, se muestra el aviso.
    if (isStaleChunkError(error) && !sessionStorage.getItem(RELOAD_FLAG)) {
      sessionStorage.setItem(RELOAD_FLAG, '1');
      window.location.reload();
      return;
    }
    console.error(error, info.componentStack);
  }

  componentDidMount() {
    sessionStorage.removeItem(RELOAD_FLAG);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const stale = isStaleChunkError(this.state.error);
    return (
      <main className="app-crash" role="alert">
        <h1>{stale ? 'Hay una versión nueva de SICAC' : 'Algo salió mal'}</h1>
        <p>{stale ? 'Recarga la página para continuar.' : 'Recarga la página. Si el problema continúa, avísanos.'}</p>
        <button className="app-crash__reload" onClick={() => window.location.reload()} type="button">Recargar</button>
        <SupportLink message="Hola, SICAC me muestra el mensaje «Algo salió mal».">Avisar por WhatsApp</SupportLink>
      </main>
    );
  }
}
