
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';
import { generateReadingTask } from '../services/geminiService';
import { applyTextHighlight, clearTextHighlight } from '../services/highlight';
import { ReadingTask } from '../types';
import { tr } from '../utils/i18n';

const ReadingPractice: React.FC = () => {
  const { theme, language } = useApp();
  const L = (ru: string, kk: string, en: string, de: string) => tr(language, ru, kk, en, de);
  const [fontSize, setFontSize] = useState<number>(18);
  const [task, setTask] = useState<ReadingTask | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [analysisLoading, setAnalysisLoading] = useState<boolean>(false);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [aiFeedback, setAiFeedback] = useState<string>('');
  const [showConfig, setShowConfig] = useState<boolean>(true);

  const [section, setSection] = useState<number>(1);

  const startTask = async () => {
    setShowConfig(false);
    setLoading(true);
    setIsSubmitted(false);
    setAnswers({});
    setAiFeedback('');
    clearTextHighlight();
    try {
      const newTask = await generateReadingTask(section);
      setTask(newTask);
    } catch (error) {
      console.error("Failed to fetch reading task:", error);
      alert(L('Не удалось сгенерировать задание. Попробуйте еще раз.', 'Тапсырманы жасау мүмкін болмады. Қайталап көріңіз.', 'Failed to generate the task. Please try again.', 'Aufgabe konnte nicht erstellt werden. Bitte erneut versuchen.'));
      setShowConfig(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (questionId: number, optionId: string) => {
    if (isSubmitted) return;
    setAnswers(prev => ({ ...prev, [questionId]: optionId }));
  };

  const normalize = (s: string) => (s || '').trim().toLowerCase().replace(/\s+/g, ' ');

  const isCorrect = (q: any) => q.type === 'completion'
    ? normalize(answers[q.id]) === normalize(q.correctAnswer)
    : answers[q.id] === q.correctAnswer;

  const checkAnswers = async () => {
    if (!task) return;
    let correctCount = 0;
    const errors: any[] = [];

    task.questions.forEach(q => {
      if (isCorrect(q)) {
        correctCount++;
      } else {
        errors.push({
          question: q.question,
          type: q.type,
          userAnswer: answers[q.id] || L('Нет ответа', 'Жауап жоқ', 'No answer', 'Keine Antwort'),
          correctAnswer: q.correctAnswer
        });
      }
    });

    setScore(correctCount);
    setIsSubmitted(true);

    const pct = Math.round((correctCount / task.questions.length) * 100);
    const band = pct >= 90 ? '8.0–8.5' : pct >= 80 ? '7.0–7.5' : pct >= 70 ? '6.0–6.5' : pct >= 60 ? '5.5–6.0' : pct >= 50 ? '5.0' : '4.5';
    const typeNames: Record<string, string> = {
      mcq: 'Multiple choice',
      tfng: 'True/False/Not Given',
      ynng: 'Yes/No/Not Given',
      matching: 'Matching',
      completion: 'Completion',
    };
    const missed = new Map<string, number>();
    errors.forEach((e: any) => {
      const t = e.type || 'other';
      missed.set(t, (missed.get(t) || 0) + 1);
    });
    const weak = [...missed.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2)
      .map(([t, n]) => `${typeNames[t] || t} (${n})`).join(', ');
    setAiFeedback(
      tr(language,
        `Результат: ${correctCount}/${task.questions.length} (${pct}%) — примерный Band ${band}. ` +
        (weak ? `Больше всего ошибок в заданиях: ${weak}. ` : '') +
        (pct >= 70
          ? 'Отличная работа! Продолжайте в том же духе и переходите к более сложной секции.'
          : 'Рекомендуем повторить вопросы, обращая внимание на ключевые слова в тексте, и попробовать ещё одну секцию.'),
        `Нәтиже: ${correctCount}/${task.questions.length} (${pct}%) — шамамен Band ${band}. ` +
        (weak ? `Ең көп қате мынадай тапсырмаларда: ${weak}. ` : '') +
        (pct >= 70
          ? 'Өте жақсы! Осылай жалғастырыңыз және күрделірек бөлімді көріңіз.'
          : 'Мәтіндегі негізгі сөздерге назар аударып, келесі бөлікті қайталап көріңіз.'),
        `Score: ${correctCount}/${task.questions.length} (${pct}%) — estimated Band ${band}. ` +
        (weak ? `Most mistakes in: ${weak}. ` : '') +
        (pct >= 70
          ? 'Great job! Keep going and try a harder section.'
          : 'Review the questions, focus on key words in the passage, and try another section.'),
        `Ergebnis: ${correctCount}/${task.questions.length} (${pct}%) — geschätztes Band ${band}. ` +
        (weak ? `Die meisten Fehler bei: ${weak}. ` : '') +
        (pct >= 70
          ? 'Gut gemacht! Weiter so und versuche einen schwereren Abschnitt.'
          : 'Wiederhole die Fragen, achte auf Keywords im Text und versuche einen anderen Abschnitt.')
      )
    );
    setAnalysisLoading(false);
  };

  const sectionInfo = {
    1: {
      label: L('Секция 1', '1-бөлім', 'Section 1', 'Abschnitt 1'),
      desc: L('Легкий текст · 14 вопросов', 'Оңай мәтін · 14 сұрақ', 'Easy text · 14 questions', 'Leichter Text · 14 Fragen'),
      icon: '🌿'
    },
    2: {
      label: L('Секция 2', '2-бөлім', 'Section 2', 'Abschnitt 2'),
      desc: L('Средний текст · 13 вопросов', 'Орташа мәтін · 13 сұрақ', 'Medium text · 13 questions', 'Mittlerer Text · 13 Fragen'),
      icon: '📰'
    },
    3: {
      label: L('Секция 3', '3-бөлім', 'Section 3', 'Abschnitt 3'),
      desc: L('Сложный текст · 13 вопросов', 'Қиын мәтін · 13 сұрақ', 'Difficult text · 13 questions', 'Schwerer Text · 13 Fragen'),
      icon: '🎓'
    }
  };

  if (showConfig) {
    return (
      <div className="min-h-[calc(100vh-80px)] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`w-full max-w-2xl p-6 md:p-12 rounded-[2.5rem] md:rounded-[3.5rem] border shadow-2xl ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'}`}
        >
          <div className="text-center mb-10">
            <span className="text-5xl md:text-6xl mb-6 block">📖</span>
            <h2 className="text-3xl md:text-4xl font-black mb-3">Reading Practice</h2>
            <p className="text-slate-500 text-sm md:text-base opacity-70">
              {L('Выберите параметры вашего следующего текста', 'Келесі мәтіннің параметрлерін таңдаңыз', 'Choose the settings for your next text', 'Wähle die Einstellungen für deinen nächsten Text')}
            </p>
          </div>

          <div className="space-y-8">
            <section>
              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 mb-4 ml-2">
                {L('ВЫБЕРИТЕ СЕКЦИЮ', 'БӨЛІМДІ ТАҢДАҢЫЗ', 'CHOOSE A SECTION', 'ABSCHNITT WÄHLEN')}
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {([1, 2, 3] as const).map(num => {
                  const info = sectionInfo[num];
                  return (
                    <button
                      key={num}
                      onClick={() => setSection(num)}
                      className={`group p-5 rounded-3xl text-left transition-all border-2 flex flex-col gap-2 ${
                        section === num
                          ? 'bg-blue-600 border-blue-500 text-white shadow-xl shadow-blue-500/20'
                          : (theme === 'dark' ? 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-600' : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300')
                      }`}
                    >
                      <span className="text-2xl group-hover:scale-110 transition-transform mb-1">{info.icon}</span>
                      <span className="font-black text-sm">{info.label}</span>
                      <span className={`text-[10px] leading-tight opacity-60 ${section === num ? 'text-blue-100' : ''}`}>
                        {info.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-center text-[11px] opacity-40 mt-4 font-bold">
                {L('Полный тест IELTS Reading = 3 секции · 40 вопросов', 'Толық IELTS Reading тесті = 3 бөлім · 40 сұрақ', 'Full IELTS Reading test = 3 sections · 40 questions', 'Vollständiger IELTS-Reading-Test = 3 Abschnitte · 40 Fragen')}
              </p>
            </section>

            <button
              onClick={startTask}
              className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black text-xl hover:bg-blue-700 transition-all shadow-xl shadow-blue-900/20 active:scale-95 flex items-center justify-center gap-3 mt-4"
            >
              {L('Начать тест 🚀', 'Тесті бастау 🚀', 'Start test 🚀', 'Test starten 🚀')}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-10 text-center">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }} className="text-6xl mb-8">❄️</motion.div>
        <h2 className="text-2xl md:text-3xl font-black">
          {L(`Генерируем текст секции ${section}...`, `${section}-бөлім мәтіні жасалуда...`, `Generating section ${section} text...`, `Text für Abschnitt ${section} wird erstellt...`)}
        </h2>
        <p className="mt-4 opacity-50 font-bold uppercase tracking-widest text-[10px]">AI-Powered Reading Module</p>
      </div>
    );
  }

  if (!task) return null;

  return (
    <div className={`min-h-screen pt-8 md:pt-12 px-4 md:px-6 pb-24 transition-colors duration-300 ${theme === 'dark' ? 'bg-[#0f172a]' : 'bg-slate-50'}`}>
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <button onClick={() => setShowConfig(true)} className="text-slate-500 hover:text-blue-500 transition-colors flex items-center gap-2 text-xs md:text-sm font-black uppercase tracking-widest">
            <span>←</span> {L('Настройки', 'Баптаулар', 'Settings', 'Einstellungen')}
          </button>
          <div className="flex items-center gap-4">
             <div className={`flex rounded-xl overflow-hidden border ${theme === 'dark' ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white shadow-sm'}`}>
                <button onClick={applyTextHighlight} title={L('Выделить выбранный текст', 'Таңдалған мәтінді белгілеу', 'Highlight selected text', 'Markierten Text hervorheben')} className="px-3 py-2 hover:bg-yellow-400 hover:text-black transition-colors border-r border-inherit text-sm">🖍️</button>
                <button onClick={clearTextHighlight} title={L('Убрать выделение', 'Белгілеуді өшіру', 'Remove highlight', 'Markierung entfernen')} className="px-3 py-2 hover:bg-red-500 hover:text-white transition-colors border-r border-inherit text-sm">✕</button>
                <button onClick={() => setFontSize(Math.max(14, fontSize - 2))} className="px-4 py-2 hover:bg-blue-500 hover:text-white transition-colors border-r border-inherit font-bold">A-</button>
                <button onClick={() => setFontSize(Math.min(32, fontSize + 2))} className="px-4 py-2 hover:bg-blue-500 hover:text-white transition-colors font-bold">A+</button>
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-10 items-start">
          <div className={`lg:sticky lg:top-24 rounded-3xl md:rounded-[2.5rem] shadow-2xl overflow-hidden border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'}`}>
            <div className={`p-6 md:p-8 border-b border-inherit ${theme === 'dark' ? 'bg-slate-800/30' : 'bg-slate-50/50'}`}>
              <div className="flex items-center justify-between mb-2">
                 <h1 className="text-xl md:text-2xl font-black">{task.title}</h1>
                 <span className="text-2xl">{sectionInfo[section as keyof typeof sectionInfo].icon}</span>
              </div>
              <p className="text-[10px] text-blue-500 uppercase font-black tracking-[0.2em]">IELTS Reading — Section {section}</p>
            </div>
            <div className="p-6 md:p-10 max-h-[60vh] lg:max-h-[calc(100vh-150px)] overflow-y-auto custom-scrollbar" style={{ fontSize: `${fontSize}px` }}>
              <div className="leading-relaxed space-y-4 md:space-y-6 opacity-90 font-serif">
                {task.passage.split('\n').map((para, i) => <p key={i}>{para}</p>)}
              </div>
            </div>
          </div>

          <div className="space-y-4 md:space-y-6">
            {task.questions.map((q, qIdx) => (
              <div key={q.id} className={`rounded-3xl md:rounded-[2.5rem] shadow-lg p-6 md:p-8 border transition-all ${isSubmitted ? (isCorrect(q) ? 'border-green-500 bg-green-500/5' : 'border-red-500 bg-red-500/5 shadow-red-500/10') : (theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200')}`}>
                <div className="flex items-center gap-3 mb-3">
                  <span className="px-2 py-0.5 rounded-md bg-slate-500/10 text-[9px] font-black uppercase tracking-widest opacity-60">
                    {q.type === 'tfng' ? 'True / False / Not Given' : q.type === 'ynng' ? 'Yes / No / Not Given' : q.type === 'completion' ? 'Complete the gap' : q.type === 'matching' ? 'Matching' : 'Multiple choice'}
                  </span>
                </div>
                <p className="font-black mb-6 text-base md:text-lg leading-tight flex gap-3">
                  <span className="text-blue-500 opacity-50">{qIdx + 1}.</span> {q.question}
                </p>
                {q.type === 'completion' ? (
                  <input
                    type="text"
                    disabled={isSubmitted}
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                    placeholder={L('Впишите слово(а)...', 'Сөзді(дерді) жазыңыз...', 'Type the word(s)...', 'Wort/Wörter eingeben...')}
                    className={`w-full p-4 md:p-5 rounded-2xl border-2 text-sm font-bold outline-none transition-all ${isSubmitted ? (isCorrect(q) ? 'border-green-500 bg-green-500/10' : 'border-red-500 bg-red-500/10') : 'border-slate-500/20 bg-slate-500/5'}`}
                  />
                ) : (
                <div className="space-y-2 md:space-y-3">
                  {q.options?.map(opt => (
                    <button key={opt.id} disabled={isSubmitted} onClick={() => handleSelectOption(q.id, opt.id)} className={`w-full text-left p-4 md:p-5 rounded-2xl border-2 text-sm flex items-center gap-4 transition-all ${answers[q.id] === opt.id ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : 'border-slate-500/10 hover:border-blue-500/30 hover:bg-slate-500/5'}`}>
                      <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 font-black ${answers[q.id] === opt.id ? 'bg-white/20' : 'bg-slate-500/10 opacity-50'}`}>{opt.id}</span>
                      <span className="font-bold">{opt.text}</span>
                    </button>
                  ))}
                </div>
                )}
                {isSubmitted && !isCorrect(q) && (
                  <p className="mt-4 text-[10px] font-black text-green-500 uppercase tracking-widest border-t border-green-500/20 pt-4">
                    {L('Правильный ответ', 'Дұрыс жауап', 'Correct answer', 'Richtige Antwort')}: {q.correctAnswer}
                  </p>
                )}
              </div>
            ))}
            {!isSubmitted ? (
              <button onClick={checkAnswers} disabled={Object.keys(answers).length < task.questions.length} className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black text-xl shadow-2xl shadow-blue-900/20 disabled:opacity-20 transition-all hover:bg-blue-700 active:scale-95">
                {L('Проверить ответы 🚀', 'Жауаптарды тексеру 🚀', 'Check answers 🚀', 'Antworten prüfen 🚀')}
              </button>
            ) : (
              <button onClick={() => setShowConfig(true)} className="w-full bg-slate-800 text-white py-5 rounded-2xl font-black text-xl shadow-xl hover:bg-slate-700 transition-all">
                {L('Новая практика 🔄', 'Жаңа жаттығу 🔄', 'New practice 🔄', 'Neue Übung 🔄')}
              </button>
            )}
            
            <AnimatePresence>
              {isSubmitted && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`p-8 md:p-10 rounded-3xl md:rounded-[3rem] border-2 ${theme === 'dark' ? 'bg-[#1e293b] border-blue-500/30' : 'bg-blue-50 border-blue-200 shadow-xl shadow-blue-500/5'}`}>
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-2xl font-black">{L('Результат', 'Нәтиже', 'Result', 'Ergebnis')}: {score}/{task.questions.length}</h3>
                    <span className="text-3xl">🤖</span>
                  </div>
                  <div className="text-sm md:text-base leading-relaxed opacity-80 font-medium">
                    {analysisLoading ? (
                      <div className="flex items-center gap-3">
                        <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                        {L('AI анализирует ваши ошибки...', 'AI сіздің қателеріңізді талдауда...', 'AI is analysing your mistakes...', 'KI analysiert deine Fehler...')}
                      </div>
                    ) : (
                      aiFeedback || L("Продолжайте тренировки!", "Жаттығуды жалғастырыңыз!", "Keep practising!", "Weiter üben!")
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReadingPractice;
