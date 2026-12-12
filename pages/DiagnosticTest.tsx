
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { tr } from '../utils/i18n';

type Q = { category: string; question: string; options: { id: string; text: string }[]; correctAnswer: string };
const opt = (a: string, b: string, c: string) => [{ id: 'A', text: a }, { id: 'B', text: b }, { id: 'C', text: c }];

const GRAMMAR_BANK: Q[] = [
  { category: 'Grammar', question: 'She _____ to the gym every morning.', options: opt('go', 'goes', 'going'), correctAnswer: 'B' },
  { category: 'Grammar', question: 'I have lived in London _____ 2015.', options: opt('for', 'since', 'from'), correctAnswer: 'B' },
  { category: 'Grammar', question: 'If it rains, we _____ stay at home.', options: opt('will', 'would', 'are'), correctAnswer: 'A' },
  { category: 'Grammar', question: 'They _____ already finished the project.', options: opt('have', 'has', 'had'), correctAnswer: 'A' },
  { category: 'Grammar', question: 'He is interested _____ learning languages.', options: opt('in', 'on', 'at'), correctAnswer: 'A' },
  { category: 'Grammar', question: 'This is the best film I _____ ever seen.', options: opt('have', 'am', 'was'), correctAnswer: 'A' },
  { category: 'Grammar', question: 'You _____ smoke in the hospital — it is forbidden.', options: opt('mustn\'t', 'don\'t have to', 'couldn\'t'), correctAnswer: 'A' },
  { category: 'Grammar', question: 'By next year, she _____ her degree.', options: opt('will finish', 'will have finished', 'finishes'), correctAnswer: 'B' },
  { category: 'Grammar', question: 'The report was written _____ the manager.', options: opt('by', 'from', 'with'), correctAnswer: 'A' },
  { category: 'Grammar', question: 'I wish I _____ more free time.', options: opt('have', 'had', 'will have'), correctAnswer: 'B' },
  { category: 'Grammar', question: 'Neither of the answers _____ correct.', options: opt('are', 'is', 'were'), correctAnswer: 'B' },
  { category: 'Grammar', question: 'She suggested _____ a taxi.', options: opt('take', 'taking', 'to take'), correctAnswer: 'B' },
  { category: 'Grammar', question: 'He is used to _____ early.', options: opt('wake up', 'waking up', 'woke up'), correctAnswer: 'B' },
  { category: 'Grammar', question: 'The harder you work, _____ results you get.', options: opt('the better', 'the best', 'better'), correctAnswer: 'A' },
  { category: 'Grammar', question: 'I look forward to _____ you soon.', options: opt('see', 'seeing', 'seen'), correctAnswer: 'B' },
];

const VOCAB_BANK: Q[] = [
  { category: 'Vocabulary', question: 'The word "benevolent" means:', options: opt('cruel', 'kind and generous', 'boring'), correctAnswer: 'B' },
  { category: 'Vocabulary', question: 'Choose the correct word: The company plans to _____ its product line next year.', options: opt('expand', 'expense', 'expanse'), correctAnswer: 'A' },
  { category: 'Vocabulary', question: '"Ambiguous" means:', options: opt('clear', 'having two possible meanings', 'angry'), correctAnswer: 'B' },
  { category: 'Vocabulary', question: 'Choose the synonym of "reluctant":', options: opt('eager', 'unwilling', 'ready'), correctAnswer: 'B' },
  { category: 'Vocabulary', question: 'The word "feasible" is closest to:', options: opt('impossible', 'practical and achievable', 'expensive'), correctAnswer: 'B' },
  { category: 'Vocabulary', question: 'Choose the correct word: Her argument was very _____.', options: opt('compelling', 'repelling', 'propelling'), correctAnswer: 'A' },
  { category: 'Vocabulary', question: '"Resilient" means able to:', options: opt('break easily', 'recover quickly from difficulties', 'give up'), correctAnswer: 'B' },
  { category: 'Vocabulary', question: 'Choose the correct word: The meeting was _____ because of the noise.', options: opt('productive', 'interruptible', 'unproductive'), correctAnswer: 'C' },
  { category: 'Vocabulary', question: 'The word "detrimental" means:', options: opt('harmful', 'helpful', 'neutral'), correctAnswer: 'A' },
  { category: 'Vocabulary', question: 'Choose the correct preposition: She is good _____ mathematics.', options: opt('at', 'in', 'on'), correctAnswer: 'A' },
  { category: 'Vocabulary', question: '"Scrutinize" means:', options: opt('ignore', 'examine closely', 'destroy'), correctAnswer: 'B' },
  { category: 'Vocabulary', question: 'Choose the word with the correct spelling:', options: opt('occured', 'occurred', 'occurrred'), correctAnswer: 'B' },
];

