import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User, Session, AuthError } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signUp: (email: string, password: string) => Promise<{ error: AuthError | null; user: User | null }>;
  signOut: () => Promise<{ error: AuthError | null }>;
  refreshSavedToolsCount: () => Promise<number>;
  savedCount: number;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [savedCount, setSavedCount] = useState(0);

  // Sync saved tools count from Supabase (or localStorage fallback)
  const refreshSavedToolsCount = async (): Promise<number> => {
    try {
      if (user) {
        const { count, error } = await supabase
          .from('user_saved_tools')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id);

        if (!error && count !== null) {
          setSavedCount(count);
          return count;
        }
      }

      // Fallback to localStorage
      const local = localStorage.getItem('ai_marketplace_saved_tools');
      const count = local ? JSON.parse(local).length : 0;
      setSavedCount(count);
      return count;
    } catch {
      return 0;
    }
  };

  // Migrate any localStorage saved tools to Supabase upon login
  const migrateLocalSavesToSupabase = async (userId: string) => {
    try {
      const localRaw = localStorage.getItem('ai_marketplace_saved_tools');
      if (!localRaw) return;

      const localIds: string[] = JSON.parse(localRaw);
      if (!Array.isArray(localIds) || localIds.length === 0) return;

      // Filter valid numeric IDs or string IDs
      const inserts = localIds
        .map(id => {
          const numId = Number(id);
          return isNaN(numId) ? null : { user_id: userId, tool_id: numId };
        })
        .filter((row): row is { user_id: string; tool_id: number } => row !== null);

      if (inserts.length > 0) {
        await supabase
          .from('user_saved_tools')
          .upsert(inserts, { onConflict: 'user_id,tool_id', ignoreDuplicates: true });
      }

      // Clear migrated localStorage items to avoid duplicate state
      localStorage.removeItem('ai_marketplace_saved_tools');
      window.dispatchEvent(new Event('storage'));
    } catch (err) {
      console.error('Error syncing local saved tools:', err);
    }
  };

  useEffect(() => {
    let mounted = true;

    async function initAuth() {
      try {
        const { data: { session: currentSession } } = await supabase.auth.getSession();
        if (mounted) {
          setSession(currentSession);
          setUser(currentSession?.user ?? null);
          if (currentSession?.user) {
            migrateLocalSavesToSupabase(currentSession.user.id);
          }
        }
      } catch (err) {
        console.error('Error initializing auth session:', err);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      setUser(newSession?.user ?? null);
      setLoading(false);

      if (newSession?.user) {
        await migrateLocalSavesToSupabase(newSession.user.id);
        refreshSavedToolsCount();
      } else {
        refreshSavedToolsCount();
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!loading) {
      refreshSavedToolsCount();
    }
  }, [user, loading]);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });
    return { error };
  };

  const signUp = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password
    });
    return { error, user: data.user };
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setSavedCount(0);
    return { error };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        signIn,
        signUp,
        signOut,
        refreshSavedToolsCount,
        savedCount
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
