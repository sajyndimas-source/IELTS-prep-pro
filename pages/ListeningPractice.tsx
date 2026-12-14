
import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { generateListeningTask, generateSpeech } from '../services/geminiService';
import { applyTextHighlight, clearTextHighlight } from '../services/highlight';
import { decode, decodeAudioData } from '../services/audioUtils';
import { tr } from '../utils/i18n';

const ListeningPractice: React.FC = () => {
  const { theme, language } = useApp();
  const L = (ru: string, kk: string, en: string, de: string) => tr(language, ru, kk, en, de);
  const [loading, setLoading] = useState(false);
  const [task, setTask] = useState<any | null>(null);
  const [audio, setAudio] = useState<{ data: string; mimeType: string } | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const startTask = async (difficulty: string) => {
    setLoading(true);
    setIsSubmitted(false);
    setAnswers({});
    setAudio(null);
    clearTextHighlight();
    try {
      const newTask = await generateListeningTask(difficulty);
      setTask(newTask);
      setAudioLoading(true);
      generateSpeech(newTask.transcript, newTask.isDialogue, difficulty)
        .then(setAudio)
        .catch((e) => {
          console.error(e);
          setAudio(null); // fall back to browser speechSynthesis on play
        })
        .finally(() => setAudioLoading(false));
    } catch (e) {
      console.error(e);
      alert(L('Не удалось загрузить задание. Попробуйте еще раз.', 'Тапсырманы жүктеу мүмкін болмады. Қайталап көріңіз.', 'Failed to load the task. Please try again.', 'Aufgabe konnte nicht geladen werden. Bitte erneut versuchen.'));
    } finally {
      setLoading(false);
    }
  };

  const playAudio = async () => {
    if (audioLoading) return;
    if (isPlaying) {
      sourceRef.current?.stop();
      if ('speechSynthesis' in window) speechSynthesis.cancel();
      setIsPlaying(false);
      return;
    }
    if (!audio || !task) {
      // Browser TTS fallback when Gemini audio is unavailable
      if (!task || !('speechSynthesis' in window)) return;
      speechSynthesis.cancel();
      setIsPlaying(true);
      const u = new SpeechSynthesisUtterance(task.transcript);
      u.lang = 'en-US'; u.rate = 0.95;
      u.onend = () => setIsPlaying(false);
      speechSynthesis.speak(u);
      return;
    }
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const ctx = audioContextRef.current;
    if (ctx.state === 'suspended') await ctx.resume();
    const bytes = decode(audio.data);
    const isPcm = /pcm|l16/i.test(audio.mimeType);
    const buffer = isPcm
      ? await decodeAudioData(bytes, ctx, 24000, 1)
      : await ctx.decodeAudioData(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => setIsPlaying(false);
    source.start(0);
    sourceRef.current = source;
    setIsPlaying(true);
  };

  const normalize = (s: string) => (s || '').trim().toLowerCase().replace(/\s+/g, ' ');

  const isCorrect = (q: any) => q.type === 'completion'
    ? normalize(answers[q.id]) === normalize(q.correctAnswer)
    : answers[q.id] === q.correctAnswer;

  const submitAnswers = () => {
    if (!task) return;
    const correct = task.questions.filter(isCorrect).length;
    setScore(correct);
    setIsSubmitted(true);
  };

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 md:p-10 text-center">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2 }} className="text-5xl md:text-6xl mb-6">🎧</motion.div>
      <h2 className="text-xl md:text-2xl font-black">{L('AI подбирает голоса и настраивает акцент...', 'AI дауыс таңдап, акцентті баптайды...', 'AI is picking voices and tuning the accent...', 'KI wählt Stimmen und stimmt den Akzent ein...')}</h2>
      <p className="opacity-50 mt-2 text-sm">{L('Генерация IELTS аудио секции', 'IELTS аудио бөлімі жасалуда', 'Generating IELTS audio section', 'IELTS-Audioabschnitt wird erstellt')}</p>
    </div>
  );

  if (!task) return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-12 md:py-24 text-center">
      <h2 className="text-3xl md:text-4xl font-black mb-8 md:mb-12">IELTS Listening Lab 🎧</h2>
      <p className="mb-8 md:mb-12 opacity-60 max-w-xl mx-auto text-base md:text-lg">{L('Каждая секция генерируется индивидуально с разными голосами и скоростью речи.', 'Әр бөлім әртүрлі дауыс пен сөйлеу жылдамдығымен жеке жасалады.', 'Each section is generated individually with different voices and speech speed.', 'Jeder Abschnitt wird individuell mit verschiedenen Stimmen und Tempi erstellt.')}</p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6">
        {[
          { id: 'Easy', label: 'Section 1', desc: 'Slow, Monologue' },
          { id: 'Medium', label: 'Section 2-3', desc: 'Natural, Dialogue' },
          { id: 'Hard', label: 'Section 4', desc: 'Fast, Academic' }
        ].map(lvl => (
          <button key={lvl.id} onClick={() => startTask(lvl.id)} className={`group p-6 md:p-10 rounded-2xl md:rounded-[2.5rem] border-2 flex flex-col items-center gap-4 transition-all ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800 hover:border-blue-500' : 'bg-white border-slate-200 hover:border-blue-500 shadow-xl'}`}>
            <span className="text-2xl md:text-3xl group-hover:scale-125 transition-transform">🎯</span>
            <div>
              <p className="font-black text-xl md:text-2xl mb-1">{lvl.label}</p>
              <p className="text-[10px] font-bold opacity-40 uppercase tracking-widest">{lvl.desc}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-8 md:py-12">
      <header className="mb-8 md:mb-12 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <button onClick={() => { sourceRef.current?.stop(); setIsPlaying(false); setTask(null); }} className="text-[10px] font-black opacity-40 hover:opacity-100 uppercase tracking-widest mb-2 flex items-center gap-2">
            <span>←</span> {L('В меню', 'Мәзірге', 'To menu', 'Zum Menü')}
          </button>
          <h2 className="text-2xl md:text-3xl font-black">{task.title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={applyTextHighlight} title={L('Выделить текст', 'Мәтінді белгілеу', 'Highlight text', 'Text markieren')} className="w-10 h-10 rounded-xl bg-slate-500/10 hover:bg-yellow-400 hover:text-black transition-all text-lg">🖍️</button>
          <button onClick={clearTextHighlight} title={L('Убрать выделение', 'Белгілеуді өшіру', 'Remove highlight', 'Markierung entfernen')} className="w-10 h-10 rounded-xl bg-slate-500/10 hover:bg-red-500 hover:text-white transition-all text-sm font-black">✕</button>
          {isSubmitted && <div className="bg-blue-600 text-white px-6 py-2 rounded-xl font-black text-lg shadow-xl">Score: {score}/{task.questions.length}</div>}
        </div>
      </header>

      <div className={`p-6 md:p-12 rounded-2xl md:rounded-[3.5rem] border mb-8 md:mb-12 flex flex-col md:flex-row items-center gap-6 md:gap-10 ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-2xl'}`}>
        <button onClick={playAudio} disabled={audioLoading} className={`w-20 h-20 md:w-28 md:h-28 rounded-full flex items-center justify-center text-3xl md:text-4xl shadow-2xl transition-all shrink-0 ${isPlaying ? 'bg-red-500 scale-95' : 'bg-blue-600 hover:scale-110 shadow-blue-500/30'} ${audioLoading ? 'opacity-50 cursor-wait' : ''}`}>
          {audioLoading ? '⏳' : isPlaying ? '⏹️' : '▶️'}
        </button>
        <div className="flex-1 space-y-4 text-center md:text-left">
          <div className="flex flex-wrap justify-center md:justify-start gap-2 md:gap-3">
             <span className="px-2 md:px-3 py-1 bg-blue-500/10 text-blue-500 rounded-lg text-[8px] md:text-[10px] font-black uppercase tracking-widest border border-blue-500/20">Section {task.section}</span>
             <span className="px-2 md:px-3 py-1 bg-purple-500/10 text-purple-500 rounded-lg text-[8px] md:text-[10px] font-black uppercase tracking-widest border border-purple-500/20">{task.accent} {L('Акцент', 'Акцент', 'Accent', 'Akzent')}</span>
             <span className="px-2 md:px-3 py-1 bg-orange-500/10 text-orange-500 rounded-lg text-[8px] md:text-[10px] font-black uppercase tracking-widest border border-orange-500/20">{task.isDialogue ? L('2 спикера', '2 сөйлеуші', '2 Speakers', '2 Sprecher') : L('1 спикер', '1 сөйлеуші', '1 Speaker', '1 Sprecher')}</span>
          </div>
          <p className="font-bold text-sm md:text-lg leading-relaxed opacity-80">
            {audioLoading ? L('Генерация аудио...', 'Аудио жасалуда...', 'Generating audio...', 'Audio wird erstellt...') : isPlaying ? L('Пожалуйста, слушайте внимательно.', 'Зейін салып тыңдаңыз.', 'Please listen carefully.', 'Bitte aufmerksam zuhören.') : L('Нажмите кнопку, чтобы начать прослушивание.', 'Тыңдауды бастау үшін батырманы басыңыз.', 'Press the button to start listening.', 'Drücke den Button, um das Anhören zu starten.')}
          </p>
        </div>
      </div>

      <div className="space-y-4 md:space-y-6">
        {task.questions.map((q: any, idx: number) => (
          <div key={q.id} className={`p-6 md:p-8 rounded-2xl md:rounded-[2.5rem] border transition-all ${isSubmitted ? (isCorrect(q) ? 'border-green-500 bg-green-500/5' : 'border-red-500 bg-red-500/5') : (theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200')}`}>
            <div className="flex items-center gap-3 mb-3">
              <span className="px-2 py-0.5 rounded-md bg-slate-500/10 text-[9px] font-black uppercase tracking-widest opacity-60">
                {q.type === 'tfng' ? 'True / False / Not Given' : q.type === 'completion' ? 'Complete the sentence' : 'Multiple choice'}
              </span>
            </div>
            <p className="font-bold mb-4 md:mb-6 text-lg md:text-xl tracking-tight">{idx + 1}. {q.question}</p>
            {q.type === 'completion' ? (
              <input
                type="text"
                disabled={isSubmitted}
                value={answers[q.id] || ''}
                onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                placeholder="Type the missing word(s)..."
                className={`w-full p-4 md:p-5 rounded-xl md:rounded-2xl border text-sm font-bold outline-none transition-all ${isSubmitted ? (isCorrect(q) ? 'border-green-500 bg-green-500/10' : 'border-red-500 bg-red-500/10') : (theme === 'dark' ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400')}`}
              />
            ) : (
            <div className="grid grid-cols-1 gap-2 md:gap-3">
              {q.options?.map((opt: any) => (
                <button 
                  key={opt.id} 
                  disabled={isSubmitted} 
                  onClick={() => setAnswers({...answers, [q.id]: opt.id})} 
                  className={`p-4 md:p-5 rounded-xl md:rounded-2xl border text-sm font-bold transition-all text-left flex items-center gap-3 ${answers[q.id] === opt.id ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : (theme === 'dark' ? 'border-slate-700 hover:bg-slate-700/50' : 'border-slate-200 hover:bg-slate-50')}`}
                >
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${answers[q.id] === opt.id ? 'bg-white/20' : 'bg-slate-500/10'}`}>{opt.id}</span>
                  {opt.text}
                </button>
              ))}
            </div>
            )}
            {isSubmitted && !isCorrect(q) && <p className="mt-4 text-[10px] font-black text-green-500 uppercase tracking-widest">{L('Правильный ответ', 'Дұрыс жауап', 'Correct answer', 'Richtige Antwort')}: {q.correctAnswer}</p>}
          </div>
        ))}
      </div>

      {!isSubmitted ? (
        <button onClick={submitAnswers} disabled={Object.keys(answers).length < task.questions.length} className="w-full mt-8 md:mt-12 bg-blue-600 text-white py-4 md:py-6 rounded-2xl md:rounded-3xl font-black text-xl md:text-2xl shadow-xl hover:bg-blue-700 disabled:opacity-20 transition-all active:scale-95">{L('Проверить ответы 🚀', 'Жауаптарды тексеру 🚀', 'Check answers 🚀', 'Antworten prüfen 🚀')}</button>
      ) : (
        <div className="flex flex-col sm:flex-row gap-3 md:gap-4 mt-8 md:mt-12">
          <button onClick={() => setTask(null)} className="flex-1 bg-slate-800 text-white py-4 md:py-6 rounded-2xl md:rounded-3xl font-black text-lg md:text-xl hover:bg-slate-700 transition-all">{L('Новое задание 🔄', 'Жаңа тапсырма 🔄', 'New task 🔄', 'Neue Aufgabe 🔄')}</button>
          <button onClick={() => setIsSubmitted(false)} className="flex-1 border-2 border-slate-800 py-4 md:py-6 rounded-2xl md:rounded-3xl font-black text-lg md:text-xl hover:bg-slate-500/5 transition-all">{L('Посмотреть ответы', 'Жауаптарды көру', 'View answers', 'Antworten ansehen')}</button>
        </div>
      )}
    </div>
  );
};

export default ListeningPractice;
