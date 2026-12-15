import type { CountryCode, CountryWorkspace } from "./country";
import { loadCountrySnapshot } from "./country-backend";
import { createClient } from "@supabase/supabase-js";
import { authToken, authLogout, tokenForProfile } from "./auth-session";
import { createFileDelivery } from './file-delivery';
export type Division = "ENG" | "AMG" | "COR";
export interface Profile {
  id: string;
  name: string;
  principal: string;
  permissions: string[];
  divisions: Division[];
  real_person_id?: string;
  impersonation?: {
    active: boolean;
    target_person_id?: string | null;
    target_name?: string | null;
    expires_at?: string | null;
    seconds_remaining?: number;
  };
  can_impersonate?: boolean;
}
export interface RequestRow {
  id: string;
  kind: string;
  division: Division;
  requester: string;
  requester_name: string;
  amount_ugx?: number;
  payload: {
    title: string;
    description?: string;
    starts?: string;
    ends?: string;
  };
  status: string;
  current_step: number;
  steps: number;
  can_decide: boolean;
  waiting_on: string;
  created_at: string;
  orphaned?: boolean;
}
export interface RequestPage {
  items: RequestRow[];
  has_more: boolean;
  offset: number;
}
export interface RequestDetail {
  request: RequestRow & { can_withdraw: boolean };
  steps: {
    number: number;
    type: string;
    permission: string | null;
    status: string;
    decided_by: string | null;
    decided_at: string | null;
    comment: string | null;
  }[];
  timeline: {
    seq: number;
    at: string;
    actor: string;
    action: string;
    step: number | null;
    result: string | null;
    reason: string | null;
  }[];
}
export interface ApprovalAttention {
  orphaned_count: number;
  technical_only: boolean;
}
export interface Project {
  country_code?: CountryCode | null;
  version?: number;
  code: string;
  title: string;
  division: Division;
  budget_ugx: number;
  actual_ugx: number;
  progress: number;
}
export interface DocumentRow {
  external_shared?: boolean;
  audience_version?: number;
  country_code?: CountryCode | null;
  id: string;
  doc_no: string;
  title: string;
  division: Division;
  project: string;
  revision: number;
  status: string;
  can_manage?: boolean;
  can_release?: boolean;
  has_file?: boolean;
  upload_id?: string | null;
  doc_type?: string;
  created_at?: string;
}
export interface RecordRow {
  country_code?: CountryCode | null;
  version?: number;
  id: string;
  module: string;
  title: string;
  division: Division;
  status: string;
  data: { description?: string; asset_class?: string; condition?: string; location?: string; next_survey?: string };
  expires_on?: string;
}
export interface Snapshot {
  country?: CountryWorkspace;
  region?: CountryCode;
  profile: Profile;
  requests: RequestRow[];
  projects: Project[];
  documents: DocumentRow[];
  people: {
    country_code?: CountryCode | null;
    country_version?: number;
    id: string;
    full_name: string;
    principal: string;
    status: string;
  }[];
  records: RecordRow[];
}
export interface Backend {
  readonly localFiles?: boolean;
  load(country?: CountryCode): Promise<Snapshot>;
  rpc(name: string, args: Record<string, unknown>): Promise<unknown>;
  signOut(): Promise<void>;
}
export class ReadOnlyImpersonationError extends Error {
  constructor(message = "Read-only while viewing as another user.") {
    super(message);
    this.name = "ReadOnlyImpersonationError";
  }
}
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const configured = Boolean(url && key && !url.includes("PROJECT_REF"));
const authStorage = typeof window === "undefined" ? undefined : window.sessionStorage;
export const supabase = configured
  ? createClient(url, key, {
      db: { schema: "api" },
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        ...(authStorage ? { storage: authStorage } : {}),
      },
    })
  : null;
