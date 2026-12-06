
import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const PracticeHub: React.FC = () => {
  const { theme, language } = useApp();

  const t = {
    ru: {
      badge: "ТРЕНАЖЕР ВСЕХ НАВЫКОВ",
      title: "Выберите модуль для практики",
      subtitle: "Каждый модуль разработан с учетом актуальных требований экзамена IELTS 2026 года.",
      start: "Приступить",
      bonusTitle: "🦌 Подарочные бонусы",
      bonusText: "Все пользователи получают неограниченный доступ к Writing Coach до конца января!",
      sections: [
        { title: "Speaking Lab", desc: "Живая практика с AI-экзаменатором в реальном времени (Part 1-3)", icon: "🎙️", color: "bg-orange-600", link: "/speaking", badge: "Live API" },
        { title: "Writing Coach", desc: "Проверка эссе с детальным разбором ошибок и Band Score", icon: "🖋️", color: "bg-purple-600", link: "/writing", badge: "Task 1 & 2" },
        { title: "Listening", desc: "Генерация аудио-заданий через AI TTS с проверкой ответов", icon: "🎧", color: "bg-blue-600", link: "/practice/listening", badge: "AI Audio" },
        { title: "Reading", desc: "Тексты разной сложности с адаптивными вопросами и AI-анализом", icon: "📖", color: "bg-green-600", link: "/practice/reading", badge: "Active" },
        { title: "Grammar & Vocab", desc: "Словарный запас по темам с интерактивными подсказками", icon: "📖", color: "bg-indigo-600", link: "/grammar-vocab", badge: "Essential" },
      ]
    },
    kk: {
      badge: "БАРЛЫҚ ДАҒДЫЛАР ТРЕНАЖЕРІ",
      title: "Жаттығу модулін таңдаңыз",
      subtitle: "Әрбір модуль IELTS 2026 емтиханының өзекті талаптарына сәйкес жасалған.",
      start: "Бастау",
      bonusTitle: "🦌 Сыйлық бонустары",
      bonusText: "Барлық пайдаланушылар қаңтар айының соңына дейін Writing Coach-қа шексіз қолжетімділік алады!",
      sections: [
        { title: "Speaking Lab", desc: "Нақты уақытта AI-экзаменаторымен тірі сөйлесу (Part 1-3)", icon: "🎙️", color: "bg-orange-600", link: "/speaking", badge: "Live API" },
        { title: "Writing Coach", desc: "Эссені тексеру, қателерді талдау және Band Score", icon: "🖋️", color: "bg-purple-600", link: "/writing", badge: "Task 1 & 2" },
        { title: "Listening", desc: "AI TTS арқылы аудио тапсырмалар және жауаптарды тексеру", icon: "🎧", color: "bg-blue-600", link: "/practice/listening", badge: "AI Audio" },
        { title: "Reading", desc: "Күрделілігі әртүрлі мәтіндер және AI-талдау", icon: "📖", color: "bg-green-600", link: "/practice/reading", badge: "Active" },
        { title: "Грамматика және Сөздік", desc: "Интерактивті нұсқаулары бар тақырыптық сөздік қор", icon: "📖", color: "bg-indigo-600", link: "/grammar-vocab", badge: "Essential" },
      ]
    },
    en: {
      badge: "ALL-SKILLS TRAINER",
      title: "Choose a practice module",
      subtitle: "Every module is designed around the current IELTS 2026 exam requirements.",
      start: "Start",
      bonusTitle: "🦌 Bonus rewards",
      bonusText: "All users get unlimited access to Writing Coach until the end of January!",
      sections: [
        { title: "Speaking Lab", desc: "Live practice with an AI examiner in real time (Part 1-3)", icon: "🎙️", color: "bg-orange-600", link: "/speaking", badge: "Live API" },
        { title: "Writing Coach", desc: "Essay checking with detailed error analysis and Band Score", icon: "🖋️", color: "bg-purple-600", link: "/writing", badge: "Task 1 & 2" },
        { title: "Listening", desc: "AI TTS audio tasks with answer checking", icon: "🎧", color: "bg-blue-600", link: "/practice/listening", badge: "AI Audio" },
        { title: "Reading", desc: "Texts of varying difficulty with adaptive questions and AI analysis", icon: "📖", color: "bg-green-600", link: "/practice/reading", badge: "Active" },
        { title: "Grammar & Vocab", desc: "Thematic vocabulary with interactive hints", icon: "📖", color: "bg-indigo-600", link: "/grammar-vocab", badge: "Essential" },
      ]
    },
    de: {
      badge: "TRAINER FÜR ALLE FERTIGKEITEN",
      title: "Wähle ein Übungsmodul",
      subtitle: "Jedes Modul ist auf die aktuellen Anforderungen der IELTS-Prüfung 2026 ausgelegt.",
      start: "Starten",
      bonusTitle: "🦌 Bonus-Belohnungen",
      bonusText: "Alle Nutzer erhalten bis Ende Januar unbegrenzten Zugang zum Writing Coach!",
      sections: [
        { title: "Speaking Lab", desc: "Live-Training mit einem KI-Prüfer in Echtzeit (Part 1-3)", icon: "🎙️", color: "bg-orange-600", link: "/speaking", badge: "Live API" },
        { title: "Writing Coach", desc: "Essay-Korrektur mit detaillierter Fehleranalyse und Band Score", icon: "🖋️", color: "bg-purple-600", link: "/writing", badge: "Task 1 & 2" },
        { title: "Listening", desc: "Audio-Aufgaben per KI-TTS mit Antwortprüfung", icon: "🎧", color: "bg-blue-600", link: "/practice/listening", badge: "AI Audio" },
        { title: "Reading", desc: "Texte unterschiedlicher Schwierigkeit mit adaptiven Fragen und KI-Analyse", icon: "📖", color: "bg-green-600", link: "/practice/reading", badge: "Active" },
        { title: "Grammatik & Wortschatz", desc: "Thematischer Wortschatz mit interaktiven Hinweisen", icon: "📖", color: "bg-indigo-600", link: "/grammar-vocab", badge: "Essential" },
      ]
    }
  }[language];

  return (
    <div className="max-w-7xl mx-auto px-6 py-16">
      <header className="text-center mb-16">
        <motion.span 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-blue-500 font-bold uppercase tracking-widest text-xs"
        >
          {t.badge}
        </motion.span>
        <motion.h2 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={`text-4xl md:text-5xl font-black mt-4 mb-6 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}
        >
          {t.title}
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-lg opacity-60 max-w-2xl mx-auto leading-relaxed"
        >
          {t.subtitle}
        </motion.p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {t.sections.map((section, idx) => (
          <motion.div
            key={section.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 + 0.3 }}
            whileHover={{ scale: 1.02 }}
            className="group"
          >
            <Link 
              to={section.link}
              className={`flex flex-col items-start gap-6 p-8 rounded-[2.5rem] border transition-all h-full ${
                theme === 'dark' 
                  ? 'bg-[#1e293b] border-slate-800 hover:border-blue-500/50 hover:bg-slate-800/80 shadow-2xl' 
                  : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-xl'
              }`}
            >
              <div className="flex w-full justify-between items-start">
                <div className={`w-16 h-16 rounded-2xl ${section.color} flex items-center justify-center text-3xl shadow-xl shadow-black/10 group-hover:rotate-6 transition-transform`}>
                  {section.icon}
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-tight ${theme === 'dark' ? 'bg-slate-900 text-slate-500' : 'bg-slate-100 text-slate-400'}`}>
                  {section.badge}
                </span>
              </div>
              <div>
                <h3 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  {section.title}
                </h3>
                <p className="opacity-60 text-sm leading-relaxed mb-6">
                  {section.desc}
                </p>
              </div>
              <div className="mt-auto flex items-center gap-2 text-blue-500 font-bold text-sm">
                <span>{t.start}</span>
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
      
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="mt-20 text-center p-10 rounded-3xl bg-blue-600/5 border border-blue-500/10"
      >
        <h4 className="font-bold text-xl mb-2">{t.bonusTitle}</h4>
        <p className="opacity-60 text-sm">{t.bonusText}</p>
      </motion.div>
    </div>
  );
};

export default PracticeHub;
