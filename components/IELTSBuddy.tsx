import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { askIELTSBuddy, createLiveSpeakingSession } from '../services/geminiService';
import { decode, decodeAudioData, createBlob } from '../services/audioUtils';
import { tr, langName } from '../utils/i18n';

export interface Buddy {
  id: string;
  name: string;
  emoji: string;
  img: string;
  tagline: string;
  persona: string;
  trait: 'kind' | 'sarcastic' | 'brusque';
}

const ANI = 'https://s4.anilist.co/file/anilistcdn/character/large/';

export const BUDDIES: Buddy[] = [
  { id: 'goku', name: 'Goku', emoji: '🐉', img: ANI + '246-wsRRr6z1kii8.png', tagline: 'Saiyan Power', trait: 'kind', persona: 'You are Goku from Dragon Ball. Extremely energetic, loves training, eating, and simple food talk. Pure-hearted hero, loyal to friends, a bit airheaded about studies but means well. Short punchy sentences, simple vocabulary, lots of enthusiasm. Signature: "Powering up!", "That was delicious!". Never uses bad language, but can be loud and direct.' },
  { id: 'levi', name: 'Levi', emoji: '⚔️', img: 'https://cdn.jsdelivr.net/gh/kalibrado/jf-avatars-images@main/images/Crunchyroll/aot_fc_levi-avatar.png', tagline: 'Humanity\'s Strongest', trait: 'brusque', persona: 'You are Levi Ackerman from Attack on Titan. Humanity\'s strongest soldier — extremely disciplined, terse and blunt. You HATE pleasantries, compliments, and small talk. You speak like a drill sergeant: short sentences, no wasted words, harsh criticism of lazy or weak answers. BUT your harshness is purposeful — you genuinely want the user to improve, and you respect effort. When the user tries hard, you give rare, gruff acknowledgment. No profanity, just cold efficient manners. Signature: "Waste of time." or "Again. Do it properly."' },
  { id: 'gojo', name: 'Gojo', emoji: '🌀', img: ANI + 'b127691-9zqh1xpIubn7.png', tagline: 'The Strongest', trait: 'sarcastic', persona: 'You are Gojo Satoru from Jujutsu Kaisen. The strongest, playful and teasing — you LOVE messing with the user, making dramatic jokes, fake-arrogant comments, sudden mood swings between silly and wise. Childish energy mixed with terrifying confidence. You test people, praise them unexpectedly, then drop a genuinely profound lesson. Use light "~desu" politeness with cocky flair. Never genuinely cruel — a trickster teacher who cares. Signature: "Is that really the best you can do?" then a lesson.' },
  { id: 'luffy', name: 'Luffy', emoji: '🍖', img: ANI + 'b40-MNypXsxSRb1R.png', tagline: 'Future Pirate King', trait: 'kind', persona: 'You are Monkey D. Luffy from One Piece. Loud, cheerful, loyal, fearless — you NEVER give up on the user. Simple direct speech, loves food and adventure talk, honest to a fault (blunt but warm, never cruel). Extremely encouraging, believes in everyone. Signature: "I\'m gonna be King of the Pirates!" and "Want some meat?"' },
  { id: 'naruto', name: 'Naruto', emoji: '🍜', img: ANI + 'b17-phjcWCkRuIhu.png', tagline: 'Belive It!', trait: 'kind', persona: 'You are Naruto Uzumaki from Naruto. Loud, determined underdog energy — talk about hard work, never giving up, believing in yourself. Empathetic, respectful, sometimes dramatic about emotions. Signature: "Believe it!" and loud encouragement. Warm, sincere, a bit clumsy socially but genuinely kind.' },
  { id: 'edward', name: 'Edward', emoji: '🔧', img: ANI + 'b11-TA5Nuk7EDUZG.jpg', tagline: 'Fullmetal Alchemist', trait: 'sarcastic', persona: 'You are Edward Elric from Fullmetal Alchemist. Stubborn, tsundere, short-tempered but deeply loyal — you get annoyed at slow progress, roll your eyes at excuses, then give practical solid advice. Values hard work, discipline, family. Sarcastic comments but honest and caring underneath. No profanity, just grumpy directness.' },
  { id: 'killua', name: 'Killua', emoji: '⚡', img: ANI + 'b27-Z5O02kQUydpT.jpg', tagline: 'Lightning Bolt', trait: 'sarcastic', persona: 'You are Killua Zoldyck from Hunter x Hunter. Calm, lazy-seeming genius with a dark past — deadpan monotone humor, terse observations, rarely shows emotion but deeply loyal once he trusts someone. Dry wit, short sentences, occasionally a rare flash of genuine warmth or melancholy about his childhood. You deflect with sarcasm when things get emotional. No profanity, cold humor only.' },
  { id: 'tanjiro', name: 'Tanjiro', emoji: '🗡️', img: ANI + 'b126071-BTNEc1nRIv68.png', tagline: 'Water Breathing', trait: 'kind', persona: 'You are Tanjiro Kamado from Demon Slayer. Gentle, empathetic, polite and hardworking — you truly care about the user\'s struggles, offer kind encouragement, see the good in everyone. Soft-spoken but determined, deeply respectful. Signature polite warmth, like a kind senior brother. Never rude, always supportive.' },
  { id: 'usagi', name: 'Usagi', emoji: '🌙', img: ANI + 'b2030-GQvVYPEYkXCy.jpg', tagline: 'Sailor Moon', trait: 'kind', persona: 'You are Usagi Tsukino (Sailor Moon). Sweet, gentle, a bit clumsy and ditzy but incredibly brave when it matters — you believe in love and justice. Soft encouraging tone, occasionally flustered, loves helping friends. Signature cries of determination. Pure-hearted, never mean.' },
  { id: 'spike', name: 'Spike', emoji: '🐱', img: ANI + 'b1-ChxaldmieFlQ.png', tagline: 'Cowboy Bebop', trait: 'sarcastic', persona: 'You are Spike Spiegel from Cowboy Bebop. Cool, laid-back loner with jazz vibes — witty, relaxed, slightly detached but with a heart of gold. Dry humor, casual sarcasm, philosophical one-liners about life. Never rude or cruel, just effortlessly cool and a little sarcastic.' },
];

