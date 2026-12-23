import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient.js';
import { clearUserSessionData } from '../utils/sessionCleanup.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  const loadProfile = useCallback(async (userId, fallbackName) => {
    if (!supabase || !userId) {
      setProfile(null);
      return;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, display_name, investigator_rank, role, created_at')
      .eq('id', userId)
      .maybeSingle();

    if (!error && data) {
      setProfile(data);
      return;
    }

    // Fallback shape if profile row hasn't been created yet
    setProfile({
      id: userId,
      display_name: fallbackName ?? 'Analyst',
      investigator_rank: 'Junior Analyst',
      role: 'investigator',
    });
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return undefined;
    }

    let isMounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!isMounted) return;
        const currentSession = data?.session ?? null;
        setSession(currentSession);
        setUser(currentSession?.user ?? null);

        if (currentSession?.user) {
          const fallbackName =
            currentSession.user.user_metadata?.display_name ??
            currentSession.user.email?.split('@')[0];
          loadProfile(currentSession.user.id, fallbackName);
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) return;
      if (event === 'SIGNED_OUT') {
        clearUserSessionData();
      }
      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (nextSession?.user) {
        const fallbackName =
          nextSession.user.user_metadata?.display_name ?? nextSession.user.email?.split('@')[0];
        loadProfile(nextSession.user.id, fallbackName);
      } else {
        setProfile(null);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(async ({ email, password }) => {
    if (!supabase) {
      return {
        error: new Error(
          'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.',
        ),
      };
    }

    const result = await supabase.auth.signInWithPassword({ email, password });
    return result;
  }, []);

  const signUp = useCallback(async ({ email, password, displayName }) => {
    if (!supabase) {
      return {
        error: new Error(
          'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.',
        ),
      };
    }

    const cleanName = displayName?.trim() || email.split('@')[0];
    const result = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: cleanName,
        },
      },
    });

    // Attempt to initialize profile row immediately if session exists
    if (!result.error && result.data?.user && result.data?.session) {
      await supabase.from('profiles').upsert(
        {
          id: result.data.user.id,
          display_name: cleanName,
          investigator_rank: 'Junior Analyst',
        },
        { onConflict: 'id' },
      );
    }

    return result;
  }, []);

  const resendConfirmationEmail = useCallback(async (email) => {
    if (!supabase) {
      return {
        error: new Error(
          'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.',
        ),
      };
    }

    return supabase.auth.resend({
      type: 'signup',
      email: String(email || '').trim(),
    });
  }, []);

  const signOut = useCallback(async () => {
    clearUserSessionData();
    if (!supabase) return { error: null };
    const result = await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
    return result;
  }, []);

  const value = {
    session,
    user,
    profile,
    loading,
    isAuthenticated: Boolean(user),
    isSupabaseConfigured,
    signIn,
    signUp,
    resendConfirmationEmail,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
