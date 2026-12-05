
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { generateListeningTask } from '../services/geminiService';

const ListeningPractice: React.FC = () => {
  const { theme } = useApp();
  const [loading, setLoading] = useState(false);
  const [task, setTask] = useState<any | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [difficulty, setDifficulty] = useState<string>('Medium');

  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const accentRef = useRef('');
  const segmentsRef = useRef<{ speaker: string; text: string }[]>([]);
  const speakerVoicesRef = useRef<Map<string, SpeechSynthesisVoice>>(new Map());
  const segmentIndexRef = useRef(0);
  const stoppedRef = useRef(false);

  const speechRate = (difficulty: string) => difficulty === 'Easy' ? 0.85 : difficulty === 'Hard' ? 1.15 : 1.0;

  useEffect(() => {
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis?.getVoices().filter(v => v.lang.toLowerCase().startsWith('en')) || [];
    };
    loadVoices();
    window.speechSynthesis && (window.speechSynthesis.onvoiceschanged = loadVoices);
    return () => window.speechSynthesis?.cancel();
  }, []);

  const parseTranscript = (transcript: string) => {
    const segments: { speaker: string; text: string }[] = [];
    for (const rawLine of transcript.split('\n')) {
      const line = rawLine.trim();
      if (!line) continue;
      const m = line.match(/^(Narrator|Interviewer|Candidate|Lecturer|Tutor|Man|Woman|Boy|Girl|Speaker\s*\d+|Student\s*\d+|Teacher|Guest\s*\d*)\s*[:\-–—]\s*(.+)$/i);
      if (m) {
        segments.push({ speaker: m[1].replace(/\s+/g, ' '), text: m[2].trim() });
      } else if (segments.length > 0) {
        segments[segments.length - 1].text += ' ' + line;
      } else {
        segments.push({ speaker: 'Narrator', text: line });
      }
    }
    return segments;
  };

  const voiceForSpeaker = (speaker: string): SpeechSynthesisVoice | undefined => {
    const map = speakerVoicesRef.current;
    if (map.has(speaker)) return map.get(speaker);
    const voices = voicesRef.current;
    if (!voices.length) return undefined;
    // prefer different accents: alternate en-GB / en-US style voices
    const used = new Set([...map.values()].map(v => v.name));
    let pool = voices.filter(v => !used.has(v.name));
    // prefer voices matching the task accent (British -> en-GB, American -> en-US)
    const wantGB = accentRef.current.toLowerCase().includes('british');
    const accentPool = pool.filter(v => wantGB ? v.lang.toLowerCase().startsWith('en-gb') : v.lang.toLowerCase().startsWith('en-us'));
    if (accentPool.length) pool = accentPool;
    const pick = pool[Math.floor(Math.random() * pool.length)] || voices[map.size % voices.length];
    map.set(speaker, pick);
    return pick;
  };

  const speakSegment = (index: number) => {
    if (stoppedRef.current || index >= segmentsRef.current.length) {
      setIsPlaying(false);
      return;
    }
    const seg = segmentsRef.current[index];
    const utterance = new SpeechSynthesisUtterance(seg.text);
    utterance.lang = 'en-US';
    utterance.rate = speechRate(difficulty);
    const voice = voiceForSpeaker(seg.speaker);
    if (voice) utterance.voice = voice;
    utterance.onend = () => speakSegment(index + 1);
    utterance.onerror = () => { if (!stoppedRef.current) speakSegment(index + 1); };
    window.speechSynthesis.speak(utterance);
  };

  const startTask = async (difficulty: string) => {
    setLoading(true);
    setIsSubmitted(false);
    setAnswers({});
    window.speechSynthesis?.cancel();
    stoppedRef.current = true;
    setIsPlaying(false);
    try {
      const newTask = await generateListeningTask(difficulty);
      setTask(newTask);
      setDifficulty(difficulty);
      accentRef.current = newTask.accent || '';
      segmentsRef.current = parseTranscript(newTask.transcript || '');
      speakerVoicesRef.current = new Map();
      segmentIndexRef.current = 0;
    } catch (e) {
      console.error(e);
      alert("Не удалось загрузить задание. Попробуйте еще раз.");
    } finally {
      setLoading(false);
    }
  };

  const playAudio = () => {
    if (!task || !window.speechSynthesis || !segmentsRef.current.length) return;
    if (isPlaying) {
      stoppedRef.current = true;
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      return;
    }
    stoppedRef.current = false;
    window.speechSynthesis.cancel();
    speakSegment(0);
    setIsPlaying(true);
  };

  const submitAnswers = () => {
    if (!task) return;
    let correct = 0;
    task.questions.forEach((q: any) => { if (answers[q.id] === q.correctAnswer) correct++; });
    setScore(correct);
    setIsSubmitted(true);
  };

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 md:p-10 text-center">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2 }} className="text-5xl md:text-6xl mb-6">🎧</motion.div>
      <h2 className="text-xl md:text-2xl font-black">AI подбирает голоса и настраивает акцент...</h2>
      <p className="opacity-50 mt-2 text-sm">Генерация IELTS аудио секции</p>
    </div>
  );

  if (!task) return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-12 md:py-24 text-center">
      <h2 className="text-3xl md:text-4xl font-black mb-8 md:mb-12">IELTS Listening Lab 🎧</h2>
      <p className="mb-8 md:mb-12 opacity-60 max-w-xl mx-auto text-base md:text-lg">Каждая секция генерируется индивидуально с разными голосами и скоростью речи.</p>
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
          <button onClick={() => { window.speechSynthesis?.cancel(); stoppedRef.current = true; setIsPlaying(false); setTask(null); }} className="text-[10px] font-black opacity-40 hover:opacity-100 uppercase tracking-widest mb-2 flex items-center gap-2">
            <span>←</span> В меню
          </button>
          <h2 className="text-2xl md:text-3xl font-black">{task.title}</h2>
        </div>
        {isSubmitted && <div className="bg-blue-600 text-white px-6 py-2 rounded-xl font-black text-lg shadow-xl">Score: {score}/{task.questions.length}</div>}
      </header>

      <div className={`p-6 md:p-12 rounded-2xl md:rounded-[3.5rem] border mb-8 md:mb-12 flex flex-col md:flex-row items-center gap-6 md:gap-10 ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-2xl'}`}>
        <button onClick={playAudio} className={`w-20 h-20 md:w-28 md:h-28 rounded-full flex items-center justify-center text-3xl md:text-4xl shadow-2xl transition-all shrink-0 ${isPlaying ? 'bg-red-500 scale-95' : 'bg-blue-600 hover:scale-110 shadow-blue-500/30'}`}>
          {isPlaying ? '⏹️' : '▶️'}
        </button>
        <div className="flex-1 space-y-4 text-center md:text-left">
          <div className="flex flex-wrap justify-center md:justify-start gap-2 md:gap-3">
             <span className="px-2 md:px-3 py-1 bg-blue-500/10 text-blue-500 rounded-lg text-[8px] md:text-[10px] font-black uppercase tracking-widest border border-blue-500/20">Section {task.section}</span>
             <span className="px-2 md:px-3 py-1 bg-purple-500/10 text-purple-500 rounded-lg text-[8px] md:text-[10px] font-black uppercase tracking-widest border border-purple-500/20">{task.accent} Accent</span>
             <span className="px-2 md:px-3 py-1 bg-orange-500/10 text-orange-500 rounded-lg text-[8px] md:text-[10px] font-black uppercase tracking-widest border border-orange-500/20">{task.isDialogue ? '2 Speakers' : '1 Speaker'}</span>
          </div>
          <p className="font-bold text-sm md:text-lg leading-relaxed opacity-80">
            {isPlaying ? 'Пожалуйста, слушайте внимательно.' : 'Нажмите кнопку, чтобы начать прослушивание.'}
          </p>
        </div>
      </div>

      <div className="space-y-4 md:space-y-6">
        {task.questions.map((q: any, idx: number) => (
          <div key={q.id} className={`p-6 md:p-8 rounded-2xl md:rounded-[2.5rem] border transition-all ${isSubmitted ? (answers[q.id] === q.correctAnswer ? 'border-green-500 bg-green-500/5' : 'border-red-500 bg-red-500/5') : (theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200')}`}>
            <p className="font-bold mb-4 md:mb-6 text-lg md:text-xl tracking-tight">{idx + 1}. {q.question}</p>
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
            {isSubmitted && answers[q.id] !== q.correctAnswer && <p className="mt-4 text-[10px] font-black text-green-500 uppercase tracking-widest">Правильный ответ: {q.correctAnswer}</p>}
          </div>
        ))}
      </div>

      {!isSubmitted ? (
        <button onClick={submitAnswers} disabled={Object.keys(answers).length < task.questions.length} className="w-full mt-8 md:mt-12 bg-blue-600 text-white py-4 md:py-6 rounded-2xl md:rounded-3xl font-black text-xl md:text-2xl shadow-xl hover:bg-blue-700 disabled:opacity-20 transition-all active:scale-95">Проверить ответы 🚀</button>
      ) : (
        <div className="flex flex-col sm:flex-row gap-3 md:gap-4 mt-8 md:mt-12">
          <button onClick={() => setTask(null)} className="flex-1 bg-slate-800 text-white py-4 md:py-6 rounded-2xl md:rounded-3xl font-black text-lg md:text-xl hover:bg-slate-700 transition-all">Новое задание 🔄</button>
          <button onClick={() => setIsSubmitted(false)} className="flex-1 border-2 border-slate-800 py-4 md:py-6 rounded-2xl md:rounded-3xl font-black text-lg md:text-xl hover:bg-slate-500/5 transition-all">Посмотреть ответы</button>
        </div>
      )}
    </div>
  );
};

export default ListeningPractice;
