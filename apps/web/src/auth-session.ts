export interface AuthSession {
  token(): Promise<string>;
  logout(): Promise<void>;
}

let session: AuthSession | null = null;
export const currentAuthSession = () => session;
export function bindAuthSession(next: AuthSession): () => void {
  session = next;
  return () => { if (session === next) session = null; };
}
export async function authToken(): Promise<string> {
  const current = session;
  if (!current) throw Error('Sign in again to continue.');
  const token = await current.token();
  if (!token || session !== current) throw Error('Your sign-in changed. Try again.');
  return token;
}
export async function authLogout(): Promise<void> {
  const current = session;
  session = null;
  if (current) await current.logout();
}

// Authorise the exact captured token before using a profile-scoped offline queue.
export async function tokenForProfile(profileId: string, token: () => Promise<string>, profile: (jwt: string) => Promise<{ id: string }>): Promise<string> {
  const current = session;
  const jwt = await token();
  if ((await profile(jwt)).id !== profileId || current !== session)
    throw Error('Sign in with the profile that saved this file or report. The local copy was kept.');
  return jwt;
}
