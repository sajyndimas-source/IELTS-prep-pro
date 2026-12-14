import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { tr, langName } from '../utils/i18n';
import {
  generateReadingTask, generateListeningTask, generateWritingTopic,
  getWritingFeedback, generateSpeakingCard, generateSpeech
} from '../services/geminiService';
import { decode, decodeAudioData } from '../services/audioUtils';
import Task1Chart from '../components/Task1Chart';
import { ReadingTask, ListeningTask } from '../types';

const bandFromRaw = (raw: number, total: number) => {
  const p = (raw / total) * 40;
  if (p >= 39) return 9.0; if (p >= 37) return 8.5; if (p >= 35) return 8.0;
  if (p >= 32) return 7.5; if (p >= 30) return 7.0; if (p >= 26) return 6.5;
  if (p >= 23) return 6.0; if (p >= 18) return 5.5; if (p >= 15) return 5.0;
  if (p >= 13) return 4.5; if (p >= 10) return 4.0; return 3.5;
};

const SECTIONS = [
  { id: 'reading', name: 'Reading', mins: 60, qs: 40 },
  { id: 'listening', name: 'Listening', mins: 40, qs: 40 },
  { id: 'writing', name: 'Writing', mins: 60, qs: 2 },
  { id: 'speaking', name: 'Speaking', mins: 15, qs: 3 },
];

