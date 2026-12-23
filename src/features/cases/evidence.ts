import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/client';

/** Mirrors the backend's trust/case-evidence.ts: snake_case, like the case itself. */
export interface EvidenceFile {
  id: number;
  case_id: number;
  caption: string | null;
  file_name: string;
  content_type: 'image/jpeg' | 'image/png' | 'application/pdf';
  size_bytes: number;
  sha256: string;
  uploaded_by: number;
  created_at: string;
}

export const EVIDENCE_TYPES = ['image/jpeg', 'image/png', 'application/pdf'] as const;
export const MAX_EVIDENCE_BYTES = 2 * 1024 * 1024;
export const MAX_EVIDENCE_PER_CASE = 10;
export const MAX_CAPTION = 300;

/** Files come through this app's gateway, which adds the login. */
export const evidenceFileUrl = (caseId: number, evidenceId: number) => `/api/v1/cases/${caseId}/evidence/${evidenceId}/file`;
/** Support and Admin: the whole case as one PDF. Every export is written to the audit log. */
export const evidencePackUrl = (caseId: number) => `/api/v1/cases/${caseId}/evidence-pack`;

const evidenceKey = (caseId: number) => ['cases', caseId, 'evidence'] as const;

export function useCaseEvidence(caseId: number) {
  return useQuery({ queryKey: evidenceKey(caseId), queryFn: () => api.get<EvidenceFile[]>(`/cases/${caseId}/evidence`) });
}

export function useAddEvidence(caseId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, caption }: { file: File; caption: string }) => {
      const form = new FormData();
      form.append('file', await fitPhoto(file));
      if (caption.trim()) form.append('caption', caption.trim());
      return api.post<EvidenceFile>(`/cases/${caseId}/evidence`, form);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: evidenceKey(caseId) }),
  });
}

/** What is wrong with a chosen file, before it is sent. The API checks the content itself again. */
export function fileProblem(file: Pick<File, 'type' | 'size'>): string | null {
  // Some phones give no type; the API looks at the content.
  if (file.type && !(EVIDENCE_TYPES as readonly string[]).includes(file.type)) return 'Choose a JPEG, a PNG or a PDF.';
  if (file.size > MAX_EVIDENCE_BYTES && !file.type.startsWith('image/')) return 'This file is larger than 2 MB.';
  return null;
}

/**
 * Phone photos are often larger than the 2 MB the API takes, so a larger one is sent as a smaller
 * JPEG. 2400 pixels are plenty to read a receipt. A photo the browser cannot read goes as it is.
 */
export async function fitPhoto(file: File): Promise<File> {
  if (file.size <= MAX_EVIDENCE_BYTES || !file.type.startsWith('image/')) return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const canvas = document.createElement('canvas');
  for (const edge of [2400, 1600, 1000]) {
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (blob && blob.size <= MAX_EVIDENCE_BYTES) {
      return new File([blob], file.name.replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg' });
    }
  }
  return file;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
