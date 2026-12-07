
import React, { useState } from 'react';
import { getWritingFeedback, generateWritingTopic } from '../services/geminiService';
import Task1Chart from '../components/Task1Chart';
import { WritingFeedback } from '../types';
import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';
import { tr, langName } from '../utils/i18n';

const WritingCoach: React.FC = () => {
  const { theme, language } = useApp();
  const L = (ru: string, kk: string, en: string, de: string) => tr(language, ru, kk, en, de);
  const [essay, setEssay] = useState('');
  const [task, setTask] = useState('Task 2');
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);
  const [loading, setLoading] = useState(false);
  const [isGeneratingTopic, setIsGeneratingTopic] = useState(false);
  const [topic, setTopic] = useState<any | null>(null);

  const handleSubmit = async () => {
    if (essay.trim().length < 30) {
      alert(L('Эссе слишком короткое для анализа. Пожалуйста, напишите больше.', 'Талдау үшін эссе тым қысқа. Көбірек жазыңыз.', 'The essay is too short for analysis. Please write more.', 'Der Aufsatz ist zu kurz für die Analyse. Bitte schreibe mehr.'));
      return;
    }
    setLoading(true);
    setFeedback(null);
    try {
      const result = await getWritingFeedback(essay, task, langName(language));
      setFeedback(result);
      if (window.innerWidth < 1024) {
        setTimeout(() => {
          document.getElementById('feedback-result')?.scrollIntoView({ behavior: 'smooth' });
        }, 300);
      }
    } catch (err) {
      console.error(err);
      alert(L('Не удалось проанализировать эссе. Попробуйте еще раз или проверьте интернет.', 'Эссені талдау мүмкін болмады. Қайталап көріңіз немесе интернетті тексеріңіз.', 'Failed to analyse the essay. Please try again or check your internet.', 'Aufsatz konnte nicht analysiert werden. Bitte erneut versuchen oder Internet prüfen.'));
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateTopic = async () => {
    setIsGeneratingTopic(true);
    setTopic(null);
    setFeedback(null);
    try {
      const newTopic = await generateWritingTopic(task);
      setTopic(newTopic);
    } catch (e) {
      console.error(e);
      setTopic({ title: L('Ошибка', 'Қате', 'Error', 'Fehler'), prompt: L('Не удалось получить тему. Нажмите кнопку еще раз.', 'Тақырып алу мүмкін болмады. Батырманы қайта басыңыз.', 'Failed to get a topic. Press the button again.', 'Thema konnte nicht geladen werden. Drücke den Button erneut.') });
    } finally {
      setIsGeneratingTopic(false);
    }
  };

  const wordCount = essay.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto pb-24">
      <header className="mb-8 md:mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className={`text-3xl md:text-4xl font-black tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Writing Coach</h2>
          <p className="text-slate-400 mt-2 text-sm md:text-lg">{L('Оценка вашего эссе по критериям IELTS', 'Эссеңізді IELTS критерийлері бойынша бағалау', 'Your essay scored against IELTS criteria', 'Dein Aufsatz wird nach IELTS-Kriterien bewertet')}</p>
        </div>
        <div className={`flex rounded-xl border p-1.5 self-start shadow-inner ${theme === 'dark' ? 'bg-[#1e293b] border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
          <button 
            onClick={() => { setTask('Task 1'); setTopic(null); setFeedback(null); setEssay(''); }}
            className={`px-4 md:px-6 py-2 rounded-lg text-xs md:text-sm font-bold transition-all ${task === 'Task 1' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400'}`}
          >
            Task 1
          </button>
          <button 
            onClick={() => { setTask('Task 2'); setTopic(null); setFeedback(null); setEssay(''); }}
            className={`px-4 md:px-6 py-2 rounded-lg text-xs md:text-sm font-bold transition-all ${task === 'Task 2' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400'}`}
          >
            Task 2
          </button>
        </div>
      </header>

      <div className={`mb-8 p-6 md:p-10 rounded-2xl md:rounded-[3rem] border ${theme === 'dark' ? 'bg-[#1e293b]/30 border-slate-800' : 'bg-white border-slate-200'} shadow-sm`}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <h3 className="text-lg md:text-xl font-bold flex items-center gap-3">
            <span className="text-blue-500">📄</span> {task}: {topic?.title || (isGeneratingTopic ? L('Загрузка...', 'Жүктелуде...', 'Loading...', 'Wird geladen...') : L('Задание', 'Тапсырма', 'Task', 'Aufgabe'))}
          </h3>
          <button 
            onClick={handleGenerateTopic}
            disabled={isGeneratingTopic}
            className="text-[10px] md:text-sm font-black text-blue-500 hover:text-blue-400 flex items-center gap-2 disabled:opacity-50 uppercase tracking-widest whitespace-nowrap"
          >
            {isGeneratingTopic ? L('Генерация...', 'Жасалуда...', 'Generating...', 'Wird erstellt...') : L('Получить тему ✨', 'Тақырып алу ✨', 'Get a topic ✨', 'Thema holen ✨')}
          </button>
        </div>
        <AnimatePresence mode="wait">
          {topic ? (
            <motion.div 
              key="topic-content"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 md:p-6 rounded-2xl border-l-4 border-blue-500 ${theme === 'dark' ? 'bg-slate-900/50' : 'bg-blue-50/50'}`}
            >
              <p className={`text-sm md:text-lg leading-relaxed ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                {topic.prompt}
              </p>
              {task === 'Task 1' && topic.chartType && (
                <div className={`mt-6 p-4 md:p-6 rounded-xl border ${theme === 'dark' ? 'bg-slate-800/60 border-slate-700' : 'bg-white border-slate-200'}`}>
                  <Task1Chart
                    chartType={topic.chartType}
                    xLabels={topic.xLabels}
                    series={topic.series}
                    pieData={topic.pieData}
                    columns={topic.columns}
                    rows={topic.rows}
                    theme={theme}
                  />
                </div>
              )}
            </motion.div>
          ) : !isGeneratingTopic && (
            <div key="topic-empty" className="py-6 md:py-10 text-center opacity-30">
              <p className="italic text-sm">{L('Нажмите кнопку выше, чтобы AI сгенерировал задание.', 'AI тапсырма жасауы үшін жоғарыдағы батырманы басыңыз.', 'Press the button above to have AI generate a task.', 'Drücke den Button oben, damit die KI eine Aufgabe erstellt.')}</p>
            </div>
          )}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-10 items-start">
        <div className="space-y-6">
          <div className={`rounded-2xl md:rounded-3xl border shadow-2xl overflow-hidden ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'}`}>
            <div className={`px-4 md:px-6 py-3 border-b flex justify-between items-center ${theme === 'dark' ? 'border-slate-800 bg-slate-800/30' : 'border-slate-100 bg-slate-50'}`}>
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Essay Editor</span>
              <span className={`text-[10px] font-bold px-3 py-1 rounded-full ${wordCount >= (task === 'Task 2' ? 250 : 150) ? 'bg-green-500/20 text-green-500' : 'bg-orange-500/20 text-orange-500'}`}>
                {wordCount} Words
              </span>
            </div>
            <textarea
              value={essay}
              onChange={(e) => setEssay(e.target.value)}
              placeholder={L('Напишите ваше эссе здесь...', 'Эссеңізді осында жазыңыз...', 'Write your essay here...', 'Schreibe deinen Aufsatz hier...')}
              className={`w-full h-[400px] md:h-[550px] p-6 md:p-8 bg-transparent focus:outline-none resize-none leading-relaxed font-serif text-base md:text-lg ${theme === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}
            />
          </div>
          <button
            onClick={handleSubmit}
            disabled={loading || essay.length < 30}
            className="w-full bg-[#0096d1] text-white py-4 md:py-5 rounded-xl md:rounded-2xl font-black text-base md:text-lg hover:bg-blue-600 transition-all disabled:opacity-50 flex items-center justify-center gap-3 shadow-xl"
          >
            {loading ? (
              <><div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" /> {L('Анализируем...', 'Талдаудамыз...', 'Analysing...', 'Analysiere...')}</>
            ) : L('Проверить эссе 🚀', 'Эссені тексеру 🚀', 'Check essay 🚀', 'Aufsatz prüfen 🚀')}
          </button>
        </div>

        <div id="feedback-result" className="space-y-8">
          <AnimatePresence mode="wait">
            {!feedback && !loading && (
              <motion.div 
                key="empty-feedback"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className={`border-2 border-dashed rounded-2xl md:rounded-[2.5rem] h-[300px] md:h-[650px] flex flex-col items-center justify-center text-center p-8 ${theme === 'dark' ? 'bg-[#1e293b]/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}
              >
                <div className="w-16 h-16 md:w-24 md:h-24 bg-blue-500/10 rounded-2xl flex items-center justify-center text-3xl md:text-5xl mb-6 md:mb-8">📊</div>
                <h4 className="text-xl md:text-2xl font-bold opacity-30 uppercase tracking-tighter">{L('Ожидание эссе', 'Эссе күтілуде', 'Waiting for essay', 'Warte auf Aufsatz')}</h4>
                <p className="opacity-30 mt-2 md:mt-4 max-w-xs text-xs md:text-base">{L('Напишите текст и нажмите "Проверить", чтобы получить оценку.', 'Мәтін жазыңыз және баға алу үшін "Тексеру" батырмасын басыңыз.', 'Write your text and press "Check" to get a score.', 'Schreibe deinen Text und drücke "Prüfen", um eine Bewertung zu erhalten.')}</p>
              </motion.div>
            )}

            {loading && (
              <motion.div 
                key="loading-feedback"
                className={`rounded-2xl md:rounded-[2.5rem] h-[400px] md:h-[650px] flex flex-col items-center justify-center p-8 ${theme === 'dark' ? 'bg-[#1e293b]/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}
              >
                <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-6" />
                <p className="font-bold opacity-50 text-center">{L('Gemini изучает вашу работу... Это займет около 10-15 секунд.', 'Gemini сіздің жұмысыңызды талдайды... Бұл шамамен 10-15 секунд алады.', 'Gemini is reviewing your work... This takes about 10-15 seconds.', 'Gemini prüft deine Arbeit... Das dauert etwa 10-15 Sekunden.')}</p>
              </motion.div>
            )}

            {feedback && (
              <motion.div 
                key="feedback-data"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6 md:space-y-8"
              >
                <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white rounded-2xl md:rounded-[2.5rem] p-6 md:p-10 shadow-2xl relative overflow-hidden">
                  <p className="text-blue-100 text-[10px] md:text-xs font-black uppercase tracking-[0.3em] opacity-80">Estimated Band Score</p>
                  <p className="text-6xl md:text-8xl font-black mt-2 md:mt-4">{feedback.bandScore}</p>
                  <div className="mt-6 md:mt-8 p-4 md:p-6 bg-black/20 rounded-xl md:rounded-2xl border border-white/10">
                    <p className="text-xs md:text-sm leading-relaxed text-blue-50 font-medium italic">"{feedback.overallComments}"</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                  <CriteriaCard label="Task Response" text={feedback.taskResponse} theme={theme} />
                  <CriteriaCard label="Coherence" text={feedback.coherenceAndCohesion} theme={theme} />
                  <CriteriaCard label="Vocabulary" text={feedback.lexicalResource} theme={theme} />
                  <CriteriaCard label="Grammar" text={feedback.grammaticalRangeAndAccuracy} theme={theme} />
                </div>

                {feedback.corrections && feedback.corrections.length > 0 && (
                  <div className={`rounded-2xl md:rounded-3xl border p-5 md:p-8 ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <h4 className="font-black text-sm md:text-base mb-5 flex items-center gap-2">
                      <span>✏️</span> {L('Ваши ошибки и исправления', 'Сіздің қателеріңіз бен түзетулер', 'Your mistakes and corrections', 'Deine Fehler und Korrekturen')} ({feedback.corrections.length})
                    </h4>
                    <div className="space-y-4">
                      {feedback.corrections.map((c, i) => (
                        <div key={i} className={`p-4 rounded-xl border ${theme === 'dark' ? 'bg-slate-900/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${theme === 'dark' ? 'bg-red-500/20 text-red-400' : 'bg-red-100 text-red-600'}`}>
                              {L('Было', 'Болғаны', 'Was', 'Vorher')}
                            </span>
                            <p className={`text-sm font-bold line-through decoration-red-400/70 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                              {c.original}
                            </p>
                          </div>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${theme === 'dark' ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700'}`}>
                              {L('Стало', 'Болды', 'Now', 'Jetzt')}
                            </span>
                            <p className="text-sm font-bold text-green-500">
                              {c.suggested}
                            </p>
                          </div>
                          {c.explanation && (
                            <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                              💡 {c.explanation}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

const CriteriaCard: React.FC<{label: string, text: string, theme: string}> = ({ label, text, theme }) => (
  <div className={`p-4 md:p-6 rounded-xl md:rounded-2xl border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
    <h5 className="font-black text-blue-400 text-[8px] md:text-[10px] uppercase tracking-widest mb-2 md:mb-3">{label}</h5>
    <p className="text-[10px] md:text-xs opacity-80 leading-relaxed font-medium">{text}</p>
  </div>
);

export default WritingCoach;
