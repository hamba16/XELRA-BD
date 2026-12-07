import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { configured, supabase } from "./data";
import { bindAuthSession } from "./auth-session";

export const syntheticAuth = import.meta.env.DEV && import.meta.env.VITE_DEV_LOGIN === "true";
export const authConfigured = configured;
export const authEnabled = authConfigured && !syntheticAuth;

interface AuthenticationState {
  isLoading: boolean;
  isAuthenticated: boolean;
  user: User | null;
  error: string;
  requestEmailSignIn(email: string): Promise<void>;
}

const unavailable = async () => {
  throw Error("Authentication is not configured.");
};
const AuthenticationContext = createContext<AuthenticationState>({
  isLoading: false,
  isAuthenticated: false,
  user: null,
  error: "",
  requestEmailSignIn: unavailable,
});

function redirectUrl(): string {
  return window.location.origin + "/";
}

export function AuthenticationProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setLoading] = useState(authEnabled);
  const [error, setError] = useState("");

  useEffect(() => {
    const client = supabase;
    if (!authEnabled || !client) {
      setLoading(false);
      return;
    }

    let active = true;
    let releaseSession: (() => void) | null = null;
    const applySession = (session: Session | null) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setLoading(false);
      setError("");

      releaseSession?.();
      releaseSession = session
        ? bindAuthSession({
            async token() {
              const { data, error: sessionError } = await client.auth.getSession();
              if (sessionError) throw Error(sessionError.message);
              if (data.session?.user.id !== session.user.id)
                throw Error("Your sign-in changed. Try again.");
              return data.session.access_token;
            },
            async logout() {
              const { error: signOutError } = await client.auth.signOut({ scope: "local" });
              if (signOutError) throw Error(signOutError.message);
            },
          })
        : null;
    };

    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      applySession(session);
    });
    void client.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) {
        setError(sessionError.message);
        setLoading(false);
        return;
      }
      applySession(data.session);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
      releaseSession?.();
    };
  }, []);

  async function requestEmailSignIn(email: string) {
    if (!supabase) throw Error("Authentication is not configured.");
    const { error: signInError } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: redirectUrl() },
    });
    if (signInError) throw Error(signInError.message);
  }

  const value = useMemo<AuthenticationState>(() => ({
    isLoading,
    isAuthenticated: user !== null,
    user,
    error,
    requestEmailSignIn,
  }), [error, isLoading, user]);

  return <AuthenticationContext.Provider value={value}>{children}</AuthenticationContext.Provider>;
}

export function useAuthentication(): AuthenticationState {
  return useContext(AuthenticationContext);
}
