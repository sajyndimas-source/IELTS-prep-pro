
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { generateVocabTopic, generateGrammarTopic } from '../services/geminiService';
import { VocabItem } from '../types';
import { langName } from '../utils/i18n';

const GrammarVocab: React.FC = () => {
  const { theme, language, userKey, syncProgress } = useApp();
  const [mode, setMode] = useState<'Vocab' | 'Grammar'>('Vocab');
  const [activeTopic, setActiveTopic] = useState<string | null>(null);
  const [dataList, setDataList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [unknownWords, setUnknownWords] = useState<VocabItem[]>(() => {
    try { return JSON.parse(localStorage.getItem(`unknownVocab_${userKey}`) || localStorage.getItem('unknownVocab') || '[]'); } catch { return []; }
  });

  useEffect(() => {
    localStorage.setItem(`unknownVocab_${userKey}`, JSON.stringify(unknownWords));
    const t = setTimeout(syncProgress, 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unknownWords, userKey]);

  const markKnown = (item: VocabItem) => {
    setUnknownWords(prev => prev.filter(w => w.word !== item.word));
  };

  const markUnknown = (item: VocabItem) => {
    setUnknownWords(prev => prev.some(w => w.word === item.word) ? prev : [...prev, item]);
  };

  const t = {
    ru: {
      title: "Grammar & Vocab 📘",
      subtitle: "Изучайте правила и продвинутые слова с объяснением от AI",
      selectTopic: "Выберите тему",
      loading: "AI подбирает лучшие материалы...",
      instruction: "Наведите курсор на карточку, чтобы увидеть детали.",
      empty: "Выберите тему слева, чтобы начать изучение",
      tabs: { vocab: "Словарный запас", grammar: "Грамматика" },
      vocabTopics: [
        { title: "Образование", key: "Education", icon: "🎓" },
        { title: "Технологии", key: "Technology", icon: "💻" },
        { title: "Экология", key: "Environment", icon: "🌿" },
        { title: "Общество", key: "Society", icon: "👥" },
        { title: "Здоровье", key: "Health", icon: "🏥" },
        { title: "Бизнес", key: "Business", icon: "💼" },
        { title: "Искусство", key: "Art", icon: "🎨" },
        { title: "Путешествия", key: "Travel", icon: "✈️" }
      ],
      grammarTopics: [
        { title: "Tenses (Времена)", key: "Tenses", icon: "⏳" },
        { title: "Passive Voice", key: "Passive Voice", icon: "🔄" },
        { title: "Conditionals", key: "Conditionals", icon: "❓" },
        { title: "Relative Clauses", key: "Relative Clauses", icon: "🔗" },
        { title: "Modals", key: "Modal Verbs", icon: "💡" },
        { title: "Articles", key: "Articles", icon: "📝" },
        { title: "Prepositions", key: "Prepositions", icon: "📍" },
        { title: "Complex Sentences", key: "Complex Structures", icon: "🏗️" }
      ],
      review: "Слова для повторения",
      clearAll: "Очистить всё",
      know: "Знаю",
      dontKnow: "Не знаю",
      explanation: "Объяснение",
      example: "Пример"
    },
    kk: {
      title: "Грамматика және Сөздік 📘",
      subtitle: "AI көмегімен күрделі сөздер мен ережелерді үйреніңіз",
      selectTopic: "Тақырыпты таңдаңыз",
      loading: "AI сіз үшін ең жақсы материалдарды таңдауда...",
      instruction: "Мәліметтерді көру үшін курсорды үстіне апарыңыз.",
      empty: "Оқуды бастау үшін сол жақтан тақырыпты таңдаңыз",
      tabs: { vocab: "Сөздік қор", grammar: "Грамматика" },
      vocabTopics: [
        { title: "Білім", key: "Education", icon: "🎓" },
        { title: "Технология", key: "Technology", icon: "💻" },
        { title: "Экология", key: "Environment", icon: "🌿" },
        { title: "Қоғам", key: "Society", icon: "👥" },
        { title: "Денсаулық", key: "Health", icon: "🏥" },
        { title: "Бизнес", key: "Business", icon: "💼" },
        { title: "Өнер", key: "Art", icon: "🎨" },
        { title: "Саяхат", key: "Travel", icon: "✈️" }
      ],
      grammarTopics: [
        { title: "Шақтар (Tenses)", key: "Tenses", icon: "⏳" },
        { title: "Ырықсыз етіс", key: "Passive Voice", icon: "🔄" },
        { title: "Шартты сөйлемдер", key: "Conditionals", icon: "❓" },
        { title: "Салыстырмалы сөйлем", key: "Relative Clauses", icon: "🔗" },
        { title: "Модальді етістіктер", key: "Modal Verbs", icon: "💡" },
        { title: "Артикльдер", key: "Articles", icon: "📝" },
        { title: "Предлогтар", key: "Prepositions", icon: "📍" },
        { title: "Күрделі құрылымдар", key: "Complex Structures", icon: "🏗️" }
      ],
      review: "Қайталау словамдары",
      clearAll: "Барлығын тазалау",
      know: "Білемін",
      dontKnow: "Білмеймін",
      explanation: "Түсіндірме",
      example: "Мысал"
    },
    en: {
      title: "Grammar & Vocab 📘",
      subtitle: "Learn advanced words and rules with AI explanations",
      selectTopic: "Select a topic",
      loading: "AI is picking the best materials...",
      instruction: "Hover over a card to see details.",
      empty: "Select a topic on the left to start learning",
      tabs: { vocab: "Vocabulary", grammar: "Grammar" },
      vocabTopics: [
        { title: "Education", key: "Education", icon: "🎓" },
        { title: "Technology", key: "Technology", icon: "💻" },
        { title: "Environment", key: "Environment", icon: "🌿" },
        { title: "Society", key: "Society", icon: "👥" },
        { title: "Health", key: "Health", icon: "🏥" },
        { title: "Business", key: "Business", icon: "💼" },
        { title: "Art", key: "Art", icon: "🎨" },
        { title: "Travel", key: "Travel", icon: "✈️" }
      ],
      grammarTopics: [
        { title: "Tenses", key: "Tenses", icon: "⏳" },
        { title: "Passive Voice", key: "Passive Voice", icon: "🔄" },
        { title: "Conditionals", key: "Conditionals", icon: "❓" },
        { title: "Relative Clauses", key: "Relative Clauses", icon: "🔗" },
        { title: "Modals", key: "Modal Verbs", icon: "💡" },
        { title: "Articles", key: "Articles", icon: "📝" },
        { title: "Prepositions", key: "Prepositions", icon: "📍" },
        { title: "Complex Sentences", key: "Complex Structures", icon: "🏗️" }
      ],
      review: "Words to review",
      clearAll: "Clear all",
      know: "I know it",
      dontKnow: "I don't know",
      explanation: "Explanation",
      example: "Example"
    },
    de: {
      title: "Grammatik & Wortschatz 📘",
      subtitle: "Lerne fortgeschrittene Wörter und Regeln mit KI-Erklärungen",
      selectTopic: "Thema auswählen",
      loading: "KI wählt die besten Materialien...",
      instruction: "Fahre mit der Maus über eine Karte, um Details zu sehen.",
      empty: "Wähle links ein Thema, um zu beginnen",
      tabs: { vocab: "Wortschatz", grammar: "Grammatik" },
      vocabTopics: [
        { title: "Bildung", key: "Education", icon: "🎓" },
        { title: "Technologie", key: "Technology", icon: "💻" },
        { title: "Umwelt", key: "Environment", icon: "🌿" },
        { title: "Gesellschaft", key: "Society", icon: "👥" },
        { title: "Gesundheit", key: "Health", icon: "🏥" },
        { title: "Business", key: "Business", icon: "💼" },
        { title: "Kunst", key: "Art", icon: "🎨" },
        { title: "Reisen", key: "Travel", icon: "✈️" }
      ],
      grammarTopics: [
        { title: "Zeiten (Tenses)", key: "Tenses", icon: "⏳" },
        { title: "Passiv", key: "Passive Voice", icon: "🔄" },
        { title: "Konditionalsätze", key: "Conditionals", icon: "❓" },
        { title: "Relativsätze", key: "Relative Clauses", icon: "🔗" },
        { title: "Modalverben", key: "Modal Verbs", icon: "💡" },
        { title: "Artikel", key: "Articles", icon: "📝" },
        { title: "Präpositionen", key: "Prepositions", icon: "📍" },
        { title: "Komplexe Strukturen", key: "Complex Structures", icon: "🏗️" }
      ],
      review: "Wörter zum Wiederholen",
      clearAll: "Alle löschen",
      know: "Kennt",
      dontKnow: "Kennt nicht",
      explanation: "Erklärung",
      example: "Beispiel"
    }
  }[language];

  const handleLearnTopic = async (topicKey: string) => {
    setActiveTopic(topicKey);
    setLoading(true);
    setDataList([]);
    try {
      const data = mode === 'Vocab'
        ? await generateVocabTopic(topicKey, langName(language))
        : await generateGrammarTopic(topicKey, langName(language));
      setDataList(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const currentTopics = mode === 'Vocab' ? t.vocabTopics : t.grammarTopics;

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <header className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h2 className={`text-4xl font-black mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{t.title}</h2>
          <p className="opacity-50 font-medium">{t.subtitle}</p>
        </div>
        <div className={`flex rounded-2xl p-1.5 border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
          <button 
            onClick={() => { setMode('Vocab'); setDataList([]); setActiveTopic(null); }}
            className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${mode === 'Vocab' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500'}`}
          >
            {t.tabs.vocab}{unknownWords.length > 0 ? ` (${unknownWords.length})` : ''}
          </button>
          <button 
            onClick={() => { setMode('Grammar'); setDataList([]); setActiveTopic(null); }}
            className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${mode === 'Grammar' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500'}`}
          >
            {t.tabs.grammar}
          </button>
        </div>
      </header>

      {mode === 'Vocab' && unknownWords.length > 0 && (
        <div className="mb-10">
          <div className="flex items-center justify-between mb-4 ml-2">
            <h3 className="text-xs font-black uppercase tracking-widest text-orange-500">🔁 {t.review} ({unknownWords.length})</h3>
            <button onClick={() => setUnknownWords([])} className="text-[10px] font-black uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity">
              {t.clearAll}
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
            {unknownWords.map(item => (
              <div key={item.word} className={`shrink-0 w-56 p-4 rounded-2xl border ${theme === 'dark' ? 'bg-[#1e293b] border-orange-500/30' : 'bg-orange-50 border-orange-200'}`}>
                <p className="font-black text-sm mb-1">{item.word}</p>
                <p className={`text-[11px] leading-snug mb-3 line-clamp-2 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>{item.explanation}</p>
                <button
                  onClick={() => markKnown(item)}
                  className="w-full py-2 rounded-xl bg-green-500 text-white text-[10px] font-black uppercase tracking-widest hover:bg-green-600 transition-colors"
                >
                  ✓ {t.know}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-1">
          <h3 className="text-xs font-black uppercase tracking-widest opacity-50 mb-6 ml-2">{t.selectTopic}</h3>
          <div className="grid grid-cols-1 gap-2 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
            {currentTopics.map(topic => (
              <button
                key={topic.key}
                onClick={() => handleLearnTopic(topic.key)}
                className={`flex items-center gap-4 p-4 rounded-xl border transition-all text-left ${activeTopic === topic.key ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : (theme === 'dark' ? 'bg-[#1e293b] border-slate-800 hover:border-slate-700' : 'bg-white border-slate-200 hover:bg-slate-50')}`}
              >
                <span className="text-xl">{topic.icon}</span>
                <span className="font-bold text-sm">{topic.title}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3">
          {loading ? (
            <div className="h-[400px] flex flex-col items-center justify-center space-y-4">
              <div className="w-10 h-10 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin" />
              <p className="font-bold opacity-50">{t.loading}</p>
            </div>
          ) : dataList.length > 0 ? (
            <div className="space-y-8">
              <h3 className="text-2xl font-black uppercase tracking-tighter text-blue-500">
                # {activeTopic} {mode === 'Vocab' ? 'Vocabulary' : 'Rules'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {dataList.map((item, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    onMouseEnter={() => setHoveredIndex(i)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    className={`relative h-44 rounded-[2rem] border transition-all cursor-help flex flex-col items-center justify-center p-6 text-center overflow-hidden ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}
                  >
                    <p className="text-[9px] font-black uppercase tracking-widest text-blue-500 mb-2">{mode === 'Vocab' ? 'Word' : 'Rule'} {i+1}</p>
                    <h4 className="text-lg font-black tracking-tight leading-tight">{mode === 'Vocab' ? item.word : item.rule}</h4>
                    
                    <AnimatePresence>
                      {hoveredIndex === i && (
                        <motion.div
                          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                          className={`absolute inset-x-0 top-0 bottom-14 z-20 p-5 rounded-t-[2rem] flex flex-col justify-start text-left overflow-y-auto bg-slate-900 text-white custom-scrollbar-small`}
                        >
                          <div className="mb-3">
                            <p className="text-[8px] font-black text-blue-400 uppercase mb-1 tracking-widest">{t.explanation}</p>
                            <p className="text-[11px] leading-tight opacity-90">{item.explanation}</p>
                          </div>
                          <div>
                            <p className="text-[8px] font-black text-blue-400 uppercase mb-1 tracking-widest">{t.example}</p>
                            <p className="text-[11px] italic leading-tight opacity-80">"{item.example}"</p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    {mode === 'Vocab' && (
                      <div className="absolute bottom-2 inset-x-3 z-30 flex gap-2">
                        <button
                          onClick={() => markKnown(item)}
                          className="flex-1 py-1.5 rounded-lg bg-green-500/90 hover:bg-green-500 text-white text-[9px] font-black uppercase tracking-widest transition-colors"
                        >
                          ✓ {t.know}
                        </button>
                        <button
                          onClick={() => markUnknown(item)}
                          className="flex-1 py-1.5 rounded-lg bg-red-500/90 hover:bg-red-500 text-white text-[9px] font-black uppercase tracking-widest transition-colors"
                        >
                          ? {t.dontKnow}
                        </button>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
              <p className="text-center text-[10px] opacity-40 italic">{t.instruction}</p>
            </div>
          ) : (
            <div className={`h-[500px] border-2 border-dashed rounded-[3rem] flex flex-col items-center justify-center p-12 text-center ${theme === 'dark' ? 'border-slate-800' : 'border-slate-200'} opacity-20`}>
              <span className="text-6xl mb-6">{mode === 'Vocab' ? '📖' : '🏗️'}</span>
              <p className="text-xl font-bold">{t.empty}</p>
            </div>
          )}
        </div>
      </div>
      <style>{`
        .custom-scrollbar-small::-webkit-scrollbar { width: 3px; }
        .custom-scrollbar-small::-webkit-scrollbar-thumb { background: rgba(59, 130, 246, 0.4); border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default GrammarVocab;
