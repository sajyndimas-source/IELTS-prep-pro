
import React, { useState } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import Snowflakes from './Snowflakes';
import IELTSBuddy from './IELTSBuddy';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { theme, language, user, logout, setTheme } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const closeUserMenu = () => setShowUserMenu(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    setShowUserMenu(false);
    navigate('/auth');
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const L = (ru: string, kk: string, en: string, de: string) => ({ ru, kk, en, de })[language];

  const mainLinks = [
    { name: L('Главная', 'Басты бет', 'Home', 'Startseite'), path: '/', icon: '🏠' },
    { name: L('Подготовка', 'Дайындық', 'Prep', 'Vorbereitung'), path: '/practice-hub', icon: '🎯' },
    { name: L('Диагностика', 'Диагностика', 'Diagnostic', 'Diagnose'), path: '/diagnostic', icon: '🧪' },
    { name: L('Прогресс', 'Прогресс', 'Progress', 'Fortschritt'), path: '/progress', icon: '📈' },
  ];

  const practiceLinks = [
    { name: 'Speaking Lab', path: '/speaking', icon: '🎙️' },
    { name: 'Writing Coach', path: '/writing', icon: '🖋️' },
    { name: 'Reading', path: '/practice/reading', icon: '📖' },
    { name: 'Listening', path: '/practice/listening', icon: '🎧' },
    { name: L('Грамматика', 'Грамматика', 'Grammar', 'Grammatik'), path: '/grammar-vocab', icon: '📘' },
  ];

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300 ${theme === 'dark' ? 'bg-[#0f172a] text-slate-200' : 'bg-gradient-to-br from-blue-50 via-white to-purple-50 text-slate-900'}`}>
      <Snowflakes />
      <IELTSBuddy />

      <header className={`fixed top-0 w-full z-[100] backdrop-blur-md border-b transition-colors duration-300 ${theme === 'dark' ? 'bg-[#0f172a]/95 border-slate-800' : 'bg-white/90 border-blue-100 shadow-lg'}`}>
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 md:h-20 flex items-center justify-between">
          <div className="flex items-center gap-2 md:gap-4">
            <button 
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-blue-500 hover:bg-blue-500/10 rounded-lg transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6h16M4 12h16m-7 6h7"></path></svg>
            </button>
            <Link to="/" className="flex items-center gap-2 group">
              <div className="text-blue-400 relative">
                <span className="absolute -top-3 -left-2 text-lg rotate-[-20deg] group-hover:rotate-0 transition-transform">🎅</span>
                <svg className="w-6 h-6 md:w-8 md:h-8" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2L15 8L21 9L16.5 14L18 20L12 17L6 20L7.5 14L3 9L9 8L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <h1 className={`text-lg md:text-xl font-bold tracking-tight transition-colors hidden sm:block ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>IELTS AI Prep</h1>
            </Link>
          </div>

          <nav className="hidden lg:flex justify-center items-center gap-2">
            {mainLinks.map((link) => (
              <Link 
                key={link.path}
                to={link.path} 
                className={`text-sm font-bold transition-all px-4 py-2 rounded-xl whitespace-nowrap ${
                  location.pathname === link.path ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'opacity-60 hover:opacity-100 hover:bg-slate-500/5'
                }`}
              >
                {link.name}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2 md:gap-4">
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-xl border transition-all ${
                theme === 'dark' 
                  ? 'bg-slate-800/50 border-slate-700 hover:border-blue-500/50 text-yellow-400' 
                  : 'bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200 hover:border-blue-400 shadow-md text-blue-600'
              }`}
              title={L('Светлая тема', 'Ашық тақырып', 'Light theme', 'Helles Design') + ' / ' + L('Темная тема', 'Қараңғы тақырып', 'Dark theme', 'Dunkles Design')}
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>

            {user ? (
              <div className="relative">
                <button 
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className={`flex items-center gap-3 px-3 py-1.5 rounded-2xl border transition-all ${theme === 'dark' ? 'bg-slate-800/50 border-slate-700 hover:border-blue-500/50' : 'bg-white border-slate-200 hover:border-blue-300 shadow-sm'}`}
                >
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-blue-600 flex items-center justify-center text-white text-xs font-black">
                    {user.avatarDataUrl ? (
                      <img src={user.avatarDataUrl} alt="avatar" className="w-full h-full object-cover" />
                    ) : (
                      user.username.charAt(0).toUpperCase()
                    )}
                  </div>
                  <span className="text-xs font-bold hidden sm:block">{user.username}</span>
                  <span className={`text-[10px] transition-transform ${showUserMenu ? 'rotate-180' : ''}`}>▼</span>
                </button>
                
                <AnimatePresence>
                  {showUserMenu && (
                    <>
                      <div className="fixed inset-0 z-[110]" onClick={() => setShowUserMenu(false)} />
                      <motion.div 
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className={`absolute top-full mt-2 right-0 w-48 p-2 rounded-2xl border shadow-2xl z-[120] ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}
                      >
                        <Link
                          to="/account"
                          onClick={closeUserMenu}
                          className={`w-full text-left p-3 rounded-xl hover:bg-slate-500/10 transition-colors font-bold text-sm flex items-center gap-2 ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}
                        >
                          <span>👤</span> {L('Личный кабинет', 'Жеке кабинет', 'Account', 'Konto')}
                        </Link>
                        <Link
                          to="/settings"
                          onClick={closeUserMenu}
                          className={`w-full text-left p-3 rounded-xl hover:bg-slate-500/10 transition-colors font-bold text-sm flex items-center gap-2 ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}
                        >
                          <span>⚙️</span> {L('Настройки', 'Баптаулар', 'Settings', 'Einstellungen')}
                        </Link>
                        <div className="my-2 h-px bg-slate-500/10" />
                        <button 
                          onClick={handleLogout}
                          className="w-full text-left p-3 rounded-xl text-red-500 hover:bg-red-500/10 transition-colors font-bold text-sm flex items-center gap-2"
                        >
                          <span>🚪</span> {L('Выйти', 'Шығу', 'Log out', 'Abmelden')}
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link to="/auth" className="bg-blue-600 text-white px-4 md:px-6 py-2 rounded-xl text-xs md:text-sm font-bold shadow-lg shadow-blue-900/20 whitespace-nowrap">{L('Войти', 'Кіру', 'Log in', 'Anmelden')}</Link>
            )}
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-black/95 backdrop-blur-md z-[500] lg:hidden"
              />
              <motion.div 
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
                className={`fixed top-0 left-0 bottom-0 w-[85%] max-w-sm z-[999] p-0 flex flex-col shadow-[25px_0_50px_rgba(0,0,0,0.8)] lg:hidden ${theme === 'dark' ? 'bg-[#0f172a]' : 'bg-white'}`}
              >
                <div className="p-6 flex justify-between items-center border-b border-slate-500/10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-xl">
                       <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 2L15 8L21 9L16.5 14L18 20L12 17L6 20L7.5 14L3 9L9 8L12 2Z"/></svg>
                    </div>
                    <span className={`font-black text-xl tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>IELTS AI Prep</span>
                  </div>
                  <button onClick={() => setMobileMenuOpen(false)} className={`w-10 h-10 flex items-center justify-center rounded-xl text-xl font-bold ${theme === 'dark' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-900'}`}>✕</button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-8">
                  <section>
                    <p className="px-4 text-[10px] font-black uppercase tracking-[0.2em] opacity-40 mb-3">{L('МЕНЮ', 'МӘЗІР', 'MENU', 'MENÜ')}</p>
                    <div className="space-y-1">
                      {mainLinks.map((link) => (
                        <Link 
                          key={link.path}
                          to={link.path} 
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-4 text-base font-bold p-4 rounded-2xl transition-all border ${
                            location.pathname === link.path 
                              ? 'bg-blue-600 text-white border-blue-500 shadow-lg' 
                              : theme === 'dark' 
                                ? 'bg-slate-800/40 border-transparent text-slate-300 hover:bg-slate-800' 
                                : 'bg-slate-50 border-transparent text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span className="text-xl">{link.icon}</span>
                          {link.name}
                        </Link>
                      ))}
                    </div>
                  </section>

                  <section>
                    <p className="px-4 text-[10px] font-black uppercase tracking-[0.2em] opacity-40 mb-3">{L('ПРАКТИКА', 'ТӘЖІРИБЕ', 'PRACTICE', 'ÜBUNGEN')}</p>
                    <div className="space-y-1">
                      {practiceLinks.map((link) => (
                        <Link 
                          key={link.path}
                          to={link.path} 
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-4 text-base font-bold p-4 rounded-2xl transition-all border ${
                            location.pathname === link.path 
                              ? 'bg-blue-600 text-white border-blue-500 shadow-lg' 
                              : theme === 'dark' 
                                ? 'bg-slate-800/40 border-transparent text-slate-300 hover:bg-slate-800' 
                                : 'bg-slate-50 border-transparent text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span className="text-xl">{link.icon}</span>
                          {link.name}
                        </Link>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="p-6 border-t border-slate-500/10 mt-auto">
                   {user ? (
                     <div className="space-y-4">
                        <div className={`p-4 rounded-2xl flex items-center gap-4 border ${theme === 'dark' ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200 shadow-sm'}`}> 
                           <div className="w-10 h-10 bg-blue-600 rounded-full overflow-hidden flex items-center justify-center text-white font-black">
                             {user.avatarDataUrl ? (
                               <img src={user.avatarDataUrl} alt="avatar" className="w-full h-full object-cover" />
                             ) : (
                               user.username.charAt(0).toUpperCase()
                             )}
                           </div>
                           <div className="min-w-0">
                              <p className="text-[10px] font-black uppercase tracking-widest opacity-40">{L('Профиль', 'Профиль', 'Profile', 'Profil')}</p>
                              <p className={`font-bold truncate ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{user.username}</p>
                           </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <Link
                            to="/account"
                            onClick={() => setMobileMenuOpen(false)}
                            className={`p-4 rounded-xl font-black text-center border-2 transition-all uppercase tracking-widest text-[10px] ${theme === 'dark' ? 'border-slate-700/60 text-slate-200 hover:bg-slate-800' : 'border-slate-200 text-slate-800 hover:bg-slate-100'}`}
                          >
                            {L('Кабинет', 'Кабинет', 'Account', 'Konto')}
                          </Link>
                          <Link
                            to="/settings"
                            onClick={() => setMobileMenuOpen(false)}
                            className={`p-4 rounded-xl font-black text-center border-2 transition-all uppercase tracking-widest text-[10px] ${theme === 'dark' ? 'border-slate-700/60 text-slate-200 hover:bg-slate-800' : 'border-slate-200 text-slate-800 hover:bg-slate-100'}`}
                          >
                            {L('Настройки', 'Баптаулар', 'Settings', 'Einstellungen')}
                          </Link>
                        </div>
                        <button 
                          onClick={handleLogout} 
                          className="w-full p-4 rounded-xl text-red-500 font-black text-center border-2 border-red-500/10 hover:bg-red-500 hover:text-white transition-all uppercase tracking-widest text-xs"
                        >
                          {L('Выйти', 'Шығу', 'Log out', 'Abmelden')}
                        </button>
                     </div>
                   ) : (
                     <Link to="/auth" onClick={() => setMobileMenuOpen(false)} className="w-full p-4 rounded-xl bg-blue-600 text-white font-black text-center block shadow-lg">{L('Войти', 'Кіру', 'Log in', 'Anmelden')}</Link>
                   )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

      </header>

      <nav className={`lg:hidden fixed bottom-0 left-0 right-0 z-[90] backdrop-blur-md border-t ${theme === 'dark' ? 'bg-[#0f172a]/95 border-slate-800' : 'bg-white/95 border-blue-100'}`} style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="flex justify-around items-center h-16">
          {mainLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`flex flex-col items-center gap-0.5 flex-1 py-2 text-[10px] font-black transition-all ${location.pathname === link.path ? 'text-blue-500' : 'opacity-50'}`}
            >
              <span className="text-xl leading-none">{link.icon}</span>
              {link.name}
            </Link>
          ))}
        </div>
      </nav>

      <main className="flex-1 pt-16 md:pt-20 pb-20 lg:pb-0 overflow-hidden relative">
        <AnimatePresence mode="wait">
          <motion.div key={location.pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="min-h-full">
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
      
      <footer className={`py-10 md:py-16 border-t ${theme === 'dark' ? 'border-slate-800' : 'border-slate-200'}`}>
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="opacity-40 text-[10px] md:text-sm font-medium leading-relaxed uppercase tracking-widest">🎄 {L('Band 9.0 — Твоя цель на 2026 год! © IELTS AI Prep.', 'Band 9.0 — 2026 жылғы мақсат!', 'Band 9.0 — Your goal for 2026! © IELTS AI Prep.', 'Band 9.0 — Dein Ziel für 2026! © IELTS AI Prep.')}</p>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