const profileImageBucket = "xelra-profile-images";
function profileImagePath(profileId: string): string {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(profileId))
    throw Error("A valid signed-in profile is required for profile images.");
  return `${profileId}/avatar.jpg`;
}
function requireSupabase() {
  if (!supabase) throw Error("Profile image storage is not configured.");
  return supabase;
}
export async function getProfileImageUrl(profileId: string): Promise<string | null> {
  const client = requireSupabase(), path = profileImagePath(profileId);
  const { data: files, error } = await client.storage.from(profileImageBucket).list(profileId, { limit: 1, search: "avatar.jpg" });
  if (error) throw Error(error.message);
  if (!files.some(file => file.name === "avatar.jpg")) return null;
  const { data, error: signedUrlError } = await client.storage.from(profileImageBucket).createSignedUrl(path, 60 * 60 * 24);
  if (signedUrlError) throw Error(signedUrlError.message);
  return data.signedUrl;
}
export async function uploadProfileImage(profileId: string, image: Blob): Promise<string> {
  if (image.type !== "image/jpeg" || image.size === 0 || image.size > 256 * 1024)
    throw Error("Profile photos must be prepared as JPEG images up to 256 KB.");
  const client = requireSupabase(), path = profileImagePath(profileId);
  const { error } = await client.storage.from(profileImageBucket).upload(path, image, {
    cacheControl: "3600", contentType: "image/jpeg", upsert: true,
  });
  if (error) throw Error(error.message);
  const url = await getProfileImageUrl(profileId);
  if (!url) throw Error("The uploaded profile photo could not be verified.");
  return url;
}
export async function removeProfileImage(profileId: string): Promise<void> {
  const client = requireSupabase(), path = profileImagePath(profileId);
  const { error } = await client.storage.from(profileImageBucket).remove([path]);
  if (error) throw Error(error.message);
}
async function checked<T>(result: {
  data: T;
  error: { message: string; code?: string } | null;
}): Promise<NonNullable<T>> {
  if (result.error) {
    if (result.error.code === "42501" &&
      /read-only while viewing as another user/i.test(result.error.message))
      throw new ReadOnlyImpersonationError();
    throw Error(result.error.message);
  }
  if (result.data == null)
    throw Error(
      "Your account has no active XELRA profile. Contact your administrator.",
    );
  return result.data as NonNullable<T>;
}
export const live: Backend = {
  async load(region) {
    const profile = (await checked(await supabase!.rpc("profile"))) as Profile;
    const [requests, snapshot] = await Promise.all([
      supabase!.rpc("inbox"),
      loadCountrySnapshot(
        () => supabase!.rpc("regional_snapshot", { p_country: region ?? null }),
        () => supabase!.rpc("country_workspace"),
        async () => {
          // The pre-country invoker views retain their established RLS and masking.
          const [projects, documents, people, records] = await Promise.all([
            supabase!.from("projects").select("code,title,division,budget_ugx,actual_ugx,progress").order("code").limit(50),
            supabase!.from("documents").select("id,doc_no,title,division,project,revision,status,can_manage,can_release,has_file").order("created_at", { ascending: false }).limit(50),
            supabase!.from("people").select("id,full_name,principal,status").order("full_name").limit(50),
            supabase!.from("records").select("id,module,title,division,status,data,expires_on").order("created_at", { ascending: false }).limit(50),
          ]);
          return { projects: await checked(projects), documents: await checked(documents), people: await checked(people), records: await checked(records) } as Pick<Snapshot, "projects" | "documents" | "people" | "records">;
        }, region,
      ),
    ]);
    return {
      profile, ...snapshot,
      requests: await checked(requests),
    };
  },
  async rpc(name, args) {
    return checked(await supabase!.rpc(name, args));
  },
  async signOut() {
    await authLogout();
  },
};
async function profileToken(profileId: string) {
  return tokenForProfile(profileId, authToken, async jwt => {
    const response = await fetch(`${url}/rest/v1/rpc/profile`, { method: 'POST', headers: {
      apikey: key!, Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json',
      'Content-Profile': 'api', 'Accept-Profile': 'api',
    }, body: '{}', signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw Error('Your profile could not be verified. The local copy was kept.');
    const profile = await response.json() as Profile | null;
    if (!profile?.id) throw Error('Your account has no active XELRA profile.');
    return profile;
  });
}

export async function liveProfileRpc(profileId: string, name: string, args: Record<string, unknown>) {
  if (!['begin_file_upload', 'commit_document_upload', 'sync_field_report'].includes(name)) throw Error('Unknown file operation.');
  // Capture this identity's token rather than letting a later session switch
  // silently submit another profile's locally queued bytes as the new caller.
  const accessToken = await profileToken(profileId);
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, { method: 'POST', headers: {
    apikey: key!, Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json', 'Content-Profile': 'api', 'Accept-Profile': 'api',
  }, body: JSON.stringify(args), signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw Error('The file or report operation was refused. Your access may have changed; the local copy was kept.');
  return response.json() as Promise<unknown>;
}
export function liveFileDelivery(profileId: string) {
  const origin = import.meta.env.VITE_FILES_ORIGIN;
  if (!origin || !supabase) throw Error('Private file delivery is not configured. Your saved files remain on this device.');
  return createFileDelivery({ origin, rpc: (name, args) => liveProfileRpc(profileId, name, args), token: () => profileToken(profileId) });
}
export async function readPrivateFileWithName(id: string, kind: 'document' | 'field' = 'document', signal?: AbortSignal): Promise<{ blob: Blob; name: string }> {
  const origin = import.meta.env.VITE_FILES_ORIGIN;
  if (!origin || !supabase)
    throw Error("Document delivery has not been configured.");
  const token = await authToken();
  const response = await fetch(`${origin}/files/${kind === 'field' ? 'field/' : ''}${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal,
  });
  if (!response.ok)
    throw Error(
      "This file could not be downloaded. Your access may have changed.",
    );
  const disposition = response.headers.get('Content-Disposition') || '';
  let name = '';
  try { name = decodeURIComponent(disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1] || ''); } catch { /* Fall back to a safe reference. */ }
  const blob = await response.blob();
  const extension = ({ 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'text/csv': '.csv' } as Record<string, string>)[blob.type] || '';
  return { blob, name: name.replace(/[\\/\u0000-\u001f\u007f]/g, '_').slice(0, 200) || `xelra-${id}${extension}` };
}
export async function readPrivateFile(id: string, kind: 'document' | 'field' = 'document', signal?: AbortSignal): Promise<Blob> {
  return (await readPrivateFileWithName(id, kind, signal)).blob;
}
export async function downloadFile(id: string, kind: 'document' | 'field' = 'document', filename?: string) {
  const file = await readPrivateFileWithName(id, kind);
  const href = URL.createObjectURL(file.blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = filename || file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
