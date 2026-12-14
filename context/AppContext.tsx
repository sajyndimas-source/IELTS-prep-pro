
import React, { createContext, useContext, useState, useEffect } from 'react';

type Theme = 'light' | 'dark';
export type Language = 'ru' | 'kk' | 'en' | 'de';

interface User {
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
  login: (username: string) => void;
  logout: () => void;
  updateUsername: (username: string) => void;
  updateAvatar: (avatarDataUrl: string) => void;
  updateEmail: (email: string) => void;
  updateBio: (bio: string) => void;
  updateGender: (gender: User['gender']) => void;
  changePassword: (currentPassword: string, newPassword: string) => boolean;
  effectsEnabled: boolean;
  setEffectsEnabled: (enabled: boolean) => void;
  userKey: string;
  buddyId: string;
  setBuddyId: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>(() => (localStorage.getItem('theme') as Theme) || 'dark');
  const [language, setLanguageState] = useState<Language>(() => (localStorage.getItem('lang') as Language) || 'ru');
  const [effectsEnabled, setEffectsEnabledState] = useState<boolean>(() => {
    const saved = localStorage.getItem('effectsEnabled');
    return saved !== null ? JSON.parse(saved) : true;
  });
  const [buddyId, setBuddyIdState] = useState<string>(() => localStorage.getItem('buddyId') || 'goku');
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  const readAuth = (): { email?: string; password?: string } => {
    const saved = localStorage.getItem('auth');
    return saved ? JSON.parse(saved) : {};
  };

  const writeAuth = (auth: { email?: string; password?: string }) => {
    localStorage.setItem('auth', JSON.stringify(auth));
  };

  useEffect(() => {
    localStorage.setItem('theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.body.style.backgroundColor = theme === 'dark' ? '#0f172a' : '#f8fafc';
    document.body.style.color = theme === 'dark' ? '#f8fafc' : '#0f172a';
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('lang', language);
  }, [language]);

  useEffect(() => {
    localStorage.setItem('effectsEnabled', JSON.stringify(effectsEnabled));
  }, [effectsEnabled]);

  useEffect(() => {
    localStorage.setItem('buddyId', buddyId);
  }, [buddyId]);

  const setTheme = (t: Theme) => setThemeState(t);
  const setLanguage = (l: Language) => setLanguageState(l);
  const setEffectsEnabled = (e: boolean) => setEffectsEnabledState(e);

  const login = (username: string) => {
    const auth = readAuth();
    const newUser: User = { username, email: auth.email };
    setUser(newUser);
    localStorage.setItem('user', JSON.stringify(newUser));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  const updateUser = (patch: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      localStorage.setItem('user', JSON.stringify(next));
      return next;
    });
  };

  const updateUsername = (username: string) => updateUser({ username });
  const updateAvatar = (avatarDataUrl: string) => updateUser({ avatarDataUrl });
  const updateBio = (bio: string) => updateUser({ bio });
  const updateGender = (gender: User['gender']) => updateUser({ gender });

  const updateEmail = (email: string) => {
    updateUser({ email });
    const auth = readAuth();
    writeAuth({ ...auth, email });
  };

  const changePassword = (currentPassword: string, newPassword: string) => {
    const auth = readAuth();
    if (auth.password && auth.password !== currentPassword) return false;
    writeAuth({ ...auth, password: newPassword });
    return true;
  };

  const userKey = (user?.email || user?.username || 'guest').toLowerCase().replace(/[^a-z0-9_-]+/g, '_');

  return (
    <AppContext.Provider value={{ 
      theme, setTheme, language, setLanguage, user, login, logout, 
      updateUsername, updateAvatar, updateEmail, updateBio, updateGender, changePassword,
      effectsEnabled, setEffectsEnabled, userKey, buddyId,
      setBuddyId: (id: string) => setBuddyIdState(id)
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
