
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { motion } from 'framer-motion';
import { tr } from '../utils/i18n';

const Auth: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login, register, theme, language } = useApp();
  const L = (ru: string, kk: string, en: string, de: string) => tr(language, ru, kk, en, de);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim() || (!isLogin && !username.trim())) {
      setError(L('Пожалуйста, заполните все поля', 'Барлық өрістерді толтырыңыз', 'Please fill in all fields', 'Bitte fülle alle Felder aus'));
      return;
    }
    if (password.length < 6) {
      setError(L('Пароль должен быть минимум 6 символов', 'Құпиясөз кемінде 6 таңба болуы керек', 'Password must be at least 6 characters', 'Passwort muss mindestens 6 Zeichen haben'));
      return;
    }
    setLoading(true);
    setError('');
    const err = isLogin
      ? await login(email, password)
      : await register(email, password, username);
    setLoading(false);
    if (err) {
      setError(isLogin
        ? L('Неверный email или пароль', 'Email немесе құпиясөз қате', 'Invalid email or password', 'E-Mail oder Passwort falsch')
        : err);
      return;
    }
    navigate('/');
  };

  const inputCls = `w-full pl-12 pr-5 py-4 rounded-2xl border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium ${theme === 'dark' ? 'bg-slate-900/50 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`;

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-160px)] px-6">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={`w-full max-w-md p-10 rounded-[2.5rem] border shadow-2xl ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'}`}
      >
        <div className="text-center mb-10">
          <motion.span 
            initial={{ rotate: -20 }}
            animate={{ rotate: 0 }}
            className="text-5xl mb-4 block"
          >
            🦌
          </motion.span>
          <h2 className={`text-3xl font-black mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            {isLogin ? L('С возвращением!', 'Қайта келдіңіз!', 'Welcome back!', 'Willkommen zurück!') : L('Регистрация', 'Тіркелу', 'Sign up', 'Registrieren')}
          </h2>
          <p className="text-slate-500 text-sm">
            {isLogin ? L('Введите данные для входа в аккаунт', 'Аккаунтқа кіру деректерін енгізіңіз', 'Enter your credentials to log in', 'Gib deine Zugangsdaten ein, um dich anzumelden') : L('Начните готовиться к IELTS с AI уже сегодня', 'Бүгіннен бастап AI-мен IELTS-ке дайындала бастаңыз', 'Start preparing for IELTS with AI today', 'Beginne noch heute mit der KI-gestützten IELTS-Vorbereitung')}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {!isLogin && (
            <div>
              <label className="block text-xs font-black mb-2 opacity-50 uppercase tracking-widest ml-1">{L('Имя пользователя', 'Пайдаланушы аты', 'Username', 'Benutzername')}</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">👤</span>
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ielts_pro_2025"
                  className={inputCls}
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-black mb-2 opacity-50 uppercase tracking-widest ml-1">Email</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">✉️</span>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputCls}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-black mb-2 opacity-50 uppercase tracking-widest ml-1">{L('Пароль', 'Құпиясөз', 'Password', 'Passwort')}</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">🔒</span>
              <input 
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full pl-12 pr-12 py-4 rounded-2xl border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium ${theme === 'dark' ? 'bg-slate-900/50 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                required
                minLength={6}
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-500 transition-colors"
              >
                {showPassword ? '👁️' : '👁️‍🗨️'}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-sm font-bold text-red-500 text-center bg-red-500/10 rounded-xl py-2 px-3">{error}</p>
          )}
          
          <div className="pt-4">
            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black text-lg hover:bg-blue-700 shadow-xl shadow-blue-900/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>{loading ? '⏳' : isLogin ? L('Войти', 'Кіру', 'Log in', 'Anmelden') : L('Создать аккаунт', 'Аккаунт жасау', 'Create account', 'Konto erstellen')}</span>
              {!loading && <span>🎄</span>}
            </button>
          </div>
        </form>

        <div className="mt-10 text-center border-t border-slate-800/10 pt-8">
          <button 
            onClick={() => {
              setIsLogin(!isLogin);
              setEmail('');
              setUsername('');
              setPassword('');
              setError('');
            }}
            className="text-sm font-bold text-blue-500 hover:text-blue-400 transition-colors"
          >
            {isLogin ? L('Нет аккаунта? Зарегистрируйтесь', 'Аккаунтыңыз жоқ па? Тіркеліңіз', "No account? Sign up", 'Noch kein Konto? Registrieren') : L('Уже есть аккаунт? Войдите в систему', 'Аккаунтыңыз бар ма? Жүйеге кіріңіз', 'Already have an account? Log in', 'Hast du schon ein Konto? Anmelden')}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default Auth;
