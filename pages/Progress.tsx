
import React from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { tr } from '../utils/i18n';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  PieChart, Pie, Cell, BarChart, Bar
} from 'recharts';

type ProgressPoint = {
  date: number;
  listening: number;
  reading: number;
  writing: number;
  speaking: number;
};

const generateMockData = (): ProgressPoint[] => {
  const now = new Date();
  const points: ProgressPoint[] = [
    { date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 28).getTime(), listening: 5.5, reading: 6.0, writing: 5.0, speaking: 5.5 },
    { date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 21).getTime(), listening: 6.0, reading: 6.5, writing: 5.5, speaking: 6.0 },
    { date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 14).getTime(), listening: 6.5, reading: 6.5, writing: 6.0, speaking: 6.5 },
    { date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7).getTime(), listening: 7.0, reading: 7.0, writing: 6.5, speaking: 7.0 },
    { date: now.getTime(), listening: 7.5, reading: 7.5, writing: 7.0, speaking: 7.5 },
  ];
  return points.sort((a, b) => a.date - b.date);
};

const radarData = [
  { subject: 'Listening', A: 7.5, fullMark: 9 },
  { subject: 'Reading', A: 7.5, fullMark: 9 },
  { subject: 'Writing', A: 7.0, fullMark: 9 },
  { subject: 'Speaking', A: 7.5, fullMark: 9 },
  { subject: 'Grammar', A: 8.0, fullMark: 9 },
  { subject: 'Vocab', A: 7.0, fullMark: 9 },
];

const pieData = [
  { name: 'Listening', value: 7.5, color: '#3b82f6' },
  { name: 'Reading', value: 7.5, color: '#22c55e' },
  { name: 'Writing', value: 7.0, color: '#a855f7' },
  { name: 'Speaking', value: 7.5, color: '#f97316' },
];

const tableData = [
  { date: '15 янв', listening: 5.5, reading: 6.0, writing: 5.0, speaking: 5.5, total: 5.5 },
  { date: '22 янв', listening: 6.0, reading: 6.5, writing: 5.5, speaking: 6.0, total: 6.0 },
  { date: '29 янв', listening: 6.5, reading: 6.5, writing: 6.0, speaking: 6.5, total: 6.4 },
  { date: '5 фев', listening: 7.0, reading: 7.0, writing: 6.5, speaking: 7.0, total: 6.9 },
  { date: '12 фев', listening: 7.5, reading: 7.5, writing: 7.0, speaking: 7.5, total: 7.4 },
];

const barData = [
  { skill: 'Listening', current: 7.5, target: 8.0 },
  { skill: 'Reading', current: 7.5, target: 8.5 },
  { skill: 'Writing', current: 7.0, target: 8.0 },
  { skill: 'Speaking', current: 7.5, target: 8.5 },
];

