import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileText, Paperclip } from 'lucide-react';
import { useState } from 'react';
import { getApiErrorMessage } from '../../../api/client';
import { Button } from '../../../components/ui/Button';
import { Badge, PageHeader } from '../../../components/ui/Display';
import { ConfirmDialog, Dialog } from '../../../components/ui/Dialog';
import { Field, Input, Select } from '../../../components/ui/Field';
import { EmptyState, ErrorState, InlineAlert, TableSkeleton } from '../../../components/ui/States';
import { Table, Td, Th, THead } from '../../../components/ui/Table';
import { useToast } from '../../../components/ui/Toast';
import {
  documentTypeLabel,
  documentTypes,
  downloadDocument,
  listDocuments,
  MAX_DOCUMENT_BYTES,
  removeDocument,
  uploadDocument,
  type AcademicDocument,
  type DocumentType,
} from '../api/documentsApi';

const ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png';
const dateFormat = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
const formatSize = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

function UploadDialog({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const client = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<DocumentType>('REGLAMENTO');
  const [library, setLibrary] = useState(true);
  const upload = useMutation({
    mutationFn: () => uploadDocument(file!, type, { titulo: title, publicadoBiblioteca: library }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['documents'] });
      notify('Documento subido.');
      onClose();
    },
  });

  return (
    <Dialog
      busy={upload.isPending}
      description="Archivos privados del club. Cada descarga usa un enlace temporal."
      footer={(
        <>
          <Button disabled={upload.isPending} onClick={onClose} variant="secondary">Cancelar</Button>
          <Button disabled={!file || upload.isPending} onClick={() => upload.mutate()}>{upload.isPending ? 'Subiendo…' : 'Subir documento'}</Button>
        </>
      )}
      onClose={onClose}
      open
      title="Subir documento institucional"
    >
      <div className="space-y-4">
        <Field hint="Ej.: Reglamento académico 2026. Si lo dejas vacío se usa el nombre del archivo." label="Título" optional>
          {(a) => <Input {...a} maxLength={180} onChange={(event) => setTitle(event.target.value)} value={title} />}
        </Field>
        <Field label="Tipo de documento">
          {(a) => (
            <Select {...a} onChange={(event) => setType(event.target.value as DocumentType)} value={type}>
              {documentTypes.map((t) => <option key={t} value={t}>{documentTypeLabel[t]}</option>)}
            </Select>
          )}
        </Field>
        <div>
          <p className="mb-1.5 text-[13px] font-semibold text-ink">Archivo</p>
          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-dashed border-line-strong px-4 text-[14px] text-ink-secondary hover:border-ink has-focus-visible:outline-2 has-focus-visible:outline-ink">
            <Paperclip aria-hidden="true" className="size-4" />
            {file ? `${file.name} · ${formatSize(file.size)}` : 'Elegir archivo'}
            <input
              accept={ACCEPT}
              aria-label="Archivo"
              className="sr-only"
              onChange={(event) => {
                const next = event.target.files?.[0] ?? null;
                const problem = next && next.size > MAX_DOCUMENT_BYTES ? 'El archivo supera 25 MB.' : null;
                setFileError(problem);
                setFile(problem ? null : next);
              }}
              type="file"
            />
          </label>
          <p className="mt-1 text-[13px] text-ink-muted">PDF, Word, Excel, PowerPoint o imagen. Hasta 25 MB.</p>
          {fileError ? <p className="mt-1 text-[13px] text-danger">{fileError}</p> : null}
        </div>
        <label className="flex items-center gap-2 text-[14px]">
          <input checked={library} className="size-4 accent-[var(--action)]" onChange={(event) => setLibrary(event.target.checked)} type="checkbox" />
          Publicar en «Documentos institucionales» para alumnos y profesores
        </label>
        {upload.isError ? <InlineAlert>{getApiErrorMessage(upload.error, 'No se pudo subir el archivo.')}</InlineAlert> : null}
      </div>
    </Dialog>
  );
}

export function DocumentsPage() {
  const client = useQueryClient();
  const notify = useToast();
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState<AcademicDocument | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const documents = useQuery({ queryKey: ['documents'], queryFn: listDocuments });
  const remove = useMutation({
    mutationFn: removeDocument,
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['documents'] });
      notify('Documento retirado.');
      setRemoving(null);
    },
  });

  const download = async (id: string) => {
    setDownloadError(null);
    try {
      await downloadDocument(id);
    } catch (error) {
      setDownloadError(getApiErrorMessage(error, 'No se pudo generar el enlace de descarga.'));
    }
  };

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-8">
      <PageHeader
        actions={<Button onClick={() => setUploading(true)}>Subir documento</Button>}
        description="Reglamentos, sílabos, comunicados y otros archivos del club. Solo los marcados como publicados se ven en «Documentos institucionales»."
        title="Gestionar documentos"
      />
      {downloadError ? <div className="mb-4"><InlineAlert>{downloadError}</InlineAlert></div> : null}
      <div className="rounded-lg border border-line bg-surface">
        {documents.isPending ? <TableSkeleton columns={4} /> : documents.isError ? (
          <ErrorState error={documents.error} onRetry={() => void documents.refetch()} />
        ) : documents.data.data.length === 0 ? (
          <EmptyState
            action={<Button onClick={() => setUploading(true)}>Subir documento</Button>}
            description="Sube el reglamento, los sílabos o los comunicados para tenerlos en un solo lugar."
            title="Aún no hay documentos"
          />
        ) : (
          <Table>
            <THead>
              <Th>Documento</Th>
              <Th>Tipo</Th>
              <Th>Subido</Th>
              <Th><span className="sr-only">Acciones</span></Th>
            </THead>
            <tbody>
              {documents.data.data.map((item) => (
                <tr className="border-b border-line last:border-b-0" key={item.id}>
                  <Td>
                    <span className="flex items-start gap-2.5">
                      <FileText aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-muted" />
                      <span>
                        <span className="block font-semibold">{item.titulo || item.nombreOriginal}</span>
                        <span className="block text-[12px] text-ink-muted">{item.titulo ? `${item.nombreOriginal} · ` : ''}{formatSize(item.tamanoBytes)}</span>
                      </span>
                    </span>
                  </Td>
                  <Td>
                    <span className="flex flex-wrap gap-1">
                      <Badge>{documentTypeLabel[item.tipo] ?? item.tipo}</Badge>
                      {item.publicadoBiblioteca ? <Badge tone="success">Publicado</Badge> : null}
                    </span>
                  </Td>
                  <Td className="whitespace-nowrap text-ink-secondary">{dateFormat.format(new Date(item.createdAt)).replace('.', '')}</Td>
                  <Td align="right">
                    <span className="inline-flex gap-2">
                      <Button onClick={() => void download(item.id)} variant="secondary"><Download aria-hidden="true" className="size-4" />Descargar</Button>
                      <Button onClick={() => setRemoving(item)} variant="ghost">Retirar</Button>
                    </span>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>

      {uploading ? <UploadDialog onClose={() => setUploading(false)} /> : null}
      <ConfirmDialog
        busy={remove.isPending}
        confirmLabel="Retirar documento"
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && remove.mutate(removing.id)}
        open={!!removing}
        title="¿Retirar este documento?"
        tone="danger"
      >
        «{removing?.titulo || removing?.nombreOriginal}» dejará de estar disponible para descargar. El registro se conserva por trazabilidad.
        {remove.isError ? <div className="mt-3"><InlineAlert>{getApiErrorMessage(remove.error, 'No se pudo retirar.')}</InlineAlert></div> : null}
      </ConfirmDialog>
    </main>
  );
}
