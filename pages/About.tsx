
import React from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';

const About: React.FC = () => {
  const { theme } = useApp();

  return (
    <div className="max-w-5xl mx-auto px-6 py-20">
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-16"
      >
        <section className="text-center">
          <span className="text-blue-500 font-black uppercase tracking-widest text-sm">О проекте</span>
          <h1 className={`text-5xl md:text-7xl font-black mt-6 mb-8 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            Будущее подготовки <span className="gradient-text">к IELTS</span>
          </h1>
          <p className="text-xl opacity-60 leading-relaxed max-w-3xl mx-auto">
            IELTS AI Prep родился из идеи, что качественная подготовка к международным экзаменам должна быть доступна каждому, независимо от стоимости услуг репетиторов.
          </p>
        </section>

        <div className={`grid grid-cols-1 md:grid-cols-2 gap-10`}>
          <div className={`p-10 rounded-[2.5rem] border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-lg'}`}>
            <h3 className="text-2xl font-bold mb-6 text-blue-500">Наша миссия</h3>
            <p className="opacity-70 leading-relaxed">
              Мы верим, что технологии искусственного интеллекта могут заменить сотни часов скучной зубрежки на живое, интерактивное обучение. Наша цель — помочь 1,000,000 студентов получить Band 7.0 и выше к концу 2025 года.
            </p>
          </div>
          <div className={`p-10 rounded-[2.5rem] border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-lg'}`}>
            <h3 className="text-2xl font-bold mb-6 text-purple-500">Технологии</h3>
            <p className="opacity-70 leading-relaxed">
              Проект построен на базе моделей Google Gemini 2.5 и 3. Мы используем передовые методы обработки звука и текста, чтобы обеспечить максимально точную оценку, соответствующую стандартам British Council и IDP.
            </p>
          </div>
        </div>

        <section className="py-12">
          <h2 className={`text-3xl font-black mb-12 text-center ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Планы на 2025 год 🚀</h2>
          <div className="space-y-6">
            <RoadmapItem 
              month="Январь" 
              title="Запуск Listening Lab" 
              desc="Интеграция аудио-модулей с анализом акцентов." 
              done={false} 
              theme={theme}
            />
            <RoadmapItem 
              month="Февраль" 
              title="Мобильное приложение" 
              desc="iOS и Android версии для практики на ходу." 
              done={false} 
              theme={theme}
            />
            <RoadmapItem 
              month="Декабрь 2024" 
              title="Праздничное обновление" 
              desc="Запуск Speaking Live API и новогодней темы." 
              done={true} 
              theme={theme}
            />
          </div>
        </section>

        <section className="text-center p-12 bg-blue-600/5 rounded-[3rem] border border-blue-500/10">
          <span className="text-4xl mb-6 block">✉️</span>
          <h3 className="text-2xl font-bold mb-4">Связаться с нами</h3>
          <p className="opacity-60 mb-8">Есть идеи или нашли баг? Напишите нам, и мы ответим в течение 24 часов.</p>
          <a href="mailto:support@ielts-ai-prep.com" className="text-blue-500 font-black text-lg hover:underline">
            support@ielts-ai-prep.com
          </a>
        </section>
      </motion.div>
    </div>
  );
};

const RoadmapItem: React.FC<{month: string, title: string, desc: string, done: boolean, theme: string}> = ({ month, title, desc, done, theme }) => (
  <div className={`flex gap-6 p-6 rounded-3xl border transition-all ${theme === 'dark' ? 'bg-[#0f172a] border-slate-800' : 'bg-slate-50 border-slate-200'} ${done ? 'opacity-50' : ''}`}>
    <div className={`shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-sm ${done ? 'bg-green-600 text-white' : 'bg-blue-600 text-white'}`}>
      {done ? '✓' : '•'}
    </div>
    <div>
      <div className="flex items-center gap-3 mb-1">
        <span className="text-xs font-black text-blue-500 uppercase tracking-widest">{month}</span>
        <h4 className="font-bold">{title}</h4>
      </div>
      <p className="text-sm opacity-60">{desc}</p>
    </div>
  </div>
);

export default About;