const Progress: React.FC = () => {
  const { theme, language } = useApp();
  const L = (ru: string, kk: string, en: string, de: string) => tr(language, ru, kk, en, de);
  const skillName = (s: string) => ({ Listening: L('Аудирование','Тыңдалым','Listening','Hören'), Reading: L('Чтение','Оқу','Reading','Lesen'), Writing: L('Письмо','Жазу','Writing','Schreiben'), Speaking: L('Говорение','Сөйлеу','Speaking','Sprechen'), Grammar: L('Грамматика','Грамматика','Grammar','Grammatik'), Vocab: L('Словарный запас','Сөздік қор','Vocabulary','Wortschatz') } as Record<string,string>)[s] || s;
  const localizedRadar = radarData.map(d => ({ ...d, subject: skillName(d.subject) }));
  const mockData = generateMockData();
  const dateFormatter = new Intl.DateTimeFormat(({ ru: 'ru-RU', kk: 'kk-KZ', en: 'en-US', de: 'de-DE' } as const)[language], {
    day: 'numeric',
    month: 'short',
  });

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <header className="mb-12">
        <h2 className={`text-4xl font-black mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{L('Ваш прогресс','Сіздің прогресіңіз','Your progress','Dein Fortschritt')} 📈</h2>
        <p className="opacity-50 font-medium">{L('AI-анализ вашего роста за последний месяц','Соңғы айдағы дамуыңыздың AI-талдауы','AI analysis of your growth over the last month','KI-Analyse deines Wachstums im letzten Monat')}</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className={`col-span-1 p-8 rounded-[2.5rem] border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-xl shadow-slate-200/50'}`}
        >
          <h3 className="text-xl font-bold mb-8">{L('Баланс навыков','Дағды баланс','Skill balance','Fähigkeitsbalance')}</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={localizedRadar}>
                <PolarGrid stroke={theme === 'dark' ? '#334155' : '#e2e8f0'} />
                <PolarAngleAxis dataKey="subject" tick={{ fill: theme === 'dark' ? '#94a3b8' : '#64748b', fontSize: 10 }} />
                <Radar
                  name="Current Score"
                  dataKey="A"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.6}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`col-span-1 lg:col-span-2 p-8 rounded-[2.5rem] border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-xl shadow-slate-200/50'}`}
        >
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-xl font-bold">{L('Динамика Band Score','Band Score динамикасы','Band Score trend','Band-Score-Trend')}</h3>
            <div className="flex gap-2">
              <span className="flex items-center gap-1 text-[10px] font-bold text-blue-500"><div className="w-2 h-2 rounded-full bg-blue-500"/> Listening</span>
              <span className="flex items-center gap-1 text-[10px] font-bold text-green-500"><div className="w-2 h-2 rounded-full bg-green-500"/> Reading</span>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mockData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'dark' ? '#334155' : '#f1f5f9'} />
                <XAxis
                  dataKey="date"
                  type="number"
                  scale="time"
                  domain={['dataMin', 'dataMax']}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  dy={10}
                  tickFormatter={(value) => dateFormatter.format(new Date(value))}
                />
                <YAxis domain={[4, 9]} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: theme === 'dark' ? '#0f172a' : '#fff', 
                    borderRadius: '16px', 
                    border: 'none',
                    boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'
                  }} 
                  labelFormatter={(value) => dateFormatter.format(new Date(value))}
                />
                <Line type="monotone" dataKey="listening" stroke="#3b82f6" strokeWidth={4} dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="reading" stroke="#22c55e" strokeWidth={4} dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="writing" stroke="#a855f7" strokeWidth={4} dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="speaking" stroke="#f97316" strokeWidth={4} dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`mb-12 p-8 rounded-[2.5rem] border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-xl shadow-slate-200/50'}`}
      >
        <h3 className="text-xl font-bold mb-8">{L('История прогресса','Прогресс тарихы','Progress history','Fortschrittshistorie')}</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className={`border-b ${theme === 'dark' ? 'border-slate-700' : 'border-slate-200'}`}>
                <th className="text-left py-3 px-4 font-bold text-sm">{L('Дата','Күні','Date','Datum')}</th>
                <th className="text-center py-3 px-4 font-bold text-sm text-blue-500">Listening</th>
                <th className="text-center py-3 px-4 font-bold text-sm text-green-500">Reading</th>
                <th className="text-center py-3 px-4 font-bold text-sm text-purple-500">Writing</th>
                <th className="text-center py-3 px-4 font-bold text-sm text-orange-500">Speaking</th>
                <th className="text-center py-3 px-4 font-bold text-sm">{L('Средний','Орташа','Average','Durchschnitt')}</th>
              </tr>
            </thead>
            <tbody>
              {tableData.map((row, index) => (
                <tr key={index} className={`border-b ${theme === 'dark' ? 'border-slate-800' : 'border-slate-100'}`}>
                  <td className="py-3 px-4 text-sm font-medium">{row.date}</td>
                  <td className="text-center py-3 px-4">
                    <span className="inline-flex items-center justify-center w-12 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
                      {row.listening}
                    </span>
                  </td>
                  <td className="text-center py-3 px-4">
                    <span className="inline-flex items-center justify-center w-12 h-6 rounded-full bg-green-100 text-green-700 text-xs font-bold">
                      {row.reading}
                    </span>
                  </td>
                  <td className="text-center py-3 px-4">
                    <span className="inline-flex items-center justify-center w-12 h-6 rounded-full bg-purple-100 text-purple-700 text-xs font-bold">
                      {row.writing}
                    </span>
                  </td>
                  <td className="text-center py-3 px-4">
                    <span className="inline-flex items-center justify-center w-12 h-6 rounded-full bg-orange-100 text-orange-700 text-xs font-bold">
                      {row.speaking}
                    </span>
                  </td>
                  <td className="text-center py-3 px-4">
                    <span className="inline-flex items-center justify-center w-12 h-6 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                      {row.total}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <ScoreMetric label={L('Аудирование','Тыңдалым','Listening','Hören')} score="7.5" delta="+2.0" theme={theme} color="text-blue-500" />
        <ScoreMetric label={L('Чтение','Оқу','Reading','Lesen')} score="7.5" delta="+1.5" theme={theme} color="text-green-500" />
        <ScoreMetric label={L('Письмо','Жазу','Writing','Schreiben')} score="7.0" delta="+2.0" theme={theme} color="text-purple-500" />
        <ScoreMetric label={L('Говорение','Сөйлеу','Speaking','Sprechen')} score="7.5" delta="+2.0" theme={theme} color="text-orange-500" />
      </div>

      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className={`mt-12 p-8 rounded-[2rem] border-2 border-dashed ${theme === 'dark' ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-slate-50'}`}
      >
        <div className="flex gap-4 items-start">
          <span className="text-3xl">🤖</span>
          <div>
            <h4 className="font-bold text-lg mb-2">{L('Совет от AI-Наставника','AI-мұғалімнен кеңес','Tip from your AI mentor','Tipp von deinem KI-Mentor')}</h4>
            <p className="text-sm opacity-70 leading-relaxed max-w-3xl">
              {L('Ваш Band Score вырос в среднем на 1.75 балла за 4 недели! Самый большой прогресс заметен в Listening. Обратите внимание на Writing Task 2 — ваши оценки по критерию "Lexical Resource" начали расти, но "Coherence" все еще требует внимания. Попробуйте попрактиковаться с вводными фразами сегодня.', 'Band Score 4 аптада орташа 1.75 баллге өсті! Ең үлкен прогресс Listening-те. Writing Task 2-ге назар аударыңыз — "Lexical Resource" бағалары өсті, бірақ "Coherence" әлі де назарды талап етеді. Бүгін кіріспе фразалармен жаттығу жасаңыз.', 'Your Band Score grew by an average of 1.75 points in 4 weeks! The biggest progress is in Listening. Pay attention to Writing Task 2 — your "Lexical Resource" scores are rising, but "Coherence" still needs work. Try practising intro phrases today.', 'Dein Band Score ist in 4 Wochen durchschnittlich um 1,75 Punkte gestiegen! Der größte Fortschritt zeigt sich bei Listening. Achte auf Writing Task 2 — deine Werte für "Lexical Resource" steigen, aber "Coherence" braucht noch Aufmerksamkeit. Übe heute Einleitungsphrasen.')}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

const ScoreMetric: React.FC<{label: string, score: string, delta: string, theme: string, color: string}> = ({ label, score, delta, theme, color }) => (
  <div className={`p-6 rounded-3xl border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
    <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-2">{label}</p>
    <div className="flex items-end gap-2">
      <span className={`text-4xl font-black ${color}`}>{score}</span>
      <span className="text-xs font-bold text-green-500 mb-1.5">{delta} ↑</span>
    </div>
  </div>
);

export default Progress;
