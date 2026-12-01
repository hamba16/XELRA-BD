import { allowedOrigin } from './origins.mjs';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const maximum = 20 * 1024 * 1024;
const types = {
  pdf: ['application/pdf'], docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'], pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  dwg: ['image/vnd.dwg', 'application/acad'], dxf: ['image/vnd.dxf', 'application/dxf', 'text/plain'],
  jpg: ['image/jpeg'], jpeg: ['image/jpeg'], png: ['image/png'], webp: ['image/webp'],
  csv: ['text/csv', 'application/vnd.ms-excel', 'text/plain'], zip: ['application/zip', 'application/x-zip-compressed'],
};
export function safeObjectKey(key, purpose) {
  return typeof key === 'string' && key.length <= 500 && key.startsWith(purpose === 'field' ? 'photos/' : 'documents/')
    && !/[\\\x00-\x20\x7f%?#]/.test(key) && !key.split('/').some(part => !part || part === '.' || part === '..');
}
export async function userRpc(env, jwt, name, args, fetcher = fetch) {
  return fetcher(`${env.SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST', headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, authorization: jwt,
      'Content-Type': 'application/json', 'Content-Profile': 'api', 'Accept-Profile': 'api' },
    body: JSON.stringify(args), signal: AbortSignal.timeout(15000),
  });
}
export async function boundedBytes(stream, expected) {
  if (!stream) throw Error('The file has no data.');
  const reader = stream.getReader(), chunks = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > expected || total > maximum) { await reader.cancel(); throw Error('The file exceeds its reserved size.'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  if (total !== expected) throw Error('The file size does not match its reservation.');
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.byteLength; }
  return result;
}
export async function digest(bytes) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(n => n.toString(16).padStart(2, '0')).join('');
}
export function validSignature(name, bytes) {
  const ext = name.split('.').at(-1).toLowerCase(), head = new TextDecoder().decode(bytes.subarray(0, 12));
  if (ext === 'pdf') return head.startsWith('%PDF-');
  if (['docx', 'xlsx', 'pptx', 'zip'].includes(ext)) return bytes[0] === 80 && bytes[1] === 75 && [3, 5, 7].includes(bytes[2]) && [4, 6, 8].includes(bytes[3]);
  if (['jpg', 'jpeg'].includes(ext)) return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (ext === 'png') return [137, 80, 78, 71, 13, 10, 26, 10].every((n, i) => bytes[i] === n);
  if (ext === 'webp') return head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP';
  if (ext === 'dwg') return /^AC10\d{2}/.test(head);
  // DXF/CSV are downloadable data; no parsing, inline rendering or execution.
  return ['dxf', 'csv'].includes(ext) && !bytes.subarray(0, 512).includes(0);
}
function validTarget(t, id) {
  const ext = typeof t?.name === 'string' ? t.name.split('.').at(-1).toLowerCase() : '';
  return t?.id === id && ['document', 'field'].includes(t.purpose) && safeObjectKey(t.key, t.purpose)
    && t.name.length <= 200 && !/[\\/\x00-\x1f\x7f]/.test(t.name) && types[ext]?.includes(t.type)
    && Number.isSafeInteger(t.size) && t.size > 0 && t.size <= maximum && /^[0-9a-f]{64}$/.test(t.sha256)
    && (t.purpose !== 'field' || (t.type === 'image/jpeg' && t.size <= 450 * 1024));
}
export async function uploadFile(req, env, fetcher = fetch) {
  const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin' };
  const origin = req.headers.get('origin');
  if (!allowedOrigin(origin, env)) return new Response('Origin not allowed', { status: 403, headers });
  headers['Access-Control-Allow-Origin'] = origin;
  const id = new URL(req.url).pathname.slice('/uploads/'.length);
  if (!uuid.test(id)) return new Response('Not found', { status: 404, headers });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...headers,
    'Access-Control-Allow-Methods': 'PUT', 'Access-Control-Allow-Headers': 'Authorization, Content-Type' } });
  if (req.method !== 'PUT') return new Response('Method not allowed', { status: 405, headers });
  const jwt = req.headers.get('authorization');
  if (!jwt?.startsWith('Bearer ') || jwt.length <= 7) return new Response('Sign in first', { status: 401, headers });
  if (!env.DOCS || !env.SUPABASE_SECRET_KEY) return new Response('File upload is not configured.', { status: 503, headers });
  try {
    const authorised = await userRpc(env, jwt, 'file_upload_target', { p_upload: id }, fetcher);
    if (!authorised.ok) return new Response('This upload is no longer authorised.', { status: authorised.status >= 500 ? 503 : 403, headers });
    const target = await authorised.json();
    if (!validTarget(target, id)) return new Response('Invalid upload reservation.', { status: 403, headers });
    const length = req.headers.get('content-length');
    if ((length !== null && (!/^\d+$/.test(length) || Number(length) !== target.size)) || req.headers.get('content-type') !== target.type)
      return new Response('File size or type does not match the reservation.', { status: 400, headers });
    let bytes;
    try { bytes = await boundedBytes(req.body, target.size); }
    catch { return new Response('File size does not match the reservation.', { status: 400, headers }); }
    if (!validSignature(target.name, bytes) || await digest(bytes) !== target.sha256)
      return new Response('The file signature or checksum is invalid.', { status: 422, headers });
    // Immutable key: simultaneous retries cannot replace previously stored bytes.
    await env.DOCS.put(target.key, bytes, {
      onlyIf: { etagDoesNotMatch: '*' }, sha256: target.sha256,
      httpMetadata: { contentType: target.type, contentDisposition: 'attachment', cacheControl: 'no-store' },
      customMetadata: { upload: id, sha256: target.sha256 },
    });
    const saved = await env.DOCS.get(target.key);
    if (!saved || saved.size !== target.size || saved.customMetadata?.upload !== id || saved.customMetadata?.sha256 !== target.sha256
        || await digest(await boundedBytes(saved.body, target.size)) !== target.sha256)
      return new Response('Stored file verification failed. Keep the original and retry.', { status: 503, headers });
    // Recheck caller access after storage IO, then attest bytes with the private
    // credential. That credential never decides document or project access.
    const current = await userRpc(env, jwt, 'file_upload_target', { p_upload: id }, fetcher);
    if (!current.ok) return new Response('Your access or document changed. Reload before retrying.', { status: 403, headers });
    const verified = await fetcher(`${env.SUPABASE_URL}/rest/v1/rpc/verify_file_upload`, {
      method: 'POST', headers: { apikey: env.SUPABASE_SECRET_KEY, 'Content-Type': 'application/json', 'Content-Profile': 'api', 'Accept-Profile': 'api' },
      body: JSON.stringify({ p_upload: id, p_sha256: target.sha256, p_size: target.size }), signal: AbortSignal.timeout(15000),
    });
    if (!verified.ok || await verified.json() !== true) return new Response('File verification could not be recorded. Keep the original and retry.', { status: 503, headers });
    return Response.json({ id, key: target.key, sha256: target.sha256, name: target.name, size: target.size }, { headers });
  } catch {
    return new Response('File service unavailable. Keep the original and retry.', { status: 503, headers });
  }
}
