import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { tr } from '../utils/i18n';

const Settings: React.FC = () => {
  const { theme, setTheme, language, setLanguage, user, updateEmail, changePassword } = useApp();
  const L = (ru: string, kk: string, en: string, de: string) => tr(language, ru, kk, en, de);
  const [activeTab, setActiveTab] = useState<'security' | 'appearance'>('security');
  const [email, setEmail] = useState(user?.email ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  if (!user) return null;

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <header className="mb-10">
        <h2 className={`text-4xl font-black mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{L('Настройки', 'Баптаулар', 'Settings', 'Einstellungen')}</h2>
        <p className="opacity-50 font-medium">{L('Email и пароль аккаунта', 'Аккаунттың email және құпиясөзi', 'Account email and password', 'E-Mail und Passwort des Kontos')}</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <motion.aside
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className={`lg:col-span-4 p-6 rounded-[2.5rem] border h-fit ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-xl shadow-slate-200/50'}`}
        >
          <h3 className="text-lg font-black mb-5">{L('Настройки', 'Баптаулар', 'Settings', 'Einstellungen')}</h3>
          <div className="space-y-2">
            <button
              onClick={() => setActiveTab('security')}
              className={`w-full text-left px-4 py-3 rounded-2xl font-bold transition-all ${activeTab === 'security' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : theme === 'dark' ? 'hover:bg-slate-800/60 text-slate-200' : 'hover:bg-slate-100 text-slate-900'}`}
            >
              {L('Пароль и безопасность', 'Құпиясөз және қауіпсіздік', 'Password and security', 'Passwort und Sicherheit')}
            </button>
            <button
              onClick={() => setActiveTab('appearance')}
              className={`w-full text-left px-4 py-3 rounded-2xl font-bold transition-all ${activeTab === 'appearance' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : theme === 'dark' ? 'hover:bg-slate-800/60 text-slate-200' : 'hover:bg-slate-100 text-slate-900'}`}
            >
              {L('Тема и языки', 'Тақырып және тілдер', 'Theme and languages', 'Design und Sprachen')}
            </button>
          </div>
        </motion.aside>

        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`lg:col-span-8 p-8 rounded-[2.5rem] border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-xl shadow-slate-200/50'}`}
        >
          {activeTab === 'security' ? (
            <div className="space-y-10">
              <div>
                <h3 className="text-xl font-bold mb-6">Email</h3>
                <label className="block text-xs font-black mb-2 opacity-50 uppercase tracking-widest ml-1">{L('Новый email', 'Жаңа email', 'New email', 'Neue E-Mail')}</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`w-full px-5 py-4 rounded-2xl border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium ${theme === 'dark' ? 'bg-slate-900/50 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                />

                <button
                  onClick={() => {
                    const next = email.trim();
                    if (!next) return;
                    updateEmail(next);
                  }}
                  className="mt-4 w-full bg-blue-600 text-white py-4 rounded-2xl font-black hover:bg-blue-700 shadow-xl shadow-blue-900/20 active:scale-[0.99] transition-all"
                >
                  {L('Сохранить email', 'Email-ді сақтау', 'Save email', 'E-Mail speichern')}
                </button>
              </div>

              <div>
                <h3 className="text-xl font-bold mb-6">{L('Пароль', 'Құпиясөз', 'Password', 'Passwort')}</h3>
                <div className="space-y-5">
                  <div>
                    <label className="block text-xs font-black mb-2 opacity-50 uppercase tracking-widest ml-1">{L('Текущий пароль', 'Ағымдағы құпиясөз', 'Current password', 'Aktuelles Passwort')}</label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className={`w-full px-5 py-4 rounded-2xl border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium ${theme === 'dark' ? 'bg-slate-900/50 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black mb-2 opacity-50 uppercase tracking-widest ml-1">{L('Новый пароль', 'Жаңа құпиясөз', 'New password', 'Neues Passwort')}</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className={`w-full px-5 py-4 rounded-2xl border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium ${theme === 'dark' ? 'bg-slate-900/50 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black mb-2 opacity-50 uppercase tracking-widest ml-1">{L('Повторите новый пароль', 'Жаңа құпиясөзді қайталаңыз', 'Repeat new password', 'Neues Passwort wiederholen')}</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={`w-full px-5 py-4 rounded-2xl border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium ${theme === 'dark' ? 'bg-slate-900/50 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    />
                  </div>

                  <button
                    onClick={() => {
                      if (!newPassword.trim() || newPassword !== confirmPassword) {
                        alert(L('Пароли не совпадают', 'Құпиясөздер сәйкес келмейді', 'Passwords do not match', 'Passwörter stimmen nicht überein'));
                        return;
                      }
                      const ok = changePassword(currentPassword, newPassword);
                      if (!ok) {
                        alert(L('Текущий пароль неверный', 'Ағымдағы құпиясөз қате', 'Current password is incorrect', 'Aktuelles Passwort ist falsch'));
                        return;
                      }
                      setCurrentPassword('');
                      setNewPassword('');
                      setConfirmPassword('');
                      alert(L('Пароль изменён', 'Құпиясөз өзгертілді', 'Password changed', 'Passwort geändert'));
                    }}
                    className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black hover:bg-blue-700 shadow-xl shadow-blue-900/20 active:scale-[0.99] transition-all"
                  >
                    {L('Сменить пароль', 'Құпиясөзді өзгерту', 'Change password', 'Passwort ändern')}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-10">
              <div>
                <h3 className="text-xl font-bold mb-6">{L('Тема', 'Тақырып', 'Theme', 'Design')}</h3>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setTheme('light')}
                    className={`px-4 py-4 rounded-2xl font-black transition-all border ${theme === 'light' ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-900/20' : theme === 'dark' ? 'bg-slate-900/40 text-slate-200 border-slate-700 hover:bg-slate-900/70' : 'bg-slate-50 text-slate-900 border-slate-200 hover:bg-slate-100'}`}
                  >
                    ☀️ Light
                  </button>
                  <button
                    onClick={() => setTheme('dark')}
                    className={`px-4 py-4 rounded-2xl font-black transition-all border ${theme === 'dark' ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-900/20' : theme === 'dark' ? 'bg-slate-900/40 text-slate-200 border-slate-700 hover:bg-slate-900/70' : 'bg-slate-50 text-slate-900 border-slate-200 hover:bg-slate-100'}`}
                  >
                    🌙 Dark
                  </button>
                </div>
              </div>

              <div>
                <h3 className="text-xl font-bold mb-6">{L('Тіл / Язык', 'Тіл / Язык', 'Language', 'Sprache')}</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {([
                    { code: 'ru' as const, label: 'Русский', flag: '🇷🇺' },
                    { code: 'en' as const, label: 'English', flag: '🇬🇧' },
                    { code: 'de' as const, label: 'Deutsch', flag: '🇩🇪' },
                    { code: 'kk' as const, label: 'Қазақша', flag: '🇰🇿' },
                  ]).map((l) => (
                    <button
                      key={l.code}
                      onClick={() => setLanguage(l.code)}
                      className={`px-4 py-4 rounded-2xl font-black transition-all border flex flex-col items-center gap-1 ${language === l.code ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-900/20' : theme === 'dark' ? 'bg-slate-900/40 text-slate-200 border-slate-700 hover:bg-slate-900/70' : 'bg-slate-50 text-slate-900 border-slate-200 hover:bg-slate-100'}`}
                    >
                      <span className="text-2xl">{l.flag}</span>
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
};

export default Settings;
