import type { Backend } from './data';
import { fileDigest, validateFile, type StoredFile } from './local-files';

export interface UploadReceipt { id: string; key: string; sha256: string; name: string; size: number }
export interface UploadContext { purpose: 'document' | 'field'; record: string; project?: string; expected?: string | null }
export interface DeliveryOptions {
  origin: string;
  token: () => Promise<string>;
  rpc: Backend['rpc'];
  fetcher?: typeof fetch;
}
export function createFileDelivery({ origin, token, rpc, fetcher = fetch }: DeliveryOptions) {
  const url = new URL(origin);
  if (url.protocol !== 'https:' || url.origin !== origin) throw Error('The private file service must use an HTTPS origin.');
  return {
    async upload(file: StoredFile, context: UploadContext, signal?: AbortSignal): Promise<UploadReceipt> {
      await validateFile(new File([file.blob], file.name, { type: file.type }));
      if (file.size !== file.blob.size || await fileDigest(file.blob) !== file.sha256) throw Error('The saved file failed its checksum check. Keep the original.');
      const type = file.type || ({ pdf: 'application/pdf', csv: 'text/csv', zip: 'application/zip',
        docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        dwg: 'image/vnd.dwg', dxf: 'image/vnd.dxf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
      } as Record<string, string>)[file.name.split('.').at(-1)!.toLowerCase()];
      const accessToken = await token();
      if (!accessToken) throw Error('Sign in again to send this saved file.');
      await rpc('begin_file_upload', { p_upload: file.id, p_purpose: context.purpose, p_record: context.record,
        p_name: file.name, p_type: type, p_size: file.size, p_sha256: file.sha256,
        p_project: context.project || null, p_expected: context.expected || null });
      const response = await fetcher(`${origin}/uploads/${encodeURIComponent(file.id)}`, {
        method: 'PUT', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': type },
        body: file.blob, cache: 'no-store', signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(120000)]) : AbortSignal.timeout(120000),
      });
      if (!response.ok) throw Error(response.status === 403
        ? 'Your access or document changed. Reload before retrying. The file remains saved on this device.'
        : 'File delivery was not confirmed. The file remains saved on this device; retry when connected.');
      const receipt = await response.json() as UploadReceipt;
      if (receipt.id !== file.id || receipt.sha256 !== file.sha256 || receipt.size !== file.size || receipt.name !== file.name
        || typeof receipt.key !== 'string' || !receipt.key.startsWith(context.purpose === 'field' ? 'photos/' : 'documents/'))
        throw Error('The file service returned a different receipt. The local file was kept.');
      if (context.purpose === 'document') {
        const result = await rpc('commit_document_upload', { p_upload: receipt.id });
        if (result !== 'attached') throw Error('The document attachment was not confirmed. Retry the saved upload.');
      }
      return receipt;
    },
  };
}