const Timer: React.FC<{ seconds: number; onEnd: () => void; label: string; theme: string }> = ({ seconds, onEnd, label, theme }) => {
  const [left, setLeft] = useState(seconds);
  const ended = useRef(false);
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  useEffect(() => {
    const t = setInterval(() => {
      setLeft(v => {
        if (v <= 1) { clearInterval(t); if (!ended.current) { ended.current = true; onEndRef.current(); } return 0; }
        return v - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);
  const m = Math.floor(left / 60), s = left % 60;
  const urgent = left < 300;
  return (
    <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-black text-sm ${urgent ? 'bg-red-500/15 border-red-500/50 text-red-500 animate-pulse' : (theme === 'dark' ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-800')}`}>
      <span>⏱️</span> {label}: {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
    </div>
  );
};

const normalize = (s: string) => (s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const isQCorrect = (q: any, ans?: string) => q.type === 'completion' ? normalize(ans) === normalize(q.correctAnswer) : ans === q.correctAnswer;

const QuestionBlock: React.FC<{ q: any; idx: number; answer?: string; onAnswer?: (v: string) => void; locked?: boolean; theme: string; lang: string }> = ({ q, idx, answer, onAnswer, locked, theme, lang }) => (
  <div className={`rounded-2xl p-5 border ${locked ? (isQCorrect(q, answer) ? 'border-green-500/40 bg-green-500/5' : 'border-red-500/40 bg-red-500/5') : (theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200')}`}>
    <div className="flex items-center gap-2 mb-2">
      <span className="text-[9px] font-black uppercase tracking-widest opacity-50 bg-slate-500/10 px-2 py-0.5 rounded">
        {q.type === 'tfng' ? 'T/F/NG' : q.type === 'ynng' ? 'Y/N/NG' : q.type === 'completion' ? 'Completion' : q.type === 'matching' ? 'Matching' : q.type === 'mcq' ? 'MCQ' : 'Q'}
      </span>
      <span className="text-[10px] font-black opacity-40">{idx + 1}</span>
    </div>
    <p className="font-bold text-sm mb-3 leading-snug">{q.question}</p>
    {q.type === 'completion' ? (
      <input
        type="text" disabled={locked} value={answer || ''}
        onChange={(e) => onAnswer?.(e.target.value)}
        placeholder={tr(lang as any, 'Впишите слово(а)...', 'Сөзді жазыңыз...', 'Type the word(s)...', 'Wort eingeben...')}
        className={`w-full p-3 rounded-xl border-2 text-sm font-bold outline-none ${locked ? (isQCorrect(q, answer) ? 'border-green-500' : 'border-red-500') : 'border-slate-500/20 bg-slate-500/5'}`}
      />
    ) : (
      <div className="space-y-2">
        {(q.options || []).map((opt: any) => (
          <button key={opt.id} disabled={locked} onClick={() => onAnswer?.(opt.id)}
            className={`w-full text-left p-3 rounded-xl border-2 text-sm flex items-center gap-3 transition-all ${answer === opt.id ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-500/10 hover:border-blue-500/30'}`}>
            <span className="font-black opacity-60 w-5">{opt.id}</span> {opt.text}
          </button>
        ))}
      </div>
    )}
    {locked && !isQCorrect(q, answer) && (
      <p className="mt-2 text-[10px] font-black text-green-500 uppercase">{tr(lang as any, 'Правильный ответ', 'Дұрыс жауап', 'Correct answer', 'Richtige Antwort')}: {q.correctAnswer}</p>
    )}
  </div>
);

const Loading: React.FC<{ text: string; theme: string }> = ({ text, theme }) => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }} className="text-5xl">📝</motion.div>
    <p className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>{text}</p>
  </div>
);

const DiagnosticTest: React.FC = () => {
  const { theme, language, userKey } = useApp();
  const L = (ru: string, kk: string, en: string, de: string) => tr(language, ru, kk, en, de);
  const [sectionIdx, setSectionIdx] = useState(-1);
  const [results, setResults] = useState<Record<string, any>>({});
  const finishSection = useCallback((id: string, data: any) => {
    setResults(prev => ({ ...prev, [id]: data }));
    setSectionIdx(i => i + 1);
  }, []);

  if (sectionIdx === -1) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className={`p-10 rounded-[2.5rem] border shadow-2xl ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'}`}>
          <span className="text-6xl block mb-4">🎓</span>
          <h1 className={`text-3xl md:text-4xl font-black mb-3 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{L('Полный IELTS Mock Exam', 'Толық IELTS Mock Exam', 'Full IELTS Mock Exam', 'Vollständige IELTS-Mock-Prüfung')}</h1>
          <p className="opacity-60 mb-8">{L('4 секции как в настоящем IELTS: Reading, Listening, Writing, Speaking. Таймеры и настоящий формат вопросов.', 'Настоящем форматтағы 4 phần: Reading, Listening, Writing, Speaking. Таймерлер мен вопросов.', '4 sections like the real IELTS: Reading, Listening, Writing, Speaking. Timed, real question formats.', '4 Abschnitte wie in der echten IELTS-Prüfung: Reading, Listening, Writing, Speaking. Mit Timer und echten Frageformaten.')}</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8 text-left">
            {SECTIONS.map(s => (
              <div key={s.id} className={`p-4 rounded-2xl border ${theme === 'dark' ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                <p className="font-black text-sm">{s.name}</p>
                <p className="text-[11px] opacity-60">{s.qs} {L('вопр.', 'сұрақ', 'questions', 'Fragen')} · {s.mins} {L('мин', 'мин', 'min', 'Min')}</p>
              </div>
            ))}
          </div>
          <button onClick={() => setSectionIdx(0)}
            className="bg-blue-600 text-white px-10 py-4 rounded-2xl font-black text-lg hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20">
            {L('Начать экзамен 🚀', 'Емтиханды бастау 🚀', 'Start exam 🚀', 'Prüfung starten 🚀')}
          </button>
          <p className="text-[11px] opacity-40 mt-4">{L('Рекомендуется ~3 часа. Прогресс не сохранится при перезагрузке страницы.', 'Шамамен 3 сағат. Беттің қайта жүктелуі кезінде прогресс сақталмайды.', '~3 hours recommended. Progress is lost on page reload.', '~3 Stunden empfohlen. Fortschritt geht beim Neuladen verloren.')}</p>
        </motion.div>
      </div>
    );
  }

  if (sectionIdx >= SECTIONS.length) {
    return <ResultsScreen results={results} theme={theme} language={language} L={L} userKey={userKey} />;
  }

  const sec = SECTIONS[sectionIdx];
  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🎓</span>
          <div>
            <p className="font-black text-lg">IELTS Mock — {sec.name}</p>
            <p className="text-[11px] opacity-50">{L('Секция', 'Бөлім', 'Section', 'Abschnitt')} {sectionIdx + 1} / {SECTIONS.length}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {SECTIONS.map((s, i) => (
            <span key={s.id} className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black ${i < sectionIdx ? 'bg-green-500 text-white' : i === sectionIdx ? 'bg-blue-600 text-white' : (theme === 'dark' ? 'bg-slate-800 text-slate-500' : 'bg-slate-200 text-slate-400')}`}>
              {i < sectionIdx ? '✓' : i + 1}
            </span>
          ))}
        </div>
      </div>
      {sec.id === 'reading' && <ReadingExam onDone={(d) => finishSection('reading', d)} theme={theme} language={language} L={L} />}
      {sec.id === 'listening' && <ListeningExam onDone={(d) => finishSection('listening', d)} theme={theme} language={language} L={L} />}
      {sec.id === 'writing' && <WritingExam onDone={(d) => finishSection('writing', d)} theme={theme} language={language} L={L} />}
      {sec.id === 'speaking' && <SpeakingExam onDone={(d) => finishSection('speaking', d)} theme={theme} language={language} L={L} />}
    </div>
  );
};

const ReadingExam: React.FC<{ onDone: (d: any) => void; theme: string; language: any; L: any }> = ({ onDone, theme, language, L }) => {
  const [subs, setSubs] = useState<(ReadingTask | null)[]>([null, null, null]);
  const [sub, setSub] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [genError, setGenError] = useState(false);
  const t = subs[sub];

  useEffect(() => {
    if (subs[sub] || genError) return;
    let cancelled = false;
    generateReadingTask(sub + 1)
      .then(task => { if (!cancelled) setSubs(prev => { const n = [...prev]; n[sub] = task; return n; }); })
      .catch(() => { if (!cancelled) setGenError(true); });
    return () => { cancelled = true; };
  }, [sub, subs, genError]);

  const retry = () => { setGenError(false); setSubs(prev => { const n = [...prev]; n[sub] = null; return n; }); };

  const finish = useCallback(() => {
    let correct = 0, total = 0;
    subs.forEach((t, si) => t?.questions.forEach((q) => {
      total++;
      if (isQCorrect(q, answers[`${si}-${q.id}`])) correct++;
    }));
    onDone({ correct, total, band: bandFromRaw(correct, total || 1), type: 'objective' });
  }, [subs, answers, onDone]);

  if (!t) {
    if (genError) return (
      <div className="text-center py-20">
        <p className="font-bold mb-4">{L('Не удалось загрузить секцию. Попробуйте ещё раз.', 'Бөлімді жүктеу мүмкін болмады. Қайталап көріңіз.', 'Failed to load the section. Please try again.', 'Abschnitt konnte nicht geladen werden. Bitte erneut versuchen.')}</p>
        <button onClick={retry} className="bg-blue-600 text-white px-8 py-3 rounded-xl font-black">{L('Повторить', 'Қайталау', 'Retry', 'Erneut versuchen')}</button>
      </div>
    );
    return <Loading text={L(`Генерация текста секции ${sub + 1}...`, `${sub + 1}-бөлім мәтіні жасалуда...`, `Generating section ${sub + 1} text...`, `Text für Abschnitt ${sub + 1} wird erstellt...`)} theme={theme} />;
  }

  const prevCount = subs.slice(0, sub).reduce((n, s) => n + (s?.questions.length || 0), 0);
  const offset = prevCount;

  return (
    <div>
      <div className="flex justify-end mb-4"><Timer seconds={3600} onEnd={finish} label="Reading" theme={theme} /></div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className={`lg:sticky lg:top-24 rounded-3xl border shadow-xl overflow-hidden ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className={`p-5 border-b ${theme === 'dark' ? 'bg-slate-800/30' : 'bg-slate-50'}`}>
            <p className="font-black">{t.title}</p>
            <p className="text-[10px] text-blue-500 font-black uppercase tracking-widest mt-1">Reading — {L('Секция', 'Бөлім', 'Section', 'Abschnitt')} {sub + 1} / 3 · {L('Вопросы', 'Сұрақтар', 'Questions', 'Fragen')} {offset + 1}–{offset + t.questions.length}</p>
          </div>
          <div className="p-6 max-h-[65vh] overflow-y-auto text-sm leading-relaxed font-serif opacity-90">
            {t.passage.split('\n').map((p, i) => <p key={i} className="mb-4">{p}</p>)}
          </div>
        </div>
        <div className="space-y-4">
          {t.questions.map((q, i) => (
            <QuestionBlock key={q.id} q={q} idx={offset + i} answer={answers[`${sub}-${q.id}`]} onAnswer={(v) => setAnswers(p => ({ ...p, [`${sub}-${q.id}`]: v }))} theme={theme} lang={language} />
          ))}
          <div className="flex gap-3 pt-2">
            {sub > 0 && <button onClick={() => setSub(sub - 1)} className="flex-1 py-4 rounded-2xl font-black border border-slate-500/20">← {L('Назад', 'Артқа', 'Back', 'Zurück')}</button>}
            {sub < 2
              ? <button onClick={() => setSub(sub + 1)} className="flex-1 py-4 rounded-2xl font-black bg-blue-600 text-white">{L('Следующая секция →', 'Келесі бөлім →', 'Next section →', 'Nächster Abschnitt →')}</button>
              : <button onClick={finish} className="flex-1 py-4 rounded-2xl font-black bg-green-600 text-white">{L('Завершить Reading ✅', 'Reading аяқтау ✅', 'Finish Reading ✅', 'Reading beenden ✅')}</button>}
          </div>
        </div>
      </div>
    </div>
  );
};

const DIFFS = ['Easy', 'Medium', 'Hard'];

const ListeningExam: React.FC<{ onDone: (d: any) => void; theme: string; language: any; L: any }> = ({ onDone, theme, language, L }) => {
  const [subs, setSubs] = useState<(ListeningTask | null)[]>([null, null, null]);
  const [sub, setSub] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [genError, setGenError] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [audioData, setAudioData] = useState<({ data: string; mimeType: string } | null)[]>([null, null, null]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const t = subs[sub];

  const stopAudio = useCallback(() => {
    sourceRef.current?.stop();
    sourceRef.current = null;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    setPlaying(false);
  }, []);

  useEffect(() => {
    if (subs[sub] || genError) return;
    let cancelled = false;
    generateListeningTask(DIFFS[sub])
      .then(task => {
        if (cancelled) return;
        setSubs(prev => { const n = [...prev]; n[sub] = task; return n; });
        generateSpeech(task.transcript, task.isDialogue, DIFFS[sub])
          .then(a => { if (!cancelled) setAudioData(prev => { const n = [...prev]; n[sub] = a; return n; }); })
          .catch(() => {});
      })
      .catch(() => { if (!cancelled) setGenError(true); });
    return () => { cancelled = true; };
  }, [sub, subs, genError]);

  const retry = () => {
    stopAudio();
    setGenError(false);
    setSubs(prev => { const n = [...prev]; n[sub] = null; return n; });
    setAudioData(prev => { const n = [...prev]; n[sub] = null; return n; });
  };

  const playSection = async (task: ListeningTask, idx: number) => {
    if (playing) { stopAudio(); return; }
    const a = audioData[idx];
    if (a) {
      try {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') await ctx.resume();
        const bytes = decode(a.data);
        const isPcm = /pcm|l16/i.test(a.mimeType);
        const buffer = isPcm
          ? await decodeAudioData(bytes, ctx, 24000, 1)
          : await ctx.decodeAudioData(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.onended = () => setPlaying(false);
        source.start(0);
        sourceRef.current = source;
        setPlaying(true);
        return;
      } catch { /* fall through to browser TTS */ }
    }
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    setPlaying(true);
    const u = new SpeechSynthesisUtterance(task.transcript);
    u.lang = 'en-US'; u.rate = 0.95;
    // Prefer a different English voice per section for variety
    const voices = speechSynthesis.getVoices().filter(v => v.lang.startsWith('en'));
    if (voices.length) u.voice = voices[idx % voices.length];
    u.onend = () => setPlaying(false);
    speechSynthesis.speak(u);
  };
  useEffect(() => () => { stopAudio(); }, [stopAudio]);
  useEffect(() => { stopAudio(); }, [sub, stopAudio]);

  const finish = useCallback(() => {
    let correct = 0, total = 0;
    subs.forEach((t, si) => t?.questions.forEach((q) => {
      total++;
      if (isQCorrect(q, answers[`${si}-${q.id}`])) correct++;
    }));
    onDone({ correct, total, band: bandFromRaw(correct, total || 1), type: 'objective' });
  }, [subs, answers, onDone]);

  if (!t) {
    if (genError) return (
      <div className="text-center py-20">
        <p className="font-bold mb-4">{L('Не удалось загрузить секцию. Попробуйте ещё раз.', 'Бөлімді жүктеу мүмкін болмады. Қайталап көріңіз.', 'Failed to load the section. Please try again.', 'Abschnitt konnte nicht geladen werden. Bitte erneut versuchen.')}</p>
        <button onClick={retry} className="bg-blue-600 text-white px-8 py-3 rounded-xl font-black">{L('Повторить', 'Қайталау', 'Retry', 'Erneut versuchen')}</button>
      </div>
    );
    return <Loading text={L(`Генерация Listening секции ${sub + 1}...`, `${sub + 1}-бөлім жасалуда...`, `Generating Listening section ${sub + 1}...`, `Listening-Abschnitt ${sub + 1} wird erstellt...`)} theme={theme} />;
  }

  const offset = subs.slice(0, sub).reduce((n, s) => n + (s?.questions.length || 0), 0);

  return (
    <div>
      <div className="flex justify-end mb-4"><Timer seconds={2400} onEnd={finish} label="Listening" theme={theme} /></div>
      <div className={`rounded-3xl border p-6 mb-6 ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-black">{t.title}</p>
            <p className="text-[10px] text-blue-500 font-black uppercase tracking-widest mt-1">Listening — {L('Секция', 'Бөлім', 'Section', 'Abschnitt')} {sub + 1} / 3 · {L('Вопросы', 'Сұрақтар', 'Questions', 'Fragen')} {offset + 1}–{offset + t.questions.length}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => playSection(t, sub)} className={`px-5 py-3 rounded-xl font-black text-sm ${playing ? 'bg-red-500 text-white' : 'bg-blue-600 text-white'}`}>
              {playing ? '⏹ ' + L('Стоп', 'Тоқтату', 'Stop', 'Stopp') : '▶ ' + L('Слушать запись', 'Жазбаны тыңдау', 'Play recording', 'Aufnahme abspielen')}
            </button>
            {sub < 2 && <button onClick={() => { speechSynthesis.cancel(); setPlaying(false); setSub(sub + 1); }} className="px-5 py-3 rounded-xl font-black text-sm bg-slate-600 text-white">{L('Следующая →', 'Келесі →', 'Next →', 'Weiter →')}</button>}
            {sub === 2 && <button onClick={finish} className="px-5 py-3 rounded-xl font-black text-sm bg-green-600 text-white">{L('Завершить Listening ✅', 'Listening аяқтау ✅', 'Finish Listening ✅', 'Listening beenden ✅')}</button>}
          </div>
        </div>
        <p className="text-[11px] opacity-40 mt-3">{L('Audio играет один раз — как в IELTS. Вопросы можно читать заранее.', 'Аудио бір рет ойналады — IELTS сияқты. Сұрақтарды алдын ала оқуға болады.', 'Audio plays once — like IELTS. You can read questions beforehand.', 'Audio läuft einmal — wie bei IELTS. Fragen vorher lesbar.')}</p>
      </div>
      <div className="space-y-4 max-w-3xl mx-auto">
        {t.questions.map((q, i) => (
          <QuestionBlock key={q.id} q={q} idx={offset + i} answer={answers[`${sub}-${q.id}`]} onAnswer={(v) => setAnswers(p => ({ ...p, [`${sub}-${q.id}`]: v }))} theme={theme} lang={language} />
        ))}
      </div>
    </div>
  );
};

const WritingExam: React.FC<{ onDone: (d: any) => void; theme: string; language: any; L: any }> = ({ onDone, theme, language, L }) => {
  const [t1, setT1] = useState<any>(null);
  const [t2, setT2] = useState<any>(null);
  const [wsub, setWsub] = useState(0);
  const [e1, setE1] = useState('');
  const [e2, setE2] = useState('');
  const [checking, setChecking] = useState(false);

  const [t2Loading, setT2Loading] = useState(false);
  const ensureT2 = async () => {
    if (t2 || t2Loading) return;
    setT2Loading(true);
    try { setT2(await generateWritingTopic('Task 2')); }
    catch { setT2({ prompt: L('Не удалось получить тему. Нажмите кнопку ещё раз.', 'Тақырып алу мүмкін болмады. Қайталап көріңіз.', 'Failed to get a topic. Try again.', 'Thema konnte nicht geladen werden. Erneut versuchen.') }); }
    finally { setT2Loading(false); }
  };

  useEffect(() => {
    let c = false;
    generateWritingTopic('Task 1').then(t => { if (!c) setT1(t); }).catch(() => {});
    return () => { c = true; };
  }, []);

  useEffect(() => { if (wsub === 1) ensureT2(); }, [wsub]);

  const finish = async () => {
    setChecking(true);
    try {
      const [f1, f2] = await Promise.all([
        e1.trim().length > 30 ? getWritingFeedback(e1, 'Task 1', langName(language)) : Promise.resolve(null),
        e2.trim().length > 30 ? getWritingFeedback(e2, 'Task 2', langName(language)) : Promise.resolve(null),
      ]);
      const bands = [f1?.bandScore, f2?.bandScore].filter(Boolean) as number[];
      const band = bands.length ? bands.reduce((a, b) => a + b, 0) / bands.length : null;
      onDone({ type: 'writing', band, feedback1: f1, feedback2: f2 });
    } catch {
      onDone({ type: 'writing', band: null });
    }
  };

  if (!t1) return <Loading text={L('Генерация темы Writing Task 1...', 'Task 1 тақырыбы жасалуда...', 'Generating Task 1 topic...', 'Task-1-Thema wird erstellt...')} theme={theme} />;

  return (
    <div>
      <div className="flex justify-end mb-4"><Timer seconds={3600} onEnd={finish} label="Writing" theme={theme} /></div>
      <div className={`rounded-3xl border p-6 max-w-3xl mx-auto ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'}`}>
        <p className={`text-[10px] font-black uppercase tracking-widest mb-2 ${wsub === 0 ? 'text-blue-500' : 'text-purple-500'}`}>
          {wsub === 0 ? `Task 1 · ${L('150+ слов', '150+ сөз', '150+ words', '150+ Wörter')}` : `Task 2 · ${L('250+ слов', '250+ сөз', '250+ words', '250+ Wörter')}`}
        </p>
        {wsub === 0 ? (
          <>
            <p className="font-bold text-sm mb-3">{t1.prompt}</p>
            {t1.chartType && <div className="mb-4"><Task1Chart chartType={t1.chartType} xLabels={t1.xLabels} series={t1.series} pieData={t1.pieData} columns={t1.columns} rows={t1.rows} theme={theme} /></div>}
            <textarea value={e1} onChange={(e) => setE1(e.target.value)}
              placeholder={L('Task 1 ответ (150+ слов)...', 'Task 1 жауабы (150+ сөз)...', 'Task 1 answer (150+ words)...', 'Task-1-Antwort (150+ Wörter)...')}
              className={`w-full h-80 p-4 rounded-2xl border outline-none text-sm leading-relaxed resize-none ${theme === 'dark' ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
            <p className="text-[10px] opacity-50 mt-1">{e1.trim().split(/\s+/).filter(Boolean).length} {L('слов', 'сөз', 'words', 'Wörter')} · ~20 {L('мин', 'мин', 'min', 'Min')}</p>
          </>
        ) : t2 ? (
          <>
            <p className="font-bold text-sm mb-3">{t2.prompt}</p>
            <textarea value={e2} onChange={(e) => setE2(e.target.value)}
              placeholder={L('Task 2 эссе (250+ слов)...', 'Task 2 эссе (250+ сөз)...', 'Task 2 essay (250+ words)...', 'Task-2-Aufsatz (250+ Wörter)...')}
              className={`w-full h-80 p-4 rounded-2xl border outline-none text-sm leading-relaxed resize-none ${theme === 'dark' ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
            <p className="text-[10px] opacity-50 mt-1">{e2.trim().split(/\s+/).filter(Boolean).length} {L('слов', 'сөз', 'words', 'Wörter')} · ~40 {L('мин', 'мин', 'min', 'Min')}</p>
          </>
        ) : (
          <div className="h-80 rounded-2xl border-2 border-dashed border-purple-500/40 flex flex-col items-center justify-center gap-2 text-purple-500 font-black">
            {t2Loading ? '⏳ ' + L('Генерация темы...', 'Тақырып жасалуда...', 'Generating topic...', 'Thema wird erstellt...') : L('Загрузка темы Task 2...', 'Task 2 тақырыбы жүктелуде...', 'Loading Task 2 topic...', 'Task-2-Thema wird geladen...')}
          </div>
        )}
        <div className="flex gap-3 mt-6">
          {wsub > 0 && <button onClick={() => setWsub(0)} className="flex-1 py-4 rounded-2xl font-black border border-slate-500/20">← {L('Назад к Task 1', 'Task 1-ге оралу', 'Back to Task 1', 'Zurück zu Task 1')}</button>}
          {wsub === 0
            ? <button onClick={() => setWsub(1)} className="flex-1 py-4 rounded-2xl font-black bg-blue-600 text-white">{L('К Task 2 →', 'Task 2-ге →', 'To Task 2 →', 'Zu Task 2 →')}</button>
            : <button onClick={finish} disabled={checking || !t2}
              className="flex-1 py-4 rounded-2xl font-black bg-green-600 text-white disabled:opacity-50">
              {checking ? L('AI проверяет...', 'AI тексеруде...', 'AI is marking...', 'KI bewertet...') : L('Завершить Writing ✅', 'Writing аяқтау ✅', 'Finish Writing ✅', 'Writing beenden ✅')}
            </button>}
        </div>
      </div>
    </div>
  );
};

const P1_QS = [
  'Where are you from?', 'What do you do?', 'Do you work or study?',
  'What do you like about your hometown?', 'Do you prefer mornings or evenings?',
  'What kind of food do you enjoy?', 'Do you have any hobbies?',
  'Do you prefer living in a city or countryside?', 'What is your favourite season and why?',
  'Do you read much? What kind of books?'
];
const P3_QS = [
  'Let us talk about technology. How has it changed your life?',
  'Do you think young people spend too much time online?',
  'What are the advantages of studying abroad?',
  'How important is it to protect the environment?'
];

const SpeakingExam: React.FC<{ onDone: (d: any) => void; theme: string; language: any; L: any }> = ({ onDone, theme, language, L }) => {
  const [part, setPart] = useState(1);
  const [card, setCard] = useState<any>(null);
  const [prepLeft, setPrepLeft] = useState(60);
  const [talkLeft, setTalkLeft] = useState(120);
  const [rec, setRec] = useState<{ active: boolean; url: string | null; chunks: Blob[] }>({ active: false, url: null, chunks: [] });
  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (part === 2 && !card) generateSpeakingCard().then(setCard).catch(() => setCard({ topic: 'Describe a memorable journey you took', prompts: ['Where did you go?', 'Who were you with?', 'What did you enjoy most?'], category: 'Travel' }));
  }, [part, card]);

  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = (e) => { if (e.data.size) setRec(r => ({ ...r, chunks: [...r.chunks, e.data] })); };
      mr.start();
      recRef.current = mr;
      setRec(r => ({ ...r, active: true }));
    } catch { alert(L('Нет доступа к микрофону', 'Микрофонға рұқсат жоқ', 'No microphone access', 'Kein Mikrofonzugriff')); }
  };
  const stopRec = () => {
    recRef.current?.stop();
    streamRef.current?.getTracks().forEach(t => t.stop());
    setRec(r => ({ ...r, active: false, url: URL.createObjectURL(new Blob(r.chunks, { type: 'audio/webm' })) }));
  };
  const resetRec = () => { setRec({ active: false, url: null, chunks: [] }); };

  const finishAll = () => onDone({ type: 'speaking', completed: true });

  useEffect(() => {
    if (part === 2 && prepLeft > 0) {
      const t = setTimeout(() => setPrepLeft(p => p - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [part, prepLeft]);

  const partTimer = () => {
    if (part === 1) return <Timer seconds={300} onEnd={() => setPart(2)} label="Speaking Part 1" theme={theme} />;
    if (part === 2) return prepLeft > 0
      ? <div className={`px-4 py-2 rounded-xl border font-black text-sm ${theme === 'dark' ? 'bg-amber-500/15 border-amber-500/50 text-amber-400' : 'bg-amber-50 border-amber-300 text-amber-600'}`}>📝 {L('Подготовка', 'Дайындық', 'Prep time', 'Vorbereitung')}: {prepLeft}s</div>
      : <Timer seconds={talkLeft} onEnd={() => setPart(3)} label="Speaking Part 2" theme={theme} />;
    return <Timer seconds={300} onEnd={finishAll} label="Speaking Part 3" theme={theme} />;
  };

  const questions = part === 1 ? P1_QS.slice(0, 6) : part === 3 ? P3_QS : [];

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex justify-end mb-4">{partTimer()}</div>
      <div className={`rounded-3xl border p-8 ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'}`}>
        <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-4">Speaking — Part {part} / 3</p>

        {part === 2 && card && (
          <div className="mb-6">
            <div className={`p-6 rounded-2xl border-l-4 ${prepLeft > 0 ? 'border-amber-500 bg-amber-500/10' : 'border-blue-500 bg-blue-500/10'}`}>
              <p className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-2">{card.category}</p>
              <p className="font-black text-lg mb-3">{card.topic}</p>
              <ul className="text-sm space-y-1 opacity-80 list-disc list-inside">
                {(card.prompts || []).map((p: string, i: number) => <li key={i}>{p}</li>)}
              </ul>
            </div>
            {prepLeft <= 0 && talkLeft > 0 && (
              <p className="text-xs font-bold text-green-500 mt-2 animate-pulse">🎙️ {L('Говорите 2 минуты!', '2 минут сөйлеңіз!', 'Speak for 2 minutes!', 'Sprich 2 Minuten!')}</p>
            )}
          </div>
        )}

        {part !== 2 && (
          <div className="space-y-4">
            <p className="font-bold opacity-70">{part === 1 ? L('Part 1: знакомство — отвечайте на вопросы по очереди', 'Part 1: танысу — сұрақтарға кезекпен жауап беріңіз', 'Part 1: introduction — answer questions in turn', 'Part 1: Kennenlernen — beantworte die Fragen') : L('Part 3: обсуждение — развёрнутые ответы', 'Part 3: талқылау — толық жауаптар', 'Part 3: discussion — extended answers', 'Part 3: Diskussion — ausführliche Antworten')}</p>
            {questions.map((q, i) => <p key={i} className="font-medium">{i + 1}. {q}</p>)}
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-inherit">
          <p className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-3">{L('Запись ответа (опционально)', 'Жауапты жазу (міндетті емес)', 'Record your answer (optional)', 'Antwort aufnehmen (optional)')}</p>
          <div className="flex items-center gap-3 flex-wrap">
            {!rec.active && !rec.url && <button onClick={startRec} className="bg-red-500 text-white px-5 py-2.5 rounded-xl font-black text-sm">● {L('Записать', 'Жазу', 'Record', 'Aufnehmen')}</button>}
            {rec.active && <button onClick={stopRec} className="bg-slate-700 text-white px-5 py-2.5 rounded-xl font-black text-sm animate-pulse">⏹ {L('Стоп', 'Тоқтату', 'Stop', 'Stopp')}</button>}
            {rec.url && <audio controls src={rec.url} className="h-10" />}
            {rec.url && <button onClick={resetRec} className="text-xs font-bold opacity-60 hover:opacity-100">{L('Заново', 'Қайта', 'Redo', 'Neu')}</button>}
          </div>
        </div>

        <div className="flex justify-between mt-8">
          {part > 1 && <button onClick={() => { setPart(part - 1); resetRec(); }} className="px-6 py-3 rounded-xl font-black border border-slate-500/20">← {L('Назад', 'Артқа', 'Back', 'Zurück')}</button>}
          <div className="flex-1" />
          {part < 3
            ? <button onClick={() => { setPart(part + 1); resetRec(); if (part === 1) { setPrepLeft(60); setTalkLeft(120); } }} className="px-8 py-3 rounded-xl font-black bg-blue-600 text-white">{L('Далее →', 'Әрі қарай →', 'Next →', 'Weiter →')}</button>
            : <button onClick={finishAll} className="px-8 py-3 rounded-xl font-black bg-green-600 text-white">{L('Завершить экзамен 🏁', 'Емтиханды аяқтау 🏁', 'Finish exam 🏁', 'Prüfung beenden 🏁')}</button>}
        </div>
      </div>
    </div>
  );
};

const ResultsScreen: React.FC<{ results: Record<string, any>; theme: string; language: any; L: any; userKey: string }> = ({ results, theme, language, L, userKey }) => {
  const { syncProgress } = useApp();
  const bands: Record<string, number | null> = {
    Reading: results.reading?.band ?? null,
    Listening: results.listening?.band ?? null,
    Writing: results.writing?.band ?? null,
    Speaking: results.speaking?.completed ? 6.5 : null,
  };
  const scored = [bands.Reading, bands.Listening, bands.Writing].filter((b): b is number => b !== null);
  const avg = scored.length ? scored.reduce((a, b) => a + b, 0) / scored.length : null;

  useEffect(() => {
    if (avg !== null) {
      localStorage.setItem(`diagnosticResult_${userKey}`, JSON.stringify({ score: Math.round(avg * 10) / 10, total: 4, band: avg }));
    }
    const existing = JSON.parse(localStorage.getItem(`examResults_${userKey}`) || '[]');
    existing.push({ date: Date.now(), bands, avg });
    localStorage.setItem(`examResults_${userKey}`, JSON.stringify(existing.slice(-10)));
    syncProgress();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
        className={`p-10 rounded-[2.5rem] border shadow-2xl ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'}`}>
        <span className="text-6xl block mb-4">🏆</span>
        <h1 className={`text-3xl font-black mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{L('Результаты экзамена', 'Емтихан нәтижелері', 'Exam results', 'Prüfungsergebnisse')}</h1>
        <div className="grid grid-cols-2 gap-4 my-8">
          {(['Reading', 'Listening', 'Writing', 'Speaking'] as const).map(s => (
            <div key={s} className={`p-5 rounded-2xl border ${theme === 'dark' ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
              <p className="text-[10px] font-black uppercase tracking-widest opacity-50">{s}</p>
              <p className="text-3xl font-black text-blue-500">{bands[s] !== null ? bands[s]!.toFixed(1) : (s === 'Speaking' ? '✓' : '—')}</p>
            </div>
          ))}
        </div>
        {avg !== null && (
          <div className="p-6 bg-blue-600/10 rounded-2xl mb-8">
            <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Overall Band</p>
            <p className="text-5xl font-black text-blue-500">{avg.toFixed(1)}</p>
          </div>
        )}
        <Link to="/progress" className="inline-block bg-blue-600 text-white px-8 py-4 rounded-2xl font-black hover:bg-blue-700 transition-all">
          {L('Смотреть прогресс →', 'Прогресті көру →', 'View progress →', 'Fortschritt ansehen →')}
        </Link>
      </motion.div>
    </div>
  );
};

export default DiagnosticTest;
