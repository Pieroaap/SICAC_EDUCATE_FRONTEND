import { api } from '../../../api/client';
import type { PaginatedResponse } from '../../../api/types';

export type AcademicDocument = { id: string; nombreOriginal: string; titulo?: string | null; tipo: string; ambito: string; mimeType: string; tamanoBytes: number; createdAt: string; publicadoBiblioteca?: boolean };

export const documentTypes = ['REGLAMENTO', 'SILABUS', 'ACUERDO_ESTUDIANTIL', 'COMUNICADO', 'MATERIAL_ACADEMICO', 'OTRO'] as const;
export type DocumentType = (typeof documentTypes)[number];
export const documentTypeLabel: Record<string, string> = {
  REGLAMENTO: 'Reglamento',
  SILABUS: 'Sílabo',
  ACUERDO_ESTUDIANTIL: 'Acuerdo estudiantil',
  COMUNICADO: 'Comunicado',
  MATERIAL_ACADEMICO: 'Material académico',
  OTRO: 'Otro',
};
export const MAX_DOCUMENT_BYTES = 25 * 1024 * 1024;

export async function listDocuments() {
  return (await api.get<PaginatedResponse<AcademicDocument>>('/documentos')).data;
}
export async function uploadDocument(file: File, tipo: DocumentType = 'OTRO', options: { titulo?: string; publicadoBiblioteca?: boolean } = {}) {
  const body = new FormData(); body.append('archivo', file); body.append('tipo', tipo); body.append('ambito', 'INSTITUCION');
  if (options.titulo?.trim()) body.append('titulo', options.titulo.trim());
  if (options.publicadoBiblioteca !== undefined) body.append('publicadoBiblioteca', String(options.publicadoBiblioteca));
  return (await api.post('/documentos', body)).data;
}
export async function downloadDocument(id: string) {
  const { data } = await api.post<{ url: string }>(`/documentos/${id}/url-descarga`);
  window.open(data.url, '_blank', 'noopener,noreferrer');
}
export async function removeDocument(id: string) { await api.delete(`/documentos/${id}`); }
