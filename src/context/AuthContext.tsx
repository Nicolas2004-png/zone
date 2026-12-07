// Sesión del usuario disponible en toda la app.
// Escucha a Supabase: cuando alguien inicia o cierra sesión, todas las pantallas se actualizan.
// El perfil se lee de la tabla "profiles"; mientras llega (o si falla) se usan los datos del registro.
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { profileService } from '@/services/profileService';
import type { Profile } from '@/types';

type AuthCtx = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  /** true mientras se recupera la sesión guardada al abrir la app. */
  initializing: boolean;
  /** Vuelve a leer el perfil de la base de datos (después de editarlo). */
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [dbProfile, setDbProfile] = useState<Profile | null>(null);
  const [initializing, setInitializing] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setInitializing(false));

    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => setSession(newSession));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;

  const refreshProfile = useCallback(async () => {
    if (!userId) return setDbProfile(null);
    setDbProfile(await profileService.getById(userId));
  }, [userId]);

  useEffect(() => {
    let cancelled = false;
    if (!userId) {
      setDbProfile(null);
      return;
    }
    profileService.getById(userId).then((p) => {
      if (!cancelled) setDbProfile(p);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const value = useMemo<AuthCtx>(() => {
    const user = session?.user ?? null;
    return {
      session,
      user,
      profile: dbProfile ?? (user ? profileFromUser(user) : null),
      initializing,
      refreshProfile,
    };
  }, [session, dbProfile, initializing, refreshProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthCtx {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}

/** Respaldo con los datos del registro, mientras se carga el perfil real. */
function profileFromUser(user: User): Profile {
  const meta = user.user_metadata ?? {};
  return {
    id: user.id,
    username: String(meta.username ?? user.email?.split('@')[0] ?? ''),
    display_name: String(meta.display_name ?? ''),
    photo_url: null,
    biography: '',
    is_verified: false,
    is_private: false,
    is_online: true,
    last_seen: null,
    followers_count: 0,
    following_count: 0,
    posts_count: 0,
    created_at: user.created_at,
    updated_at: user.updated_at ?? user.created_at,
  };
}
