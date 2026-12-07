
import React from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { tr } from '../utils/i18n';

const About: React.FC = () => {
  const { theme, language } = useApp();
  const L = (ru: string, kk: string, en: string, de: string) => tr(language, ru, kk, en, de);

  return (
    <div className="max-w-5xl mx-auto px-6 py-20">
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-16"
      >
        <section className="text-center">
          <span className="text-blue-500 font-black uppercase tracking-widest text-sm">{L('О проекте','Жоба туралы','About','Über uns')}</span>
          <h1 className={`text-5xl md:text-7xl font-black mt-6 mb-8 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            {L('Будущее подготовки к', 'Дайындықтың болашағы:', 'The future of', 'Die Zukunft der')}{' '}
            <span className="gradient-text">{L('IELTS', 'IELTS', 'IELTS prep', 'IELTS-Vorbereitung')}</span>
          </h1>
          <p className="text-xl opacity-60 leading-relaxed max-w-3xl mx-auto">
            {L('IELTS AI Prep родился из идеи, что качественная подготовка к международным экзаменам должна быть доступна каждому, независимо от стоимости услуг репетиторов.', 'IELTS AI Prep халықаралық емтихандарға сапалы дайындық әркімге, репетитор қызметтерінің құнына қарамастан, қолжетімді болуы керек деген идеядан туды.', 'IELTS AI Prep was born from the idea that quality preparation for international exams should be available to everyone, regardless of the cost of tutors.', 'IELTS AI Prep entstand aus der Idee, dass hochwertige Vorbereitung auf internationale Prüfungen für jeden zugänglich sein sollte – unabhängig von den Kosten für Nachhilfe.')}
          </p>
        </section>

        <div className={`grid grid-cols-1 md:grid-cols-2 gap-10`}>
          <div className={`p-10 rounded-[2.5rem] border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-lg'}`}>
            <h3 className="text-2xl font-bold mb-6 text-blue-500">{L('Наша миссия','Біздің миссиямыз','Our mission','Unsere Mission')}</h3>
            <p className="opacity-70 leading-relaxed">
              {L('Мы верим, что технологии искусственного интеллекта могут заменить сотни часов скучной зубрежки на живое, интерактивное обучение. Наша цель — помочь 1,000,000 студентов получить Band 7.0 и выше к концу 2025 года.', 'Біз жасанды интеллект технологиялары скучны жаттаудың жүздеген сағатын тірі, интерактивті оқуға ауыстыра алады деп сенеміз. Біздің мақсатымыз — 2025жылдың аязына дейін 1,000,000 студентке Band 7.0 және одан жоғары алуына көмектесу.', 'We believe AI technology can replace hundreds of hours of boring cramming with lively, interactive learning. Our goal is to help 1,000,000 students achieve Band 7.0 or higher by the end of 2025.', 'Wir glauben, dass KI-Technologie Hunderte Stunden langweiligen Paukens durch lebendiges, interaktives Lernen ersetzen kann. Unser Ziel ist es, 1.000.000 Studierenden zu helfen, bis Ende 2025 Band 7.0 oder höher zu erreichen.')}
            </p>
          </div>
          <div className={`p-10 rounded-[2.5rem] border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-lg'}`}>
            <h3 className="text-2xl font-bold mb-6 text-purple-500">{L('Технологии','Технологиялар','Technology','Technologie')}</h3>
            <p className="opacity-70 leading-relaxed">
              {L('Проект построен на базе моделей Google Gemini 2.5 и 3. Мы используем передовые методы обработки звука и текста, чтобы обеспечить максимально точную оценку, соответствующую стандартам British Council и IDP.', 'Жоба Google Gemini 2.5 және 3 модельдері негізінде салынған. Біз дыбыс пен мәтінді өңдеудің озық әдістерін қолданып, British Council және IDP стандарттарына сәйкес барынша дәл баға беруге қол жеткіземіз.', 'The project is built on Google Gemini 2.5 and 3 models. We use advanced sound and text processing methods to provide the most accurate scoring, matching British Council and IDP standards.', 'Das Projekt basiert auf den Google-Gemini-2.5- und 3-Modellen. Wir nutzen fortschrittliche Audio- und Textverarbeitungsmethoden für eine maximal präzise Bewertung nach British-Council- und IDP-Standards.')}
            </p>
          </div>
        </div>

        <section className="py-12">
          <h2 className={`text-3xl font-black mb-12 text-center ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{L('Планы на 2025 год 🚀','2025 жылғы жоспарлар 🚀','Plans for 2025 🚀','Pläne für 2025 🚀')}</h2>
          <div className="space-y-6">
            <RoadmapItem
              month={L('Январь','Қаңтар','January','Januar')}
              title={L('Запуск Listening Lab','Listening Lab іске қосу','Listening Lab launch','Listening-Lab-Start')}
              desc={L('Интеграция аудио-модулей с анализом акцентов.','Акценттерді талдаумен аудио модульдерді біріктіру.','Integration of audio modules with accent analysis.','Integration von Audio-Modulen mit Akzentanalyse.')}
              done={false}
              theme={theme}
            />
            <RoadmapItem
              month={L('Февраль','Ақпан','February','Februar')}
              title={L('Мобильное приложение','Мобильді қолданба','Mobile app','Mobile App')}
              desc={L('iOS и Android версии для практики на ходу.','Жолда жаттығу үшін iOS және Android нұсқалары.','iOS and Android versions for practice on the go.','iOS- und Android-Versionen zum Üben unterwegs.')}
              done={false}
              theme={theme}
            />
            <RoadmapItem
              month={L('Декабрь 2024','2024 желтоқсан','December 2024','Dezember 2024')}
              title={L('Праздничное обновление','Мерекелік жаңарту','Holiday update','Festtags-Update')}
              desc={L('Запуск Speaking Live API и новогодней темы.','Speaking Live API және Жаңа жыл тақырыбын іске қосу.','Speaking Live API launch and New Year theme.','Start der Speaking-Live-API und des Neujahrsthemas.')}
              done={true}
              theme={theme}
            />
          </div>
        </section>

        <section className="text-center p-12 bg-blue-600/5 rounded-[3rem] border border-blue-500/10">
          <span className="text-4xl mb-6 block">✉️</span>
          <h3 className="text-2xl font-bold mb-4">{L('Связаться с нами','Бізбен байланысу','Contact us','Kontaktiere uns')}</h3>
          <p className="opacity-60 mb-8">{L('Есть идеи или нашли баг? Напишите нам, и мы ответим в течение 24 часов.', 'Идеяңыз бар ма немесе қате таптыңыз ба? Бізге жазыңыз, 24 сағат ішінде жауап береміз.', 'Have an idea or found a bug? Write to us and we will reply within 24 hours.', 'Hast du eine Idee oder einen Bug gefunden? Schreib uns, wir antworten innerhalb von 24 Stunden.')}</p>
          <a href="mailto:support@ielts-ai-prep.com" className="text-blue-500 font-black text-lg hover:underline">
            support@ielts-ai-prep.com
          </a>
        </section>
      </motion.div>
    </div>
  );
};

const RoadmapItem: React.FC<{month: string, title: string, desc: string, done: boolean, theme: string}> = ({ month, title, desc, done, theme }) => (
  <div className={`flex gap-6 p-6 rounded-3xl border transition-all ${theme === 'dark' ? 'bg-[#0f172a] border-slate-800' : 'bg-slate-50 border-slate-200'} ${done ? 'opacity-50' : ''}`}>
    <div className={`shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-sm ${done ? 'bg-green-600 text-white' : 'bg-blue-600 text-white'}`}>
      {done ? '✓' : '•'}
    </div>
    <div>
      <div className="flex items-center gap-3 mb-1">
        <span className="text-xs font-black text-blue-500 uppercase tracking-widest">{month}</span>
        <h4 className="font-bold">{title}</h4>
      </div>
      <p className="text-sm opacity-60">{desc}</p>
    </div>
  </div>
);

export default About;
