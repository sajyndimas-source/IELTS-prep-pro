
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const Dashboard: React.FC = () => {
  const { theme, language, userKey } = useApp();
  const [stats, setStats] = useState({ band: '—', completed: 0 });

  useEffect(() => {
    const savedResult = localStorage.getItem(`diagnosticResult_${userKey}`) || localStorage.getItem('diagnosticResult');
    if (savedResult) {
      try {
        const parsed = JSON.parse(savedResult);
        if (parsed && parsed.band) {
          setStats({ band: parsed.band.toString(), completed: 1 });
        }
      } catch (e) {
        console.error("Failed to parse stats", e);
      }
    } else {
      setStats({ band: '—', completed: 0 });
    }
  }, [userKey]);

  const t = {
    ru: {
      newYear: "🎄 План на Band 8.0",
      hero: "Подготовка к IELTS с ",
      heroAi: "AI-интеллектом",
      sub: "Проверь свой уровень и улучшай навыки Writing и Speaking с персональным AI-экзаменатором.",
      start: "Начать подготовку",
      diagnostic: "Диагностика",
      progress: "Твой прогресс",
      predictor: "Band Predictor",
      dailyTask: "Задача дня",
      dailyTaskDesc: "Напишите 1 параграф про технологии (Writing Task 2)",
      predictorDesc: "70% шанс получить Band 7.0 через 6 недель",
      sections: "Разделы практики",
      allSections: "Все разделы",
      ph: "Practice Hub",
      phD: "Listening, Reading, Writing, Speaking",
      gv: "Grammar & Vocab",
      gvD: "Точность речи и словарный запас",
      sl: "Speaking Lab",
      slD: "Тренировка с AI-экзаменатором",
      currentStatus: "Текущий статус",
      tests: "Тестов"
    },
    en: {
      newYear: "🎄 Plan for Band 8.0",
      hero: "IELTS prep with ",
      heroAi: "AI intelligence",
      sub: "Check your level and improve your Writing and Speaking skills with a personal AI examiner.",
      start: "Start preparing",
      diagnostic: "Diagnostic",
      progress: "Your progress",
      predictor: "Band Predictor",
      dailyTask: "Task of the day",
      dailyTaskDesc: "Write 1 paragraph about technology (Writing Task 2)",
      predictorDesc: "70% chance of getting Band 7.0 in 6 weeks",
      sections: "Practice sections",
      allSections: "All sections",
      ph: "Practice Hub",
      phD: "Listening, Reading, Writing, Speaking",
      gv: "Grammar & Vocab",
      gvD: "Speaking accuracy and vocabulary",
      sl: "Speaking Lab",
      slD: "Training with an AI examiner",
      currentStatus: "Current status",
      tests: "Tests"
    },
    de: {
      newYear: "🎄 Plan für Band 8.0",
      hero: "IELTS-Vorbereitung mit ",
      heroAi: "KI-Intelligenz",
      sub: "Überprüfe dein Niveau und verbessere deine Writing- und Speaking-Fähigkeiten mit einem persönlichen KI-Prüfer.",
      start: "Vorbereitung starten",
      diagnostic: "Diagnose",
      progress: "Dein Fortschritt",
      predictor: "Band Predictor",
      dailyTask: "Aufgabe des Tages",
      dailyTaskDesc: "Schreibe 1 Absatz über Technologie (Writing Task 2)",
      predictorDesc: "70% Chance auf Band 7.0 in 6 Wochen",
      sections: "Übungsbereiche",
      allSections: "Alle Bereiche",
      ph: "Practice Hub",
      phD: "Listening, Reading, Writing, Speaking",
      gv: "Grammatik & Wortschatz",
      gvD: "Sprechgenauigkeit und Wortschatz",
      sl: "Speaking Lab",
      slD: "Training mit einem KI-Prüfer",
      currentStatus: "Aktueller Stand",
      tests: "Tests"
    },
    kk: {
      newYear: "🎄 Band 8.0 жоспары",
      hero: "IELTS-ке ",
      heroAi: "AI-интеллектімен",
      sub: "Деңгейіңізді тексеріңіз және AI-экзаменаторымен дағдыларыңызды жетілдіріңіз.",
      start: "Бастау",
      diagnostic: "Диагностика",
      progress: "Сіздің прогресіңіз",
      predictor: "Band Predictor",
      dailyTask: "Күнделікті тапсырма",
      dailyTaskDesc: "Технология туралы 1 абзац жазыңыз (Writing Task 2)",
      predictorDesc: "6 аптадан кейін Band 7.0 алу мүмкіндігі 70%",
      sections: "Жаттығу бөлімдері",
      allSections: "Барлық бөлімдер",
      ph: "Тәжірибе хабы",
      phD: "Listening, Reading, Writing, Speaking",
      gv: "Грамматика және сөздік",
      gvD: "Сөйлеу дәлдігі мен сөздік қоры",
      sl: "Сөйлеу зертханасы",
      slD: "AI-экзаменаторымен жаттығу",
      currentStatus: "Қазіргі күйі",
      tests: "Тесттер"
    }
  }[language];
  
  return (
    <div className="flex flex-col pb-20 px-4 md:px-6">
      <section className="relative py-12 md:py-24 overflow-hidden">
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="max-w-4xl mx-auto text-center relative z-10"
        >
          <div className="inline-flex items-center gap-2 bg-blue-600/10 text-blue-500 px-4 py-2 rounded-full text-sm font-bold mb-8 border border-blue-500/20">
            <span>🎄</span> {t.newYear}
          </div>
          <h1 className={`text-4xl md:text-7xl font-extrabold leading-tight mb-6 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            {t.hero}<span className="gradient-text">{t.heroAi}</span>
          </h1>
          <p className="text-sm md:text-xl opacity-60 max-w-2xl mx-auto mb-10 leading-relaxed px-4">
            {t.sub}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link to="/practice-hub" className="w-full sm:w-auto inline-flex justify-center items-center px-10 py-5 bg-[#0096d1] hover:bg-blue-600 text-white font-black rounded-2xl transition-all shadow-xl shadow-blue-900/20 hover:scale-105 active:scale-95">
              {t.start}
            </Link>
            <Link to="/diagnostic" className={`w-full sm:w-auto inline-flex justify-center items-center px-10 py-5 border font-black rounded-2xl transition-all hover:bg-slate-500/5 ${theme === 'dark' ? 'border-slate-700 text-white' : 'border-slate-300 text-slate-900'}`}>
              {t.diagnostic}
            </Link>
          </div>
        </motion.div>
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] md:w-[800px] h-[300px] md:h-[400px] blur-[80px] md:blur-[120px] rounded-full pointer-events-none ${theme === 'dark' ? 'bg-blue-600/10' : 'bg-blue-400/10'}`}></div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-7xl mx-auto w-full mb-12">
         <div className={`p-8 rounded-[2.5rem] border flex flex-col md:flex-row items-center justify-between gap-8 ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center text-3xl">📈</div>
              <div>
                <h4 className="font-bold text-xl">{t.progress}</h4>
                <p className="text-xs opacity-50">{t.currentStatus}</p>
              </div>
            </div>
            <div className="flex gap-10">
              <div className="text-center">
                <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-1">Band Score</p>
                <p className="text-3xl font-black text-blue-500">{stats.band}</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-1">{t.tests}</p>
                <p className="text-3xl font-black text-green-500">{stats.completed}</p>
              </div>
            </div>
         </div>

         <div className={`p-8 rounded-[2.5rem] border flex flex-col justify-center gap-4 ${theme === 'dark' ? 'bg-indigo-900/10 border-indigo-500/20' : 'bg-indigo-50 border-indigo-100 shadow-sm'}`}>
            <div className="flex items-center gap-4">
               <span className="text-2xl">🎯</span>
               <div>
                  <h5 className="font-black text-xs uppercase tracking-widest text-indigo-500">{t.predictor}</h5>
                  <p className="font-bold text-sm">{t.predictorDesc}</p>
               </div>
            </div>
            <div className="flex items-center gap-4 border-t border-indigo-500/10 pt-4">
               <span className="text-2xl">⚡</span>
               <div>
                  <h5 className="font-black text-xs uppercase tracking-widest text-indigo-500">{t.dailyTask}</h5>
                  <p className="text-xs opacity-60 leading-relaxed">{t.dailyTaskDesc}</p>
               </div>
            </div>
         </div>
      </div>

      <section className="max-w-7xl mx-auto w-full">
        <div className="flex justify-between items-end mb-10">
          <h2 className={`text-3xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{t.sections}</h2>
          <Link to="/practice-hub" className="text-blue-500 font-bold hover:underline text-sm">{t.allSections} →</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          <SectionCard title={t.ph} desc={t.phD} icon="🎯" iconColor="bg-blue-600" link="/practice-hub" theme={theme} />
          <SectionCard title={t.gv} desc={t.gvD} icon="📖" iconColor="bg-indigo-600" link="/grammar-vocab" theme={theme} />
          <SectionCard title={t.sl} desc={t.slD} icon="🎙️" iconColor="bg-orange-600" link="/speaking" theme={theme} />
        </div>
      </section>
    </div>
  );
};

const SectionCard: React.FC<{title: string, desc: string, icon: string, iconColor: string, link: string, theme: string}> = ({ title, desc, icon, iconColor, link, theme }) => (
  <motion.div whileHover={{ y: -5 }}>
    <Link to={link} className={`flex flex-col h-full border p-10 rounded-[2.5rem] transition-all ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800 hover:border-slate-600' : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'}`}>
      <div className={`w-14 h-14 ${iconColor} rounded-2xl flex items-center justify-center text-2xl mb-8 shadow-lg shadow-black/10 text-white`}>
        {icon}
      </div>
      <h3 className={`text-2xl font-bold mb-4 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{title}</h3>
      <p className="opacity-60 text-base leading-relaxed">{desc}</p>
    </Link>
  </motion.div>
);

export default Dashboard;
