import { Auth0Provider, useAuth0 } from '@auth0/auth0-react';
import { useLayoutEffect, type ReactNode } from 'react';
import { bindAuthSession } from './auth-session';

const preview = __XELRA_VERCEL_ENV__ === 'preview';
export const syntheticAuth = (import.meta.env.DEV || preview) && import.meta.env.VITE_DEV_LOGIN === 'true';
const domain = preview ? import.meta.env.VITE_PREVIEW_AUTH0_DOMAIN : import.meta.env.VITE_AUTH0_DOMAIN;
const clientId = preview ? import.meta.env.VITE_PREVIEW_AUTH0_CLIENT_ID : import.meta.env.VITE_AUTH0_CLIENT_ID;
export const authConfigured = Boolean(domain && clientId && /^[a-z0-9][a-z0-9.-]+[a-z0-9]$/i.test(domain));
export const authEnabled = authConfigured && !syntheticAuth;

function SessionBridge({ children }: { children: ReactNode }) {
  const { getAccessTokenSilently, getIdTokenClaims, logout, isAuthenticated, user } = useAuth0();
  useLayoutEffect(() => {
    if (!isAuthenticated) return;
    return bindAuthSession({
      async token() {
        // Renew through the SDK before reading the ID token used by Supabase.
        await getAccessTokenSilently();
        const claims = await getIdTokenClaims();
        if (!claims?.__raw || claims.role !== 'authenticated')
          throw Error('Your sign-in is missing workspace access. Contact your administrator.');
        return claims.__raw;
      },
      logout: () => logout({ logoutParams: { returnTo: window.location.origin + '/' } }),
    });
  }, [getAccessTokenSilently, getIdTokenClaims, logout, isAuthenticated, user?.sub]);
  return children;
}

export function AuthenticationProvider({ children }: { children: ReactNode }) {
  if (!authEnabled) return children;
  return <Auth0Provider domain={domain!} clientId={clientId!}
    cacheLocation="memory"
    authorizationParams={{ redirect_uri: window.location.origin + '/', scope: 'openid profile email' }}
    onRedirectCallback={(appState) => {
      const returnTo = appState?.returnTo;
      window.history.replaceState(
        {},
        '',
        typeof returnTo === 'string' && returnTo.startsWith('/') && !returnTo.startsWith('//')
          ? returnTo
          : '/inbox',
      );
      window.dispatchEvent(new PopStateEvent('popstate'));
    }}>
    <SessionBridge>{children}</SessionBridge>
  </Auth0Provider>;
}
