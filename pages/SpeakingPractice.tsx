
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { createLiveSpeakingSession } from '../services/geminiService';
import { decode, decodeAudioData, createBlob } from '../services/audioUtils';
import { TranscriptionItem } from '../types';

const SpeakingPractice: React.FC = () => {
  const { theme } = useApp();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [transcriptions, setTranscriptions] = useState<TranscriptionItem[]>([]);
  const [analysis, setAnalysis] = useState<{ pronunciation?: string; grammar?: string; fluency?: string }>({});

  const nextStartTimeRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const streamRef = useRef<MediaStream | null>(null);
  const sessionPromiseRef = useRef<any>(null);

  const questions = [
    "Tell me about your hometown. What is it like?",
    "Do you prefer to study in the morning or in the evening? Why?",
    "What kind of music do you like listening to?",
    "How has technology changed the way people communicate in your country?"
  ];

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
    setAnalysis({});
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        outputNodeRef.current = audioContextRef.current.createGain();
        outputNodeRef.current.connect(audioContextRef.current.destination);
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Use hardware rate to avoid NotSupportedError in MediaStreamSource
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
            sessionPromiseRef.current?.then((session: any) => {
              session.sendRealtimeInput({ media: pcmBlob });
            });
          };
          source.connect(scriptProcessor);
          scriptProcessor.connect(inputAudioCtx.destination);

          // Trigger initial prompt from AI based on current question
          sessionPromiseRef.current.then((session: any) => {
             session.sendRealtimeInput({ 
               text: `The student is answering the following IELTS question: "${questions[currentQuestionIndex]}". Please evaluate their pronunciation, grammar, and fluency after they finish speaking.` 
             });
          });
        },
        onmessage: async (message: any) => {
          const audioBase64 = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
          if (audioBase64 && audioContextRef.current) {
            const ctx = audioContextRef.current;
            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
            const audioBuffer = await decodeAudioData(decode(audioBase64), ctx, 24000, 1);
            const source = ctx.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(outputNodeRef.current!);
            source.addEventListener('ended', () => sourcesRef.current.delete(source));
            source.start(nextStartTimeRef.current);
            nextStartTimeRef.current += audioBuffer.duration;
            sourcesRef.current.add(source);
          }

          if (message.serverContent?.outputTranscription) {
            const text = message.serverContent.outputTranscription.text;
            setTranscriptions(prev => [...prev, { type: 'ai', text, timestamp: Date.now() }]);
            
            // Basic parsing of feedback if the AI provides it in a structured way
            if (text.toLowerCase().includes('pronunciation')) setAnalysis(prev => ({ ...prev, pronunciation: text }));
          } else if (message.serverContent?.inputTranscription) {
            setTranscriptions(prev => [...prev, { type: 'user', text: message.serverContent.inputTranscription.text, timestamp: Date.now() }]);
          }

          if (message.serverContent?.interrupted) {
            sourcesRef.current.forEach(s => s.stop());
            sourcesRef.current.clear();
            nextStartTimeRef.current = 0;
          }
        },
        onerror: (e: any) => {
          console.error("Session Error", e);
          handleStopSession();
        },
        onclose: () => {
          handleStopSession();
        }
      });
    } catch (err) {
      console.error(err);
      setIsConnecting(false);
    }
  };

  useEffect(() => {
    return () => handleStopSession();
  }, [handleStopSession]);

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setTranscriptions([]);
      setAnalysis({});
      if (isSessionActive) handleStopSession();
    }
  };

  const handlePrevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
      setTranscriptions([]);
      setAnalysis({});
      if (isSessionActive) handleStopSession();
    }
  };

  return (
    <div className={`min-h-screen pt-12 px-6 pb-24 transition-colors duration-300 ${theme === 'dark' ? 'bg-[#0f172a]' : 'bg-slate-50'}`}>
      <div className="max-w-4xl mx-auto">
        <Link to="/practice-hub" className="text-slate-500 hover:text-blue-500 transition-colors flex items-center gap-2 mb-8 text-sm font-medium">
          <span>←</span> Назад в Хаб
        </Link>

        <div className={`rounded-[2.5rem] shadow-2xl overflow-hidden mb-8 border transition-all ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className={`p-10 border-b ${theme === 'dark' ? 'border-slate-800 bg-slate-800/30' : 'border-slate-100 bg-slate-50/50'}`}>
            <h1 className={`text-3xl font-bold mb-3 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>IELTS Speaking Coach</h1>
            <p className="text-slate-500 text-sm">Ответьте на вопрос вслух. AI проанализирует вашу речь на предмет произношения, грамматики и беглости.</p>
          </div>

          <div className="p-10">
            <div className={`rounded-2xl p-8 border-l-4 border-orange-600 relative mb-10 transition-colors ${theme === 'dark' ? 'bg-slate-900/50' : 'bg-orange-50/30'}`}>
              <div className="mb-4 flex justify-between items-center">
                <span className="text-orange-500 font-black text-[10px] uppercase tracking-widest">Вопрос {currentQuestionIndex + 1} из {questions.length}</span>
                {isSessionActive && (
                   <span className="flex items-center gap-2 text-xs font-bold text-green-500">
                     <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" /> Идет запись
                   </span>
                )}
              </div>
              <h3 className={`font-bold text-2xl leading-snug ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                {questions[currentQuestionIndex]}
              </h3>
            </div>

            <div className="flex flex-col items-center justify-center py-10">
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={isSessionActive ? handleStopSession : startSession}
                disabled={isConnecting}
                className={`w-28 h-28 rounded-full flex items-center justify-center shadow-2xl transition-all ${
                  isSessionActive 
                    ? 'bg-red-500 shadow-red-900/40 rotate-90' 
                    : 'bg-orange-600 shadow-orange-900/40'
                } ${isConnecting ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {isConnecting ? (
                  <div className="w-8 h-8 border-4 border-white/30 border-t-white rounded-full animate-spin" />
                ) : isSessionActive ? (
                  <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
                ) : (
                  <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                )}
              </motion.button>
              <p className={`mt-6 text-sm font-medium ${isSessionActive ? 'text-red-500 animate-pulse' : 'text-slate-500'}`}>
                {isConnecting ? 'Подключение к AI...' : isSessionActive ? 'Нажмите, чтобы завершить ответ' : 'Нажмите, чтобы начать отвечать'}
              </p>
            </div>

            <AnimatePresence>
              {(transcriptions.length > 0 || isSessionActive) && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`mt-10 p-6 rounded-2xl border ${theme === 'dark' ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}
                >
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-4">Ваша речь:</h4>
                  <div className="space-y-4 max-h-48 overflow-y-auto custom-scrollbar pr-2">
                    {transcriptions.filter(t => t.type === 'user').map((t, i) => (
                      <p key={i} className={`text-lg font-medium italic ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                        "{t.text}"
                      </p>
                    ))}
                    {transcriptions.filter(t => t.type === 'user').length === 0 && isSessionActive && (
                      <p className="text-slate-500 italic animate-pulse">Слушаю...</p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {transcriptions.some(t => t.type === 'ai') && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={`mt-8 p-8 rounded-3xl border-2 border-blue-500/20 ${theme === 'dark' ? 'bg-blue-600/5' : 'bg-blue-50'}`}
                >
                  <div className="flex items-center gap-3 mb-6">
                    <span className="text-2xl">🤖</span>
                    <h4 className={`text-xl font-bold ${theme === 'dark' ? 'text-blue-400' : 'text-blue-700'}`}>Анализ от AI</h4>
                  </div>
                  <div className="space-y-4">
                    {transcriptions.filter(t => t.type === 'ai').map((t, i) => (
                      <div key={i} className={`text-sm leading-relaxed ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                        {t.text}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex justify-between items-center mt-12 pt-8 border-t border-inherit">
              <button 
                onClick={handlePrevQuestion}
                disabled={currentQuestionIndex === 0}
                className={`px-6 py-3 rounded-xl font-bold border transition-all ${
                  currentQuestionIndex === 0 
                    ? 'opacity-30 cursor-not-allowed text-slate-400 border-slate-200' 
                    : (theme === 'dark' ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50')
                }`}
              >
                Предыдущий вопрос
              </button>
              <button 
                onClick={handleNextQuestion}
                disabled={currentQuestionIndex === questions.length - 1}
                className={`px-8 py-3 rounded-xl font-bold transition-all ${
                  currentQuestionIndex === questions.length - 1
                    ? 'opacity-30 cursor-not-allowed bg-slate-200 text-slate-400' 
                    : 'bg-orange-600 text-white hover:bg-orange-700 shadow-lg shadow-orange-900/20 active:scale-95'
                }`}
              >
                Следующий вопрос
              </button>
            </div>
          </div>
        </div>

        <div className={`p-6 rounded-2xl border-l-4 border-blue-400 flex gap-4 ${theme === 'dark' ? 'bg-blue-600/10' : 'bg-blue-50'}`}>
          <span className="text-xl">💡</span>
          <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
            <span className="font-bold text-blue-500">Совет:</span> Постарайтесь говорить не менее 45 секунд на каждый вопрос. AI оценит не только правильность слов, но и естественность ваших интонаций.
          </p>
        </div>
      </div>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: ${theme === 'dark' ? '#334155' : '#cbd5e1'};
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
};

export default SpeakingPractice;
