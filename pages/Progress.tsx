import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { tr } from '../utils/i18n';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';

type SkillBands = { Reading?: number | null; Listening?: number | null; Writing?: number | null; Speaking?: number | null };
type ExamPoint = { date: number; bands: SkillBands; avg: number | null };
type ProgressPoint = { date: number; listening: number; reading: number; writing: number; speaking: number };

const SKILLS = ['Reading', 'Listening', 'Writing', 'Speaking'] as const;
const SKILL_COLORS: Record<string, string> = { Reading: '#22c55e', Listening: '#3b82f6', Writing: '#a855f7', Speaking: '#f97316' };

const Progress: React.FC = () => {
  const { theme, language, userKey } = useApp();
  const L = (ru: string, kk: string, en: string, de: string) => tr(language, ru, kk, en, de);
  const skillName = (s: string) => ({ Listening: L('Аудирование','Тыңдалым','Listening','Hören'), Reading: L('Чтение','Оқу','Reading','Lesen'), Writing: L('Письмо','Жазу','Writing','Schreiben'), Speaking: L('Говорение','Сөйлеу','Speaking','Sprechen') } as Record<string,string>)[s] || s;
  const [exams, setExams] = useState<ExamPoint[]>([]);
  const [overall, setOverall] = useState<number | null>(null);

  useEffect(() => {
    const load = () => {
      try {
        const raw = JSON.parse(localStorage.getItem(`examResults_${userKey}`) || '[]');
        const list: ExamPoint[] = Array.isArray(raw)
          ? raw.filter((e: any) => e && typeof e.date === 'number' && e.bands)
              .map((e: any) => ({ date: e.date, bands: e.bands || {}, avg: typeof e.avg === 'number' ? e.avg : null }))
              .sort((a, b) => a.date - b.date)
          : [];
        setExams(list);
        const diag = JSON.parse(localStorage.getItem(`diagnosticResult_${userKey}`) || 'null');
        setOverall(typeof diag?.band === 'number' ? diag.band : (list.length ? list[list.length - 1].avg : null));
      } catch { setExams([]); setOverall(null); }
    };
    load();
    const onStorage = () => load();
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [userKey]);

  const dateFormatter = new Intl.DateTimeFormat(({ ru: 'ru-RU', kk: 'kk-KZ', en: 'en-US', de: 'de-DE' } as const)[language], {
    day: 'numeric', month: 'short',
  });

  const latest = exams[exams.length - 1];
  const first = exams[0];

  // Line chart: one point per exam, each skill plotted when scored
  const chartData: ProgressPoint[] = exams.map(e => ({
    date: e.date,
    listening: e.bands.Listening ?? NaN,
    reading: e.bands.Reading ?? NaN,
    writing: e.bands.Writing ?? NaN,
    speaking: e.bands.Speaking ?? NaN,
  }));

  const radarData = SKILLS.map(s => ({
    subject: skillName(s),
    A: latest?.bands[s] ?? 0,
    has: latest?.bands[s] != null,
    fullMark: 9,
  }));

  const metrics = SKILLS.map(s => {
    const scores = exams.map(e => e.bands[s]).filter((v): v is number => typeof v === 'number');
    const cur = scores.length ? scores[scores.length - 1] : null;
    const prev = scores.length > 1 ? scores[0] : null;
    const delta = cur !== null && prev !== null ? cur - prev : null;
    return { skill: s, score: cur, delta };
  });

  if (!exams.length && overall === null) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className={`p-12 rounded-[2.5rem] border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-xl'}`}>
          <span className="text-6xl block mb-4">📈</span>
          <h2 className={`text-2xl font-black mb-3 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{L('Пока нет данных','Әзірге деректер жоқ','No data yet','Noch keine Daten')}</h2>
          <p className="opacity-60 font-medium mb-8 max-w-md mx-auto">
            {L('Пройдите пробный экзамен или тренировку — здесь появится ваш прогресс Band Score по каждому навыку.','Сынақ емтиханы немесе жаттығуды өтіңіз — мұнда әр дағды бойынша Band Score прогресіңіз пайда болады.','Take a mock exam or practice test — your Band Score progress for each skill will appear here.','Mach einen Übungstest — dein Band-Score-Fortschritt für jede Fertigkeit erscheint hier.')}
          </p>
          <Link to="/diagnostic" className="inline-block bg-blue-600 text-white px-8 py-4 rounded-2xl font-black hover:bg-blue-700 transition-all">
            {L('Начать диагностику →','Диагностиканы бастау →','Start diagnostic →','Diagnose starten →')}
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <header className="mb-12">
        <h2 className={`text-4xl font-black mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{L('Ваш прогресс','Сіздің прогресіңіз','Your progress','Dein Fortschritt')} 📈</h2>
        <p className="opacity-50 font-medium">
          {overall !== null
            ? `${L('Overall Band','Жалпы Band','Overall Band','Gesamt-Band')}: ${overall.toFixed(1)} • ${L('записей','жазба','records','Einträge')}: ${exams.length}`
            : `${L('записей','жазба','records','Einträge')}: ${exams.length}`}
        </p>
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
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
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
          {!latest && <p className="text-center text-xs opacity-50 -mt-4">{L('Пройдите экзамен, чтобы увидеть радар','Радарды көру үшін емтихан өтіңіз','Take an exam to see the radar','Mache einen Test für das Radar')}</p>}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`col-span-1 lg:col-span-2 p-8 rounded-[2.5rem] border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-xl shadow-slate-200/50'}`}
        >
          <h3 className="text-xl font-bold mb-8">{L('Динамика Band Score','Band Score динамикасы','Band Score trend','Band-Score-Trend')}</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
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
                <YAxis domain={[0, 9]} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0f172a' : '#fff',
                    borderRadius: '16px',
                    border: 'none',
                    boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'
                  }}
                  labelFormatter={(value) => dateFormatter.format(new Date(value))}
                />
                {SKILLS.map(s => (
                  <Line key={s} type="monotone" dataKey={s.toLowerCase()} stroke={SKILL_COLORS[s]} strokeWidth={4} connectNulls dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 6 }} name={s} />
                ))}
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
        {exams.length === 0 ? (
          <p className="text-sm opacity-50 text-center py-6">{L('История появится после первого завершённого экзамена.','Тарих алғашқы аяқталған емтиханд nachts пайда болады.','History will appear after your first completed exam.','Der Verlauf erscheint nach deiner ersten abgeschlossenen Prüfung.')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={`border-b ${theme === 'dark' ? 'border-slate-700' : 'border-slate-200'}`}>
                  <th className="text-left py-3 px-4 font-bold text-sm">{L('Дата','Күні','Date','Datum')}</th>
                  {SKILLS.map(s => (
                    <th key={s} className="text-center py-3 px-4 font-bold text-sm" style={{ color: SKILL_COLORS[s] }}>{s}</th>
                  ))}
                  <th className="text-center py-3 px-4 font-bold text-sm">{L('Средний','Орташа','Average','Durchschnitt')}</th>
                </tr>
              </thead>
              <tbody>
                {[...exams].reverse().map((e, index) => (
                  <tr key={index} className={`border-b ${theme === 'dark' ? 'border-slate-800' : 'border-slate-100'}`}>
                    <td className="py-3 px-4 text-sm font-medium">{dateFormatter.format(new Date(e.date))}</td>
                    {SKILLS.map(s => (
                      <td key={s} className="text-center py-3 px-4">
                        <span className="inline-flex items-center justify-center w-12 h-6 rounded-full text-xs font-bold"
                          style={{ backgroundColor: `${SKILL_COLORS[s]}1a`, color: SKILL_COLORS[s] }}>
                          {e.bands[s] != null ? e.bands[s]!.toFixed(1) : '—'}
                        </span>
                      </td>
                    ))}
                    <td className="text-center py-3 px-4">
                      <span className="inline-flex items-center justify-center w-12 h-6 rounded-full bg-slate-500/10 text-xs font-bold">
                        {e.avg !== null ? e.avg.toFixed(1) : '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {metrics.map(m => (
          <ScoreMetric
            key={m.skill}
            label={skillName(m.skill)}
            score={m.score !== null ? m.score.toFixed(1) : '—'}
            delta={m.delta !== null ? `${m.delta >= 0 ? '+' : ''}${m.delta.toFixed(1)}` : ''}
            theme={theme}
            color={m.skill === 'Reading' ? 'text-green-500' : m.skill === 'Listening' ? 'text-blue-500' : m.skill === 'Writing' ? 'text-purple-500' : 'text-orange-500'}
          />
        ))}
      </div>

      {exams.length > 0 && overall !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={`mt-12 p-8 rounded-[2rem] border-2 border-dashed ${theme === 'dark' ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-slate-50'}`}
        >
          <div className="flex gap-4 items-start">
            <span className="text-3xl">🤖</span>
            <div>
              <h4 className="font-bold text-lg mb-2">{L('Ваш результат','Сіздің нәтижеңіз','Your result','Dein Ergebnis')}</h4>
              <p className="text-sm opacity-70 leading-relaxed max-w-3xl">
                {L(
                  `По результатам ${exams.length} экзамен(ов) ваш Overall Band Score — ${overall.toFixed(1)}. Слабый навык подсвечен красным в таблице — сфокусируйте на нём следующую тренировку. Для роста повторяйте пробный экзамен раз в 1–2 недели.`,
                  `${exams.length} емтихан нәтижесі бойынша сіздің Overall Band Score — ${overall.toFixed(1)}. Кестедегі әлсіз дағды келесі жаттығудағы назарыңыз болсын. Өсу үшін сынақ емтиханына 1–2 апта сайын Anytime_UNUSED_unused`,
                  `Based on ${exams.length} exam(s), your Overall Band Score is ${overall.toFixed(1)}. Focus on your weakest skill in the next practice session. Re-take the mock exam every 1–2 weeks to track growth.`,
                  `Basierend auf ${exams.length} Prüfung(en) ist dein Overall Band Score ${overall.toFixed(1)}. Konzentriere dich in der nächsten Einheit auf deine schwächste Fertigkeit. Mach alle 1–2 Wochen einen neuen Test.`
                )}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

const ScoreMetric: React.FC<{label: string, score: string, delta: string, theme: string, color: string}> = ({ label, score, delta, theme, color }) => (
  <div className={`p-6 rounded-3xl border ${theme === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
    <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-2">{label}</p>
    <div className="flex items-end gap-2">
      <span className={`text-4xl font-black ${color}`}>{score}</span>
      {delta && <span className={`text-xs font-bold mb-1.5 ${delta.startsWith('-') ? 'text-red-500' : 'text-green-500'}`}>{delta} {delta.startsWith('-') ? '↓' : '↑'}</span>}
    </div>
  </div>
);

export default Progress;
