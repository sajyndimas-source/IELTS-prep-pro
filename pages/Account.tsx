import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { tr } from '../utils/i18n';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

type ProgressPoint = {
  date: number;
  listening: number;
  reading: number;
  writing: number;
  speaking: number;
};

const generateMockData = (): ProgressPoint[] => {
  const now = new Date();
  const points: ProgressPoint[] = [
    { date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 28).getTime(), listening: 5.5, reading: 6.0, writing: 5.0, speaking: 5.5 },
    { date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 21).getTime(), listening: 6.0, reading: 6.5, writing: 5.5, speaking: 6.0 },
    { date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 14).getTime(), listening: 6.5, reading: 6.5, writing: 6.0, speaking: 6.5 },
    { date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7).getTime(), listening: 7.0, reading: 7.0, writing: 6.5, speaking: 7.0 },
    { date: now.getTime(), listening: 7.5, reading: 7.5, writing: 7.0, speaking: 7.5 },
  ];
  return points.sort((a, b) => a.date - b.date);
};

const Account: React.FC = () => {
  const { theme, language, user, updateUsername, updateAvatar, updateBio, updateGender } = useApp();
  const L = (ru: string, kk: string, en: string, de: string) => tr(language, ru, kk, en, de);
  const [usernameDraft, setUsernameDraft] = useState(user?.username ?? '');
  const [bioDraft, setBioDraft] = useState(user?.bio ?? '');
  const [genderDraft, setGenderDraft] = useState(user?.gender ?? 'prefer_not_to_say');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const mockData = useMemo(() => generateMockData(), []);
  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(({ ru: 'ru-RU', kk: 'kk-KZ', en: 'en-US', de: 'de-DE' } as const)[language], {
        day: 'numeric',
        month: 'short',
      }),
    [language]
  );

  const handleAvatarChange = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') updateAvatar(result);
    };
    reader.readAsDataURL(file);
  };

  if (!user) return null;

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <header className="mb-10">
        <h2 className={`text-4xl font-black mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{L('Редактирование профиля', 'Профильді өңдеу', 'Edit profile', 'Profil bearbeiten')}</h2>
        <p className="opacity-50 font-medium">{L('Редактирование профиля', 'Профильді өңдеу', 'Edit profile', 'Profil bearbeiten')}</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`lg:col-span-4 p-8 rounded-[2.5rem] border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-xl shadow-slate-200/50'}`}
        >
          <h3 className="text-xl font-bold mb-6">Profile</h3>

          <div className="flex items-center gap-5 mb-8">
            <div className="relative">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="group relative w-16 h-16 rounded-full overflow-hidden bg-blue-600 flex items-center justify-center text-white font-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                aria-label={L('Изменить аватар', 'Аватарды өзгерту', 'Change avatar', 'Avatar ändern')}
              >
                {user.avatarDataUrl ? (
                  <img src={user.avatarDataUrl} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xl">{user.username.charAt(0).toUpperCase()}</span>
                )}
                <span className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors" />
                <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="text-2xl">📷</span>
                </span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleAvatarChange(file);
                  e.currentTarget.value = '';
                }}
              />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-1">{L('Никнейм', 'Лақап', 'Nickname', 'Spitzname')}</p>
              <p className={`font-bold truncate ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{user.username}</p>
              {user.email ? <p className="text-xs opacity-60 truncate">{user.email}</p> : <p className="text-xs opacity-40">{L('Email не указан', 'Email көрсетілмеген', 'No email set', 'Keine E-Mail angegeben')}</p>}
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label className="block text-xs font-black mb-2 opacity-50 uppercase tracking-widest ml-1">Username</label>
              <input
                type="text"
                value={usernameDraft}
                onChange={(e) => setUsernameDraft(e.target.value)}
                className={`w-full px-5 py-4 rounded-2xl border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium ${theme === 'dark' ? 'bg-slate-900/50 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
              />
            </div>

            <div>
              <label className="block text-xs font-black mb-2 opacity-50 uppercase tracking-widest ml-1">Bio</label>
              <textarea
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value.slice(0, 150))}
                rows={4}
                className={`w-full px-5 py-4 rounded-2xl border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium resize-none ${theme === 'dark' ? 'bg-slate-900/50 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                placeholder="Bio"
              />
              <p className="mt-2 text-[10px] font-bold opacity-40 text-right">{bioDraft.length}/150</p>
            </div>

            <div>
              <label className="block text-xs font-black mb-2 opacity-50 uppercase tracking-widest ml-1">Gender</label>
              <select
                value={genderDraft}
                onChange={(e) => setGenderDraft(e.target.value as typeof genderDraft)}
                className={`w-full px-5 py-4 rounded-2xl border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium ${theme === 'dark' ? 'bg-slate-900/50 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
              >
                <option value="male">{L('Мужской', 'Ер', 'Male', 'Männlich')}</option>
                <option value="female">{L('Женский', 'Әйел', 'Female', 'Weiblich')}</option>
                <option value="other">{L('Другой', 'Басқа', 'Other', 'Divers')}</option>
                <option value="prefer_not_to_say">{L('Не указывать', 'Көрсетпеймін', 'Prefer not to say', 'Keine Angabe')}</option>
              </select>
              <p className="mt-2 text-[10px] font-bold opacity-40">{L('Это не будет отображаться в публичном профиле.', 'Бұл ашық профильде көрсетілмейді.', "This won't be part of your public profile.", 'Dies erscheint nicht in deinem öffentlichen Profil.')}</p>
            </div>

            <button
              onClick={() => {
                const nextUsername = usernameDraft.trim();
                if (nextUsername) updateUsername(nextUsername);
                updateBio(bioDraft.trim());
                updateGender(genderDraft);
              }}
              className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black hover:bg-blue-700 shadow-xl shadow-blue-900/20 active:scale-[0.99] transition-all"
            >
              {L('Сохранить', 'Сақтау', 'Save', 'Speichern')}
            </button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`lg:col-span-8 p-8 rounded-[2.5rem] border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-xl shadow-slate-200/50'}`}
        >
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-xl font-bold">{L('Прогресс (последний месяц)', 'Прогресс (соңғы ай)', 'Progress (last month)', 'Fortschritt (letzter Monat)')}</h3>
          </div>

          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mockData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'dark' ? '#334155' : '#f1f5f9'} />
                <XAxis
                  dataKey="date"
                  type="number"
                  scale="time"
                  domain={['dataMin', 'dataMax']}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  dy={10}
                  tickFormatter={(value) => dateFormatter.format(new Date(value))}
                />
                <YAxis domain={[4, 9]} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0f172a' : '#fff',
                    borderRadius: '16px',
                    border: 'none',
                    boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
                  }}
                  labelFormatter={(value) => dateFormatter.format(new Date(value))}
                />
                <Line type="monotone" dataKey="listening" stroke="#3b82f6" strokeWidth={4} dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="reading" stroke="#22c55e" strokeWidth={4} dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="writing" stroke="#a855f7" strokeWidth={4} dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="speaking" stroke="#f97316" strokeWidth={4} dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Account;
