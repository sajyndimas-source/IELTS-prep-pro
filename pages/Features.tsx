
import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { tr } from '../utils/i18n';

const Features: React.FC = () => {
  const { theme, language } = useApp();
  const L = (ru: string, kk: string, en: string, de: string) => tr(language, ru, kk, en, de);

  const features = [
    {
      title: "AI Speaking Examiner",
      icon: "🎙️",
      description: L("Первый в мире AI-экзаменатор на базе Gemini Live API. Распознает речь в реальном времени, поддерживает естественный диалог и дает мгновенный фидбек по Part 1, 2 и 3.", "Әлемдегі алғашқы Gemini Live API негізіндегі AI-экзаменатор. Сөйлеуді нақты уақытта таниды, табиғи диалогты қолдайды және Part 1, 2, 3 бойынша лезде кері байланыс береді.", "The world's first AI examiner powered by the Gemini Live API. It recognises speech in real time, supports natural dialogue and gives instant feedback on Parts 1, 2 and 3.", "Der weltweit erste KI-Prüfer auf Basis der Gemini Live API. Erkennt Sprache in Echtzeit, unterstützt natürlichen Dialog und gibt sofortiges Feedback zu den Teilen 1, 2 und 3."),
      highlights: [L("Естественные паузы","Табиғи кідірістер","Natural pauses","Natürliche Pausen"), L("Анализ произношения","Айтылымды талдау","Pronunciation analysis","Ausspracheanalyse"), L("Подсказки слов","Сөз меңзеулері","Word hints","Worthinweise")]
    },
    {
      title: "Writing Analysis",
      icon: "🖋️",
      description: L("Наш алгоритм анализирует эссе по официальным критериям IELTS: Task Response, Cohesion, Vocabulary и Grammar. Вы получаете примерный Band Score за секунды.", "Біздің алгоритм эссені IELTS ресми критерийлері бойынша талдайды: Task Response, Cohesion, Vocabulary және Grammar. Сіз бірнеше секунд ішінде шамамен Band Score аласыз.", "Our algorithm analyses your essay against official IELTS criteria: Task Response, Cohesion, Vocabulary and Grammar. You get an estimated Band Score in seconds.", "Unser Algorithmus analysiert deinen Aufsatz nach offiziellen IELTS-Kriterien: Task Response, Kohärenz, Wortschatz und Grammatik. Du erhältst in Sekunden einen geschätzten Band Score."),
      highlights: ["Band Score Prediction", L("Исправление грамматики","Грамматиканы түзету","Grammar correction","Grammatikkorrektur"), L("Варианты перефразирования","Парафраз нұсқалары","Paraphrasing options","Paraphrasierungsoptionen")]
    },
    {
      title: "Smart Reading (Скоро)",
      icon: "📖",
      description: L("Адаптивные тексты, которые подстраиваются под ваш уровень. Если вы ошибаетесь, AI объясняет, почему правильный ответ именно такой, основываясь на контексте.", "Деңгейіңізге бейімделетін мәтіндер. Қате болсаңыз, AI контекстке сүйене отырып, дұрыс жауап неге осындай екенін түсіндіреді.", "Adaptive texts that adjust to your level. If you make a mistake, AI explains why the correct answer is what it is, based on context.", "Adaptive Texte, die sich deinem Niveau anpassen. Wenn du einen Fehler machst, erklärt die KI anhand des Kontexts, warum die richtige Antwort so ist."),
      highlights: [L("Поиск синонимов","Синонимдерді іздеу","Synonym search","Synonymsuche"), L("Объяснение логики","Логиканы түсіндіру","Logic explanation","Logikerklärung"), L("Таймер экзамена","Емтихан таймері","Exam timer","Prüfungsuhr")]
    },
    {
      title: "Listening Lab (Скоро)",
      icon: "🎧",
      description: L("Генерация уникальных аудио-заданий с разными акцентами (британский, австралийский, американский). AI проверяет ваши ответы и указывает на ловушки в вопросах.", "Әртүрлі акценттермен (британдық, австралиялық, американдық) бірегей аудио тапсырмаларды жасау. AI жауаптарыңызды тексеріп, сұрақтардағы тұзақтарды көрсетеді.", "Generation of unique audio tasks with different accents (British, Australian, American). AI checks your answers and points out traps in the questions.", "Erstellung einzigartiger Audio-Aufgaben mit verschiedenen Akzenten (britisch, australisch, amerikanisch). Die KI prüft deine Antworten und weist auf Fallen in den Fragen hin."),
      highlights: [L("Разные акценты","Әртүрлі акценттер","Different accents","Verschiedene Akzente"), L("Транскрипция","Транскрипция","Transcription","Transkription"), L("Разбор ошибок","Қателерді талдау","Error analysis","Fehleranalyse")]
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-20">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-20"
      >
        <h1 className={`text-4xl md:text-6xl font-black mb-6 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
          {L('Возможности', 'Мүмкіндіктер', 'Features', 'Funktionen')} <span className="gradient-text">IELTS AI Prep</span>
        </h1>
        <p className="text-xl opacity-60 max-w-3xl mx-auto">
          {L('Мы объединили последние достижения в области LLM (Large Language Models) с требованиями экзамена IELTS, чтобы создать идеальный тренажер.', 'Біз LLM (Large Language Models) саласындағы соңғы жетістіктерді IELTS емтиханы талаптарымен біріктіріп, тамаша жаттығу жасадык.', 'We combined the latest advances in LLMs (Large Language Models) with IELTS exam requirements to create the perfect trainer.', 'Wir haben die neuesten Fortschritte bei LLMs (Large Language Models) mit den Anforderungen der IELTS-Prüfung kombiniert, um den perfekten Trainer zu schaffen.')}
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {features.map((f, idx) => (
          <motion.div 
            key={f.title}
            initial={{ opacity: 0, x: idx % 2 === 0 ? -20 : 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.1 }}
            className={`p-10 rounded-[3rem] border transition-all ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-xl shadow-slate-200/50'}`}
          >
            <div className="flex items-center gap-6 mb-8">
              <div className="w-16 h-16 bg-blue-500 rounded-2xl flex items-center justify-center text-3xl shadow-lg shadow-blue-500/20">
                {f.icon}
              </div>
              <h3 className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{f.title}</h3>
            </div>
            <p className="text-lg opacity-70 leading-relaxed mb-8">
              {f.description}
            </p>
            <div className="flex flex-wrap gap-3">
              {f.highlights.map(h => (
                <span key={h} className={`px-4 py-2 rounded-full text-xs font-bold ${theme === 'dark' ? 'bg-slate-800 text-blue-400 border border-slate-700' : 'bg-blue-50 text-blue-600 border border-blue-100'}`}>
                  {h}
                </span>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div 
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        className="mt-24 p-12 rounded-[3rem] bg-gradient-to-r from-blue-600 to-purple-600 text-white text-center shadow-2xl"
      >
        <h2 className="text-3xl font-black mb-6">{L('Готовы поднять свой Band Score?', 'Band Score-ыңызды арттыруға дайынсыз ба?', 'Ready to raise your Band Score?', 'Bereit, deinen Band Score zu steigern?')}</h2>
        <p className="text-lg opacity-90 mb-10 max-w-2xl mx-auto">{L('Присоединяйтесь к тысячам студентов, которые уже используют AI для подготовки. С Новым Годом — к новым вершинам!', 'Дайындыққа AI пайдаланатын мыңдаған студентке қосылыңыз. Жаңа жылмен — жаңа асуларға!', 'Join thousands of students already using AI to prepare. Happy New Year — to new heights!', 'Schließe dich Tausenden von Studierenden an, die bereits KI zum Lernen nutzen. Frohes neues Jahr — zu neuen Höhen!')}</p>
        <Link 
          to="/practice-hub"
          className="inline-block bg-white text-blue-600 px-10 py-4 rounded-2xl font-black hover:scale-105 transition-transform active:scale-95"
        >
          {L('Начать бесплатно 🎄', 'Тегін бастау 🎄', 'Start for free 🎄', 'Kostenlos starten 🎄')}
        </Link>
      </motion.div>
    </div>
  );
};

export default Features;
