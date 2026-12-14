
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { createLiveSpeakingSession, generateSpeakingCard, getSpeakingCategories } from '../services/geminiService';
import { decode, decodeAudioData, createBlob } from '../services/audioUtils';
import { TranscriptionItem, SpeakingCard } from '../types';
import { useApp } from '../context/AppContext';
import { tr } from '../utils/i18n';

const SpeakingLab: React.FC = () => {
  const { theme, language } = useApp();
  const L = (ru: string, kk: string, en: string, de: string) => tr(language, ru, kk, en, de);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [transcriptions, setTranscriptions] = useState<TranscriptionItem[]>([]);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isGeneratingCard, setIsGeneratingCard] = useState(false);
  const [cueCard, setCueCard] = useState<SpeakingCard | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [showCategories, setShowCategories] = useState(false);
  const [translations, setTranslations] = useState<{[key: string]: string}>({});
  
  const categories = getSpeakingCategories();
  
  const nextStartTimeRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const streamRef = useRef<MediaStream | null>(null);
  const sessionPromiseRef = useRef<any>(null);

  const handleStopSession = useCallback(() => {
    setIsSessionActive(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    sourcesRef.current.forEach(source => source.stop());
    sourcesRef.current.clear();
    nextStartTimeRef.current = 0;
  }, []);

  const startSession = async () => {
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
      const hardwareSampleRate = inputAudioCtx.sampleRate;
      sessionPromiseRef.current = createLiveSpeakingSession({
        onopen: () => {
          setIsConnecting(false);
          setIsSessionActive(true);
          const source = inputAudioCtx.createMediaStreamSource(stream);
          const scriptProcessor = inputAudioCtx.createScriptProcessor(4096, 1, 1);
          scriptProcessor.onaudioprocess = (event: any) => {
            const inputData = event.inputBuffer.getChannelData(0);
            const pcmBlob = createBlob(inputData, hardwareSampleRate);
            sessionPromiseRef.current?.then((session: any) => session.sendRealtimeInput({ media: pcmBlob }));
          };
          source.connect(scriptProcessor);
          scriptProcessor.connect(inputAudioCtx.destination);
        },
        onmessage: async (message: any) => {
          const parts = message.serverContent?.modelTurn?.parts || [];
          for (const part of parts) {
            const audioBase64 = part?.inlineData?.data;
            if (!audioBase64 || !audioContextRef.current) continue;
            const ctx = audioContextRef.current;
            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
            try {
              const audioBuffer = await decodeAudioData(decode(audioBase64), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputNodeRef.current!);
              source.addEventListener('ended', () => sourcesRef.current.delete(source));
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              sourcesRef.current.add(source);
            } catch {}
          }
          if (message.serverContent?.outputTranscription) {
            const text = message.serverContent.outputTranscription.text;
            setTranscriptions(prev => {
              const last = prev[prev.length - 1];
              if (last && last.type === 'ai') {
                const updated = [...prev];
                updated[updated.length - 1] = { ...last, text: last.text + ' ' + text, timestamp: Date.now() };
                return updated;
              }
              return [...prev, { type: 'ai', text, timestamp: Date.now() }];
            });
          }
        },
        onclose: () => handleStopSession()
      });
    } catch (err) {
      setIsConnecting(false);
    }
  };

  const handleGenerateCard = async () => {
    setIsGeneratingCard(true);
    try {
      const card = await generateSpeakingCard();
      setCueCard(card);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingCard(false);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto min-h-screen flex flex-col lg:grid lg:grid-cols-[1fr_auto_1fr] gap-10">
      <div className="flex-1 flex flex-col">
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <Link to="/practice-hub" className="text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-2 mb-4 text-xs">
              <span>←</span> {L('Назад в хаб', 'Хабқа оралу', 'Back to hub', 'Zurück zum Hub')}
            </Link>
            <h2 className={`text-4xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Speaking Lab</h2>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleGenerateCard} disabled={isGeneratingCard} className={`px-6 py-4 rounded-xl font-black text-sm border transition-all ${theme === 'dark' ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-white border-slate-200'}`}>
              {isGeneratingCard ? '...' : L('Новая карточка 🃏', 'Жаңа карточка 🃏', 'New card 🃏', 'Neue Karte 🃏')}
            </button>
            {!isSessionActive ? (
              <button onClick={startSession} className="bg-[#0096d1] text-white px-8 py-4 rounded-xl font-bold hover:bg-blue-600 transition-all">
                {L('Начать интервью 🎙️', 'Интервью бастау 🎙️', 'Start interview 🎙️', 'Interview starten 🎙️')}
              </button>
            ) : (
              <button onClick={handleStopSession} className="bg-red-500 text-white px-8 py-4 rounded-xl font-bold">🛑</button>
            )}
          </div>
        </div>

        <div className={`flex-1 rounded-[2.5rem] border shadow-2xl overflow-hidden flex flex-col ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex-1 overflow-y-auto p-8 space-y-6 max-h-[600px] custom-scrollbar">
            {transcriptions.map((t, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex ${t.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] px-6 py-4 rounded-2xl text-base ${t.type === 'user' ? 'bg-blue-600 text-white' : (theme === 'dark' ? 'bg-slate-900 border border-slate-800 text-slate-200' : 'bg-slate-100 text-slate-800')}`}>
                  {t.text}
                  {t.type === 'ai' && (
                    <div className={`mt-2 pt-2 border-t ${theme === 'dark' ? 'border-slate-700' : 'border-slate-300'}`}>
                      <div className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                        <strong>{L('AI говорит:', 'AI айтады:', 'AI says:', 'KI sagt:')}</strong> {t.text}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      <div className="w-full lg:w-[420px] flex justify-center lg:justify-self-center">
        <AnimatePresence>
          {cueCard ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, x: 20 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              className={`sticky top-28 w-full max-w-md p-1 rounded-[2.5rem] bg-gradient-to-b from-blue-600 to-indigo-700 shadow-2xl`}
            >
              <div className={`rounded-[2.4rem] p-8 ${theme === 'dark' ? 'bg-[#0f172a]' : 'bg-white'}`}>
                <div className="flex justify-between items-start mb-10">
                  <div className="bg-red-600 text-white px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest">
                    IELTS Speaking Part 2
                  </div>
                  <span className="text-3xl">🎴</span>
                </div>

                <div className="mb-8 pb-8 border-b border-slate-500/10">
                  <p className="text-[10px] font-black uppercase tracking-widest text-blue-500 mb-2">{L('Категория', 'Санат', 'Category', 'Kategorie')}: {cueCard.category}</p>
                  <h3 className={`text-2xl font-black uppercase tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{cueCard.topic}</h3>
                </div>

                <div className="space-y-6">
                  <p className="text-xs font-bold opacity-60">You should say:</p>
                  {cueCard.prompts.map((p, i) => (
                    <div key={i} className="flex gap-4 items-start">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                      <p className={`text-sm font-medium leading-relaxed ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>{p}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-12 p-5 rounded-2xl bg-blue-600/5 border border-blue-500/10 flex items-center gap-4">
                  <span className="text-2xl">⏳</span>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{L('Время на подготовку', 'Дайындық уақыты', 'Preparation Time', 'Vorbereitungszeit')}</p>
                    <p className="text-sm font-bold">{L('1 минута', '1 минут', '1 Minute', '1 Minute')}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className={`w-full p-10 text-center rounded-[2.5rem] border-2 border-dashed ${theme === 'dark' ? 'border-slate-800' : 'border-slate-200'} opacity-30`}>
              <p className="text-4xl mb-6">🃏</p>
              <p className="font-bold">{L('Нажмите «Генерация карточки», чтобы начать практику Part 2', 'Part 2 практикасын бастау үшін «Карточка жасау» батырмасын басыңыз', 'Press "New card" to start Part 2 practice', 'Drücke "Neue Karte", um die Part-2-Übung zu starten')}</p>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default SpeakingLab;
