import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../services/supabaseClient';
import type { Session, User as SupaUser } from '@supabase/supabase-js';

type Theme = 'light' | 'dark';
export type Language = 'ru' | 'kk' | 'en' | 'de';

interface User {
  id: string;
  username: string;
  email?: string;
  avatarDataUrl?: string;
  bio?: string;
  gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say';
}

interface AppContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  user: User | null;
  authReady: boolean;
  login: (email: string, password: string) => Promise<string | null>;
  register: (email: string, password: string, username: string) => Promise<string | null>;
  logout: () => void;
  updateUsername: (username: string) => void;
  updateAvatar: (avatarDataUrl: string) => void;
  updateEmail: (email: string) => void;
  updateBio: (bio: string) => void;
  updateGender: (gender: User['gender']) => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
  effectsEnabled: boolean;
  setEffectsEnabled: (enabled: boolean) => void;
  userKey: string;
  syncProgress: () => Promise<void>;
  buddyId: string;
  setBuddyId: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const PROGRESS_KEYS = ['diagnosticResult', 'unknownVocab', 'examResults'];

const mapProfile = (u: SupaUser, profile: any): User => ({
  id: u.id,
  username: profile?.username || u.user_metadata?.username || u.email?.split('@')[0] || 'user',
  email: profile?.email || u.email,
  avatarDataUrl: profile?.avatar_url || undefined,
  bio: profile?.bio || undefined,
  gender: profile?.gender || undefined,
});

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>(() => (localStorage.getItem('theme') as Theme) || 'dark');
  const [language, setLanguageState] = useState<Language>(() => (localStorage.getItem('lang') as Language) || 'ru');
  const [effectsEnabled, setEffectsEnabledState] = useState<boolean>(() => {
    const saved = localStorage.getItem('effectsEnabled');
    return saved !== null ? JSON.parse(saved) : true;
  });
  const [buddyId, setBuddyIdState] = useState<string>(() => localStorage.getItem('buddyId') || 'goku');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);

  const setTheme = (t: Theme) => setThemeState(t);
  const setLanguage = (l: Language) => setLanguageState(l);
  const setEffectsEnabled = (e: boolean) => setEffectsEnabledState(e);

  const loadProfile = useCallback(async (s: Session | null) => {
    if (!s?.user) { setUser(null); return; }
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', s.user.id)
      .maybeSingle();
    setUser(mapProfile(s.user, profile));
  }, []);

  // One-time cleanup of legacy fake-auth keys so old shared progress never leaks into real accounts.
  useEffect(() => {
    ['user', 'auth', 'diagnosticResult', 'unknownVocab', 'examResults'].forEach(k => localStorage.removeItem(k));
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      loadProfile(data.session);
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      loadProfile(s);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  const userKey = user?.id || 'guest';

  const syncProgress = useCallback(async () => {
    if (!user) return;
    const data: Record<string, string | null> = {};
    for (const k of PROGRESS_KEYS) {
      data[k] = localStorage.getItem(`${k}_${userKey}`);
    }
    await supabase.from('user_progress').upsert(
      { user_id: user.id, data, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    );
  }, [user, userKey]);

  const loadProgress = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase.from('user_progress').select('data').eq('user_id', user.id).maybeSingle();
    const cloudData = data?.data || {};
    const hasCloudData = Object.values(cloudData).some(v => v);
    for (const k of PROGRESS_KEYS) {
      const v = cloudData[k];
      if (v) {
        localStorage.setItem(`${k}_${userKey}`, v);
      } else if (!hasCloudData) {
        // Cloud is source of truth: no cloud data means fresh account -> wipe stale local leftovers.
        localStorage.removeItem(`${k}_${userKey}`);
      }
    }
  }, [user, userKey]);

  // Sync progress to cloud on login and periodically.
  useEffect(() => {
    if (!user) return;
    loadProgress();
    const t = setInterval(syncProgress, 60_000);
    const onHide = () => { if (document.visibilityState === 'hidden') syncProgress(); };
    window.addEventListener('beforeunload', syncProgress);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      clearInterval(t);
      window.removeEventListener('beforeunload', syncProgress);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [user, userKey, loadProgress, syncProgress]);

  const login = async (email: string, password: string): Promise<string | null> => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return error ? error.message : null;
  };

  const register = async (email: string, password: string, username: string): Promise<string | null> => {
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { username: username.trim() || undefined } },
    });
    return error ? error.message : null;
  };

  const logout = async () => {
    await syncProgress().catch(() => {});
    await supabase.auth.signOut();
  };

  const updateProfile = (patch: Record<string, unknown>) => {
    if (!user) return;
    supabase.from('profiles').update(patch).eq('id', user.id).then(() => {});
    setUser(prev => prev ? { ...prev, ...patch } as User : prev);
  };

  const updateUsername = (username: string) => updateProfile({ username });
  const updateAvatar = (avatarDataUrl: string) => updateProfile({ avatar_url: avatarDataUrl });
  const updateBio = (bio: string) => updateProfile({ bio });
  const updateGender = (gender: User['gender']) => updateProfile({ gender });

  const updateEmail = (email: string) => {
    if (!email.trim()) return;
    supabase.auth.updateUser({ email: email.trim() }).then(() => {});
    updateProfile({ email: email.trim() });
  };

  const changePassword = async (_currentPassword: string, newPassword: string): Promise<boolean> => {
    if (!newPassword.trim()) return false;
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return !error;
  };

  return (
    <AppContext.Provider value={{
      theme, setTheme, language, setLanguage, user, authReady, login, register, logout,
      updateUsername, updateAvatar, updateEmail, updateBio, updateGender, changePassword,
      effectsEnabled, setEffectsEnabled, userKey, syncProgress,
      buddyId, setBuddyId: (id: string) => setBuddyIdState(id)
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
