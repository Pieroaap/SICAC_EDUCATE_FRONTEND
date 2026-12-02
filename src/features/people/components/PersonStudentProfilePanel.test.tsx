import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PersonDetail } from '../../../api/types';
import { updateStudentProfile } from '../api/peopleApi';
import { PersonStudentProfilePanel } from './PersonStudentProfilePanel';

vi.mock('../api/peopleApi', () => ({ updateStudentProfile: vi.fn(async () => ({})) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

function renderProfile(beneficio: 'normal' | 'credito' = 'normal', porcentajeBeneficio: number | null = null) {
  const person = {
    id: 'person-1', alumnoPerfil: { estado: 'activo', anioIngreso: 2026, periodoIngreso: '2026-I', beneficio,
      tipoBeneficio: 'media_beca', porcentajeBeneficio, condicionMedica: null },
  } as PersonDetail;
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const feedback = vi.fn();
  render(<QueryClientProvider client={client}><PersonStudentProfilePanel actorRoles={['GESTOR_ACADEMICO']} person={person} onFeedback={feedback} /></QueryClientProvider>);
  return feedback;
}

describe('edición del porcentaje del beneficio', () => {
  it('permite asignar crédito con porcentaje explícito sin selector de clasificación', async () => {
    renderProfile();
    const user = userEvent.setup();
    expect(screen.queryByLabelText('Tipo de beneficio')).not.toBeInTheDocument();
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Beneficio'), 'credito');
    await user.type(screen.getByRole('spinbutton'), '27.35');
    await user.click(screen.getByRole('button', { name: 'Guardar perfil de alumno' }));
    await waitFor(() => expect(updateStudentProfile).toHaveBeenCalledWith('person-1', expect.objectContaining({ beneficio: 'credito', porcentajeBeneficio: 27.35 })));
  });
  it('limpia el porcentaje al quitar el beneficio', async () => {
    renderProfile('credito', 27.35);
    const user = userEvent.setup();
    await user.selectOptions(screen.getByLabelText('Beneficio'), 'normal');
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Guardar perfil de alumno' }));
    await waitFor(() => expect(updateStudentProfile).toHaveBeenCalledWith('person-1', expect.objectContaining({ beneficio: 'normal', porcentajeBeneficio: null })));
  });
  it('no convierte media beca histórica en porcentaje de crédito', () => {
    renderProfile('credito');
    expect(screen.getByRole('spinbutton')).toHaveValue(null);
    expect(screen.getByText(/Porcentaje no registrado/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar perfil de alumno' })).toBeDisabled();
  });
});
