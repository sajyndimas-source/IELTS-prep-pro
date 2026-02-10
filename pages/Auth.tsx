
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { motion } from 'framer-motion';

const Auth: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login, theme } = useApp();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      alert("Пожалуйста, заполните все поля");
      return;
    }
    // В реальном приложении здесь был бы запрос к API
    login(username);
    navigate('/');
  };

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
            {isLogin ? 'С возвращением!' : 'Регистрация'}
          </h2>
          <p className="text-slate-500 text-sm">
            {isLogin ? 'Введите данные для входа в аккаунт' : 'Начните готовиться к IELTS с AI уже сегодня'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-black mb-2 opacity-50 uppercase tracking-widest ml-1">Имя пользователя</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">👤</span>
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ielts_pro_2025"
                className={`w-full pl-12 pr-5 py-4 rounded-2xl border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium ${theme === 'dark' ? 'bg-slate-900/50 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-black mb-2 opacity-50 uppercase tracking-widest ml-1">Пароль</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">🔒</span>
              <input 
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full pl-12 pr-12 py-4 rounded-2xl border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium ${theme === 'dark' ? 'bg-slate-900/50 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                required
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
          
          <div className="pt-4">
            <button 
              type="submit"
              className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black text-lg hover:bg-blue-700 shadow-xl shadow-blue-900/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <span>{isLogin ? 'Войти' : 'Создать аккаунт'}</span>
              <span>🎄</span>
            </button>
          </div>
        </form>

        <div className="mt-10 text-center border-t border-slate-800/10 pt-8">
          <button 
            onClick={() => {
              setIsLogin(!isLogin);
              setUsername('');
              setPassword('');
            }}
            className="text-sm font-bold text-blue-500 hover:text-blue-400 transition-colors"
          >
            {isLogin ? 'Нет аккаунта? Зарегистрируйтесь' : 'Уже есть аккаунт? Войдите в систему'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default Auth;
