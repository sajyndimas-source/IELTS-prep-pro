
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { askIELTSBuddy } from '../services/geminiService';
import { tr, langName } from '../utils/i18n';

const IELTSBuddy: React.FC = () => {
  const { theme, language } = useApp();
  const L = (ru: string, kk: string, en: string, de: string) => tr(language, ru, kk, en, de);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{role: 'user' | 'ai', text: string}[]>([
    { role: 'ai', text: L('Хоу-хоу-хоу! 🎄 Я твой IELTS Buddy. Чем могу помочь с подготовкой сегодня?', 'Хоу-хоу! 🎄 Мен сенің IELTS Buddy-ің. Бүгін дайндықта немен көмектесе аламын?', 'Ho-ho-ho! 🎄 I am your IELTS Buddy. How can I help with your prep today?', 'Ho-ho-ho! 🎄 Ich bin dein IELTS Buddy. Wie kann ich dir heute bei der Vorbereitung helfen?') }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    try {
      const aiResponse = await askIELTSBuddy(userMsg, langName(language));
      setMessages(prev => [...prev, { role: 'ai', text: aiResponse }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'ai', text: L('Ой, что-то пошло не так с интернетом у эльфов. Попробуй еще раз!', 'Ой, эльфтер интернетінде ақау туындады. Қайталап көріңіз!', 'Oops, something went wrong with the elves\' internet. Try again!', 'Hoppla, bei den Elfen stimmt das Internet nicht. Versuch es nochmal!') }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-8 right-8 z-[100]">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className={`mb-4 w-80 md:w-96 h-[500px] flex flex-col rounded-[2rem] border shadow-2xl overflow-hidden ${theme === 'dark' ? 'bg-[#1e293b] border-slate-700' : 'bg-white border-slate-200'}`}
          >
            <div className="p-4 bg-blue-600 text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🧝‍♂️</span>
                <div>
                  <h3 className="font-bold text-sm">{L('IELTS Помощник', 'IELTS Көмекші', 'IELTS Assistant', 'IELTS-Assistent')}</h3>
                  <p className="text-[10px] opacity-80">{L('Онлайн • Готов помочь', 'Онлайн • Көмектесуге дайын', 'Online • Ready to help', 'Online • Bereit zu helfen')}</p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="hover:bg-white/20 p-1 rounded-lg">✕</button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-opacity-50 custom-scrollbar">
              <AnimatePresence initial={false}>
                {messages.map((m, i) => (
                  <motion.div 
                    key={i} 
                    initial={{ opacity: 0, y: 10, x: m.role === 'user' ? 10 : -10 }}
                    animate={{ opacity: 1, y: 0, x: 0 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                    className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed shadow-sm ${
                      m.role === 'user' 
                        ? 'bg-blue-600 text-white rounded-tr-none' 
                        : (theme === 'dark' ? 'bg-slate-800 text-slate-200 rounded-tl-none border border-slate-700' : 'bg-white text-slate-800 rounded-tl-none border border-slate-200 shadow-slate-200/50')
                    }`}>
                      {m.text}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {loading && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start"
                >
                  <div className={`p-3 rounded-2xl rounded-tl-none border animate-pulse ${theme === 'dark' ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce"></div>
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce delay-100"></div>
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce delay-200"></div>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-slate-700">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder={L('Задай вопрос...', 'Сұрақ қойыңыз...', 'Ask a question...', 'Stelle eine Frage...')}
                  className={`flex-1 px-4 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${theme === 'dark' ? 'bg-slate-900 text-white shadow-inner' : 'bg-slate-100 text-slate-900'}`}
                />
                <button 
                  onClick={handleSend}
                  disabled={loading}
                  className="bg-blue-600 text-white p-2 rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  🚀
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="w-16 h-16 bg-blue-600 rounded-full shadow-2xl flex items-center justify-center text-3xl relative overflow-hidden group"
      >
        <span className="absolute -top-2 -right-2 text-xl group-hover:rotate-12 transition-transform">🎅</span>
        <span className="group-hover:scale-110 transition-transform">🧝‍♂️</span>
      </motion.button>
    </div>
  );
};

export default IELTSBuddy;