const LOGIC_BANK: Q[] = [
  { category: 'Reading Logic', question: 'All roses are flowers. Some flowers fade quickly. Therefore:', options: opt('All roses fade quickly', 'Some roses may fade quickly', 'No roses fade quickly'), correctAnswer: 'B' },
  { category: 'Reading Logic', question: 'If a student studies daily, they improve. Tom does not study daily. Therefore:', options: opt('Tom improves', 'Tom may still improve for other reasons', 'Tom cannot improve'), correctAnswer: 'B' },
  { category: 'Reading Logic', question: 'The library opens at 9 and closes at 5. It is currently 6 PM. The library is:', options: opt('open', 'closed', 'about to open'), correctAnswer: 'B' },
  { category: 'Reading Logic', question: 'All managers are employees. Sarah is a manager. Therefore Sarah is:', options: opt('an employee', 'not an employee', 'a director'), correctAnswer: 'A' },
  { category: 'Reading Logic', question: 'If it is raining, the match is cancelled. The match is not cancelled. Therefore:', options: opt('It is raining', 'It is not raining', 'We cannot know'), correctAnswer: 'B' },
  { category: 'Reading Logic', question: 'Some birds can fly. All penguins are birds. Therefore:', options: opt('All penguins can fly', 'Penguins may or may not fly', 'No birds can fly'), correctAnswer: 'B' },
  { category: 'Reading Logic', question: 'A is taller than B. B is taller than C. Therefore:', options: opt('A is taller than C', 'C is taller than A', 'They are equal'), correctAnswer: 'A' },
  { category: 'Reading Logic', question: 'If you finish early, you get a bonus. You did not get a bonus. Therefore:', options: opt('You finished early', 'You did not finish early', 'You got a different bonus'), correctAnswer: 'B' },
  { category: 'Reading Logic', question: 'Every square is a rectangle. Every rectangle has four sides. Therefore every square has:', options: opt('three sides', 'four sides', 'five sides'), correctAnswer: 'B' },
  { category: 'Reading Logic', question: 'The train leaves at 8:00. John arrived at 8:15. Therefore John:', options: opt('caught the train', 'missed the train', 'will catch the train'), correctAnswer: 'B' },
];

const shuffle = <T,>(arr: T[]): T[] => [...arr].sort(() => Math.random() - 0.5);

const buildDiagnosticTest = () => {
  const picked = [
    ...shuffle(GRAMMAR_BANK).slice(0, 4),
    ...shuffle(VOCAB_BANK).slice(0, 3),
    ...shuffle(LOGIC_BANK).slice(0, 3),
  ];
  shuffle(picked);
  return { questions: picked.map((q, i) => ({ id: i + 1, ...q })) };
};

