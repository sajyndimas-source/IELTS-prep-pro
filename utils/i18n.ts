import { Language } from '../context/AppContext';

export const tr = (lang: Language, ru: string, kk: string, en: string, de: string): string => {
  const map = { ru, kk, en, de } as const;
  return map[lang] ?? en;
};

export const langName = (lang: Language): string => {
  const map = { ru: 'Russian', kk: 'Kazakh', en: 'English', de: 'German' } as const;
  return map[lang];
};