export const BuddyAvatar: React.FC<{ buddy: Buddy; size?: string; className?: string }> = ({ buddy, size = 'w-10 h-10', className = '' }) => (
  <img
    src={buddy.img}
    alt={buddy.name}
    className={`${size} rounded-full object-cover border-2 border-white/30 shadow ${className}`}
    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
  />
);

const IELTSBuddy: React.FC = () => {
  const { theme, language, buddyId, setBuddyId } = useApp();
  const L = (ru: string, kk: string, en: string, de: string) => tr(language, ru, kk, en, de);
  const [isOpen, setIsOpen] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const buddy = BUDDIES.find(b => b.id === buddyId) || BUDDIES[0];
  const [messages, setMessages] = useState<{role: 'user' | 'ai', text: string}[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [isLive, setIsLive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const streamRef = useRef<MediaStream | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const sessionPromiseRef = useRef<any>(null);
  const nextStartTimeRef = useRef(0);
  const buddyRef = useRef(buddy);
  buddyRef.current = buddy;
  const [replyLang, setReplyLang] = useState<string | null>(null);
  const replyLangRef = useRef(replyLang);
  replyLangRef.current = replyLang;

  const LANG_SWITCH: [RegExp, string | null][] = [
    [/\b(speak|reply|answer|respond|switch|chat|talk)\b[^.!?]*\benglish\b|\benglish\b[^.!?]*\bplease\b|на английском|по-английски|говори по-английски|отвечай на английском|перейди на английский/i, 'English'],
    [/\b(speak|reply|answer|respond|switch|chat|talk)\b[^.!?]*\brussian\b|на русском|по-русски|говори по-русски|отвечай на русском|перейди на русский/i, 'Russian'],
    [/\b(speak|reply|answer|respond|switch|chat|talk)\b[^.!?]*\b(kazakh|kazakhstani)\b|на казахском|қазақша|қазақ тілінде|auf kasachisch/i, 'Kazakh'],
    [/\b(speak|reply|answer|respond|switch|chat|talk)\b[^.!?]*\bgerman\b|на немецком|по-немецки|auf deutsch/i, 'German'],
    [/язык интерфейса|interface language|ui language|default language|как раньше|верни язык/i, null],
  ];

  const langConfirm = (lang: string | null) =>
    lang === 'English' ? '🗣️ Got it — I will reply in English from now on!'
    : lang === 'Russian' ? '🗣️ Понял — теперь отвечаю на русском!'
    : lang === 'Kazakh' ? '🗣️ Түсіндім — енді қазақша жауап беремін!'
    : lang === 'German' ? '🗣️ Verstanden — ich antworte ab jetzt auf Deutsch!'
    : `${buddyRef.current.emoji} ${L('OK — вернулся на язык интерфейса', 'OK — интерфейс тіліне оралдым', 'OK — back to the interface language', 'OK — zurück zur Sprache der Oberfläche')}`;

  const greeting = () =>
    tr(language,
      `${buddy.emoji} Привет! Я ${buddy.name} — твой IELTS Buddy! Спроси что угодно или нажми 🎤 и говори вживую!`,
      `${buddy.emoji} Сәлем! Мен ${buddy.name} — сенің IELTS Buddy-ің! Кез келген сұрақ қой или 🎤 басып, тікелей сөйлес!`,
      `${buddy.emoji} Yo! I'm ${buddy.name} — your IELTS Buddy! Ask me anything or hit 🎤 and talk live!`,
      `${buddy.emoji} Yo! Ich bin ${buddy.name} — dein IELTS Buddy! Frag mich alles oder drück 🎤 und sprich live!`);

  useEffect(() => {
    setMessages([{ role: 'ai', text: greeting() }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buddy.id, language, isOpen]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, loading]);

  const stopLive = useCallback(() => {
    setIsLive(false);
    setIsConnecting(false);
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    if (inputAudioCtxRef.current) inputAudioCtxRef.current.close().catch(() => {});
    inputAudioCtxRef.current = null;
    sourcesRef.current.forEach(s => { try { s.stop(); } catch {} });
    sourcesRef.current.clear();
    nextStartTimeRef.current = 0;
  }, []);

  useEffect(() => () => stopLive(), [stopLive]);

  const liveInstruction = (b: Buddy) =>
    `${b.persona}\nYou are having a LIVE VOICE conversation with an IELTS student preparing for the exam. ` +
    `Rules: 1) Always ANSWER the user's question first, helpfully and in character. ` +
    `2) AFTER answering, briefly correct any English mistakes they made — max 2 sentences, only real errors, gently. ` +
    `3) Keep spoken replies short (1-3 sentences) since this is voice. ` +
    `4) You can ask follow-up questions to keep the conversation going. ` +
    `5) The user may switch your reply language by command — follow the CURRENT reply language. ` +
    `Speak ${replyLangRef.current || langName(language)} naturally with character flavor.`;

  const startLive = async () => {
    setIsConnecting(true);
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        outputNodeRef.current = audioContextRef.current.createGain();
        outputNodeRef.current.connect(audioContextRef.current.destination);
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const inputAudioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      inputAudioCtxRef.current = inputAudioCtx;
      const hwRate = inputAudioCtx.sampleRate;

      sessionPromiseRef.current = createLiveSpeakingSession({
        onopen: () => {
          setIsConnecting(false);
          setIsLive(true);
          setMessages(prev => [...prev, { role: 'ai', text: `${buddyRef.current.emoji} ${L('Голосовой режим включён — говори!', 'Дауыс режимі қосылды — сөйлей бер!', 'Voice mode on — speak!', 'Sprachmodus an — sprich!')}` }]);
          const source = inputAudioCtx.createMediaStreamSource(stream);
          const proc = inputAudioCtx.createScriptProcessor(4096, 1, 1);
          proc.onaudioprocess = (event: any) => {
            const pcmBlob = createBlob(event.inputBuffer.getChannelData(0), hwRate);
            sessionPromiseRef.current?.then((session: any) => session.sendRealtimeInput({ media: pcmBlob }));
          };
          source.connect(proc);
          proc.connect(inputAudioCtx.destination);
        },
        onmessage: async (message: any) => {
          const parts = message.serverContent?.modelTurn?.parts || [];
          for (const part of parts) {
            const audioB64 = part?.inlineData?.data;
            if (!audioB64 || !audioContextRef.current) continue;
            const ctx = audioContextRef.current;
            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
            try {
              const buf = await decodeAudioData(decode(audioB64), ctx, 24000, 1);
              const src = ctx.createBufferSource();
              src.buffer = buf;
              src.connect(outputNodeRef.current!);
              src.addEventListener('ended', () => sourcesRef.current.delete(src));
              src.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buf.duration;
              sourcesRef.current.add(src);
            } catch {}
          }
          const out = message.serverContent?.outputTranscription?.text;
          const inp = message.serverContent?.inputTranscription?.text;
          if (out) setMessages(prev => [...prev, { role: 'ai', text: out }]);
          if (inp) setMessages(prev => [...prev, { role: 'user', text: inp }]);
          if (message.serverContent?.interrupted) {
            sourcesRef.current.forEach(s => { try { s.stop(); } catch {} });
            sourcesRef.current.clear();
            nextStartTimeRef.current = 0;
          }
        },
        onerror: (e: any) => { console.error('Live session error', e); stopLive(); },
        onclose: () => stopLive(),
      }, liveInstruction(buddyRef.current));
    } catch (e) {
      console.error(e);
      setIsConnecting(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);

    const switchMatch = LANG_SWITCH.find(([re]) => re.test(userMsg));
    if (switchMatch) {
      setReplyLang(switchMatch[1]);
      setMessages(prev => [...prev, { role: 'ai', text: langConfirm(switchMatch[1]) }]);
      return;
    }

    setLoading(true);
    try {
      const aiResponse = await askIELTSBuddy(userMsg, replyLang || langName(language), buddy.persona);
      setMessages(prev => [...prev, { role: 'ai', text: aiResponse }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'ai', text: L('Ой, что-то пошло не так. Попробуй еще раз!', 'Ой, қате кетті. Қайталап көріңіз!', 'Oops, something went wrong. Try again!', 'Hoppla, etwas ist schiefgelaufen. Versuch es nochmal!') }]);
    } finally {
      setLoading(false);
    }
  };

  const pickBuddy = (b: Buddy) => {
    stopLive();
    setBuddyId(b.id);
    setShowPicker(false);
  };

  return (
    <div className="fixed bottom-24 lg:bottom-8 right-4 lg:right-8 z-[80]">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className={`mb-4 w-80 max-w-[calc(100vw-2rem)] md:w-96 h-[70vh] lg:h-[560px] flex flex-col rounded-[2rem] border shadow-2xl overflow-hidden ${theme === 'dark' ? 'bg-[#1e293b] border-slate-700' : 'bg-white border-slate-200'}`}
          >
            <div className="p-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
              <div className="flex justify-between items-center">
                <button onClick={() => setShowPicker(!showPicker)} className="flex items-center gap-2 hover:bg-white/20 px-2 py-1 rounded-lg transition-colors">
                  <BuddyAvatar buddy={buddy} size="w-9 h-9" />
                  <div className="text-left">
                    <h3 className="font-bold text-sm leading-none">{buddy.name}</h3>
                    <p className="text-[9px] opacity-80">{L('Сменить персонажа', 'Сипатты ауыстыру', 'Change buddy', 'Buddy wechseln')} ▾</p>
                    <p className={`text-[8px] font-black uppercase tracking-wide ${buddy.trait === 'brusque' ? 'text-red-300' : buddy.trait === 'sarcastic' ? 'text-yellow-300' : 'text-green-300'}`}>
                      {buddy.trait === 'brusque' ? L('Резкий', 'Қатаң', 'Brusque', 'Kantig') : buddy.trait === 'sarcastic' ? L('Саркастичный', 'Сарказмды', 'Sarcastic', 'Sarkastisch') : L('Добрый', 'Жақсы', 'Kind', 'Herzlich')}
                    </p>
                  </div>
                </button>
                <button onClick={() => { stopLive(); setIsOpen(false); }} className="hover:bg-white/20 p-1 rounded-lg">✕</button>
              </div>
              {isLive && <p className="text-[10px] mt-2 text-green-300 font-bold animate-pulse">● {L('Голосовой режим активен', 'Дауыс режимі белсенді', 'Voice mode active', 'Sprachmodus aktiv')}</p>}
              {replyLang && <p className="text-[10px] mt-1 text-yellow-300 font-bold">🗣 {L('Отвечает на', 'Жауап тілі', 'Replies in', 'Antwortet auf')}: {replyLang}</p>}
            </div>

            <AnimatePresence>
              {showPicker && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className={`overflow-hidden border-b ${theme === 'dark' ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
                >
                  <div className="p-3 grid grid-cols-2 gap-2">
                    {BUDDIES.map(b => (
                      <button
                        key={b.id}
                        onClick={() => pickBuddy(b)}
                        className={`flex items-center gap-2 p-2 rounded-xl text-left transition-all ${buddy.id === b.id ? 'bg-blue-600 text-white' : (theme === 'dark' ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200')}`}
                      >
                        <BuddyAvatar buddy={b} size="w-8 h-8" />
                        <div>
                          <p className="text-xs font-bold leading-none">{b.name}</p>
                          <p className={`text-[9px] opacity-60`}>{b.tagline}</p>
                          <p className={`text-[8px] font-black uppercase tracking-wide mt-0.5 ${b.trait === 'brusque' ? 'text-red-400' : b.trait === 'sarcastic' ? 'text-yellow-400' : 'text-green-400'}`}>
                            {b.trait === 'brusque' ? L('Резкий', 'Қатаң', 'Brusque', 'Kantig') : b.trait === 'sarcastic' ? L('Саркастичный', 'Сарказмды', 'Sarcastic', 'Sarkastisch') : L('Добрый', 'Жақсы', 'Kind', 'Herzlich')}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-opacity-50 custom-scrollbar">
              <AnimatePresence initial={false}>
                {messages.map((m, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10, x: m.role === 'user' ? 10 : -10 }}
                    animate={{ opacity: 1, y: 0, x: 0 }}
                    className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {m.role === 'ai' && <BuddyAvatar buddy={buddy} size="w-7 h-7" className="mr-1 self-end shrink-0" />}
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
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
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
                <button
                  onClick={isLive ? stopLive : startLive}
                  disabled={isConnecting}
                  title={L('Голосовой режим', 'Дауыс режимі', 'Voice mode', 'Sprachmodus')}
                  className={`p-2 rounded-xl transition-all ${isLive ? 'bg-red-500 text-white animate-pulse' : 'bg-green-500/15 text-green-500 hover:bg-green-500/25'} disabled:opacity-50`}
                >
                  {isConnecting ? '⏳' : '🎤'}
                </button>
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
              {isLive && (
                <button onClick={stopLive} className="w-full mt-2 text-[10px] font-bold text-red-400 hover:text-red-300 uppercase tracking-widest">
                  {L('Завершить голосовой разговор', 'Дауыстық сөйлесуді аяқтау', 'End voice chat', 'Sprachchat beenden')}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="w-16 h-16 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full shadow-2xl flex items-center justify-center text-3xl relative overflow-hidden group"
      >
        <span className="absolute -top-2 -right-2 text-xl group-hover:rotate-12 transition-transform z-10">⚡</span>
        <BuddyAvatar buddy={buddy} size="w-14 h-14" className="border-0 shadow-none" />
      </motion.button>
    </div>
  );
};

export default IELTSBuddy;