const DiagnosticTest: React.FC = () => {
  const { theme, language, userKey } = useApp();
  const L = (ru: string, kk: string, en: string, de: string) => tr(language, ru, kk, en, de);
  const [loading, setLoading] = useState(false);
  const [testData, setTestData] = useState<any>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [result, setResult] = useState<any>(null);

  const startTest = () => {
    setLoading(true);
    try {
      setTestData(buildDiagnosticTest());
    } catch (e) {
      console.error(e);
      alert(L('Ошибка при загрузке теста. Попробуйте снова.', 'Тесті жүктеу қатесі. Қайталап көріңіз.', 'Failed to load the test. Please try again.', 'Fehler beim Laden des Tests. Bitte erneut versuchen.'));
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (optionId: string) => {
    setAnswers({ ...answers, [testData.questions[currentIdx].id]: optionId });
    if (currentIdx < testData.questions.length - 1) {
      setCurrentIdx(currentIdx + 1);
    }
  };

  const finishTest = () => {
    let score = 0;
    testData.questions.forEach((q: any) => {
      if (answers[q.id] === q.correctAnswer) score++;
    });
    
    const band = score <= 2 ? 4.5 : score <= 4 ? 5.5 : score <= 6 ? 6.5 : score <= 8 ? 7.5 : 8.5;
    const finalResult = { score, total: testData.questions.length, band };
    
    localStorage.setItem(`diagnosticResult_${userKey}`, JSON.stringify(finalResult));
    
    setResult(finalResult);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 md:p-10 text-center">
        <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 1.5 }} className="text-5xl md:text-6xl mb-6">🧪</motion.div>
        <h2 className="text-xl md:text-2xl font-black max-w-sm mx-auto">{L('AI формирует ваш персональный тест...', 'AI сіздің жеке тестіңізді дайындауда...', 'AI is creating your personal test...', 'KI erstellt deinen persönlichen Test...')}</h2>
      </div>
    );
  }

  if (result) {
    return (
      <div className="max-w-xl mx-auto px-4 md:px-6 py-12 md:py-20 text-center">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className={`p-8 md:p-12 rounded-[2.5rem] md:rounded-[3rem] border shadow-2xl ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'}`}>
          <h2 className="text-3xl md:text-4xl font-black mb-6">{L('Ваш уровень','Сіздің деңгейіңіз','Your level','Dein Niveau')} 📊</h2>
          <div className="text-7xl md:text-8xl font-black text-blue-500 mb-4">{result.band}</div>
          <p className="text-slate-500 mb-8 font-bold uppercase tracking-widest text-[10px] md:text-xs">{L('Прогнозируемый Band Score','Болжамды Band Score','Estimated Band Score','Geschätzter Band Score')}</p>
          <div className="p-4 md:p-6 bg-blue-600/10 rounded-2xl text-left mb-10">
             <p className="text-xs md:text-sm" dangerouslySetInnerHTML={{ __html: L('Вы ответили правильно на <b>{score} из {total}</b> вопросов.', 'Сіз <b>{total} сұрақтың {score}</b>-уіне дұрыс жауап бердіңіз.', 'You answered <b>{score} of {total}</b> questions correctly.', 'Du hast <b>{score} von {total}</b> Fragen richtig beantwortet.').replace('{score}', String(result.score)).replace('{total}', String(result.total)) }} />
             <p className="text-[10px] md:text-xs mt-2 opacity-60 leading-relaxed">{L('Этот результат основан на быстрой диагностике Grammar, Vocabulary и Logic. Начните практику в Хабе для точных результатов!', 'Бұл нәтиже Grammar, Vocabulary және Logic бойынша жылдам диагностикаға негізделген. Нақты нәтижелер үшін Хабта жаттығуды бастаңыз!', 'This result is based on a quick diagnostic of Grammar, Vocabulary and Logic. Start practising in the Hub for accurate results!', 'Dieses Ergebnis basiert auf einer kurzen Diagnose zu Grammar, Vocabulary und Logic. Beginne im Hub zu üben, um genaue Ergebnisse zu erhalten!')}</p>
          </div>
          <button onClick={() => window.location.href='/practice-hub'} className="w-full bg-blue-600 text-white py-4 md:py-5 rounded-xl md:rounded-2xl font-black text-lg md:text-xl shadow-lg shadow-blue-500/20 active:scale-95 transition-transform">{L('В Личный Хаб','Жеке Хабқа','To My Hub','Zum Hub')} 🚀</button>
        </motion.div>
      </div>
    );
  }

  if (testData) {
    const q = testData.questions[currentIdx];
    return (
      <div className="max-w-2xl mx-auto px-4 md:px-6 py-10 md:py-20">
        <div className="mb-6 md:mb-8 flex justify-between items-center">
          <span className="text-[10px] font-black opacity-40 uppercase tracking-widest">{L('Вопрос','Сұрақ','Question','Frage')} {currentIdx + 1} / {testData.questions.length}</span>
          <div className="w-24 md:w-32 h-2 bg-slate-800 rounded-full overflow-hidden">
             <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${((currentIdx + 1) / testData.questions.length) * 100}%` }} />
          </div>
        </div>
        <motion.div key={currentIdx} initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className={`p-6 md:p-10 rounded-2xl md:rounded-[2.5rem] border shadow-2xl ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'}`}>
          <span className="text-[9px] md:text-[10px] font-black uppercase text-blue-500 mb-2 block tracking-widest">{q.category}</span>
          <h3 className="text-xl md:text-2xl font-bold mb-8 md:mb-10 leading-tight">{q.question}</h3>
          <div className="space-y-3 md:space-y-4">
            {q.options.map((opt: any) => (
              <button key={opt.id} onClick={() => handleAnswer(opt.id)} className={`w-full text-left p-4 md:p-5 rounded-xl md:rounded-2xl border transition-all flex items-center gap-4 ${answers[q.id] === opt.id ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : (theme === 'dark' ? 'bg-slate-900 border-slate-700 hover:border-blue-500/50' : 'bg-slate-50 border-slate-200 hover:border-blue-300')}`}>
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-black shrink-0 ${answers[q.id] === opt.id ? 'bg-white/20' : 'bg-slate-500/10 opacity-50'}`}>{opt.id}</span> 
                <span className="text-sm md:text-base font-medium">{opt.text}</span>
              </button>
            ))}
          </div>
          {currentIdx === testData.questions.length - 1 && answers[q.id] && (
            <button onClick={finishTest} className="w-full mt-8 md:mt-10 bg-green-600 text-white py-4 md:py-5 rounded-xl md:rounded-2xl font-black text-lg shadow-lg shadow-green-500/20 active:scale-95 transition-transform">{L('Завершить тест','Тесті аяқтау','Finish test','Test beenden')}</button>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-12 md:py-24 text-center">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className={`p-8 md:p-16 rounded-[2.5rem] md:rounded-[3.5rem] border shadow-2xl relative overflow-hidden ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="relative z-10">
          <span className="text-5xl md:text-6xl mb-8 block">🧪</span>
          <h1 className="text-2xl xs:text-3xl md:text-6xl font-black mb-6 leading-tight break-words hyphens-auto">
            {L('Диагностический','Диагностикалық','Diagnostic','Diagnose') + ' '}<br className="hidden md:block" />{L('тест','тест','test','test')}
          </h1>
          <p className="text-sm md:text-xl opacity-60 max-w-2xl mx-auto mb-10 md:mb-12 leading-relaxed">
            {L('Узнайте свой примерный Band Score за 10 вопросов. AI проверит знания Grammar, Vocabulary и Reading Logic.', '10 сұрақ арқылы шамамен Band Score-ыңызды біліңіз. AI Grammar, Vocabulary және Reading Logic біліміңізді тексереді.', 'Find out your approximate Band Score in 10 questions. AI will test your Grammar, Vocabulary and Reading Logic.', 'Finde in 10 Fragen deinen ungefähren Band Score heraus. Die KI prüft deine Kenntnisse in Grammar, Vocabulary und Reading Logic.')}
          </p>
          <button onClick={startTest} className="bg-blue-600 text-white px-8 md:px-12 py-4 md:py-5 rounded-xl md:rounded-2xl font-black text-lg md:text-xl hover:bg-blue-700 hover:scale-105 transition-all shadow-xl shadow-blue-500/20 active:scale-95">
            {L('Начать диагностику','Диагностиканы бастау','Start diagnostic','Diagnose starten')} 🚀
          </button>
        </div>
        <div className="absolute top-0 right-0 p-8 opacity-5">
           <svg className="w-64 h-64" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>
        </div>
      </motion.div>
    </div>
  );
};

export default DiagnosticTest;
