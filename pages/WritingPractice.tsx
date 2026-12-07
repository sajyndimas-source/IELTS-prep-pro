
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getWritingFeedback } from '../services/geminiService';
import { tr } from '../utils/i18n';

const WritingPractice: React.FC = () => {
  const { theme, language } = useApp();
  const L = (ru: string, kk: string, en: string, de: string) => tr(language, ru, kk, en, de);
  const [essay, setEssay] = useState('');
  const [taskType, setTaskType] = useState<'task1' | 'task2'>('task2');
  
  const wordCount = essay.trim() === '' ? 0 : essay.trim().split(/\s+/).length;
  const isTooShort = taskType === 'task2' ? wordCount < 250 : wordCount < 150;

  return (
    <div className={`min-h-screen pt-12 px-6 ${theme === 'dark' ? 'bg-[#1a202c]' : 'bg-slate-50'}`}>
      <div className="max-w-4xl mx-auto">
        <Link to="/practice-hub" className="text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-2 mb-8 text-sm">
          <span>←</span> {L('Назад на главную', 'Басты бетке оралу', 'Back to home', 'Zurück zur Startseite')}
        </Link>

        <div className={`rounded-3xl shadow-2xl overflow-hidden mb-8 ${theme === 'dark' ? 'bg-[#2d3748]' : 'bg-white'}`}>
          <div className="p-10 border-b border-slate-700/50">
            <h1 className="text-3xl font-bold text-white mb-3">IELTS Writing Practice</h1>
            <p className="text-slate-400 text-sm">{L('Напишите эссе на заданную тему. AI оценит вашу работу по критериям IELTS и даст детальную обратную связь.', 'Берілген тақырыпқа эссе жазыңыз. AI жұмысыңызды IELTS критерийлері бойынша бағалап, толық кері байланыс береді.', 'Write an essay on the given topic. AI will score your work against IELTS criteria and give detailed feedback.', 'Schreibe einen Aufsatz zum gegebenen Thema. Die KI bewertet deine Arbeit nach IELTS-Kriterien und gibt detailliertes Feedback.')}</p>
          </div>

          <div className="p-10">
            <div className="flex gap-4 mb-8">
              <button
                onClick={() => setTaskType('task1')}
                className={`px-6 py-3 rounded-xl font-bold transition-all ${
                  taskType === 'task1'
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                    : theme === 'dark' ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Task 1 ({L('Графики/Таблицы', 'Графиктер/Кестелер', 'Charts/Tables', 'Diagramme/Tabellen')})
              </button>
              <button
                onClick={() => setTaskType('task2')}
                className={`px-6 py-3 rounded-xl font-bold transition-all ${
                  taskType === 'task2'
                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/20'
                    : theme === 'dark' ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Task 2 ({L('Эссе', 'Эссе', 'Essay', 'Aufsatz')})
              </button>
            </div>

            {taskType === 'task1' ? (
              <div className={`rounded-2xl p-8 border-l-4 border-blue-600 relative ${theme === 'dark' ? 'bg-[#1a202c]/50' : 'bg-blue-50'}`}>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-lg">Task 1: Academic Writing</h3>
                  <span className="text-slate-500 text-xs">{L('Минимум 150 слов', 'Кем дегенде 150 сөз', 'Minimum 150 words', 'Mindestens 150 Wörter')}</span>
                </div>
                
                <div className="space-y-8">
                  <div>
                    <h4 className="font-semibold mb-3">The chart below shows the number of visitors to three museums in London from 2000 to 2020.</h4>
                    <div className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-slate-800' : 'bg-slate-100'}`}>
                      <div className="flex items-end justify-between h-40 px-4">
                        <div className="flex flex-col items-center flex-1">
                          <div className="w-8 bg-blue-500 rounded-t" style={{height: '60%'}}></div>
                          <span className="text-xs mt-2">2000</span>
                        </div>
                        <div className="flex flex-col items-center flex-1">
                          <div className="w-8 bg-green-500 rounded-t" style={{height: '75%'}}></div>
                          <span className="text-xs mt-2">2005</span>
                        </div>
                        <div className="flex flex-col items-center flex-1">
                          <div className="w-8 bg-purple-500 rounded-t" style={{height: '85%'}}></div>
                          <span className="text-xs mt-2">2010</span>
                        </div>
                        <div className="flex flex-col items-center flex-1">
                          <div className="w-8 bg-orange-500 rounded-t" style={{height: '95%'}}></div>
                          <span className="text-xs mt-2">2015</span>
                        </div>
                        <div className="flex flex-col items-center flex-1">
                          <div className="w-8 bg-red-500 rounded-t" style={{height: '100%'}}></div>
                          <span className="text-xs mt-2">2020</span>
                        </div>
                      </div>
                      <div className="flex justify-center gap-6 mt-4 text-xs">
                        <div className="flex items-center gap-1">
                          <div className="w-3 h-3 bg-blue-500 rounded"></div>
                          <span>British Museum</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-3 h-3 bg-green-500 rounded"></div>
                          <span>National Gallery</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-3 h-3 bg-purple-500 rounded"></div>
                          <span>Tate Modern</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-3">The pie chart below shows the main reasons why students chose to study at a particular university in 2020.</h4>
                    <div className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-slate-800' : 'bg-slate-100'}`}>
                      <div className="flex justify-center mb-4">
                        <div className="w-48 h-48 relative">
                          <svg viewBox="0 0 100 100" className="transform -rotate-90">
                            <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="20"/>
                            <circle cx="50" cy="50" r="40" fill="none" stroke="#3b82f6" strokeWidth="20" 
                                    strokeDasharray="100.5 251.2" strokeDashoffset="0"/>
                            <circle cx="50" cy="50" r="40" fill="none" stroke="#22c55e" strokeWidth="20" 
                                    strokeDasharray="62.8 251.2" strokeDashoffset="-100.5"/>
                            <circle cx="50" cy="50" r="40" fill="none" stroke="#f97316" strokeWidth="20" 
                                    strokeDasharray="50.2 251.2" strokeDashoffset="-163.3"/>
                            <circle cx="50" cy="50" r="40" fill="none" stroke="#a855f7" strokeWidth="20" 
                                    strokeDasharray="37.7 251.2" strokeDashoffset="-213.5"/>
                          </svg>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                          <span>Academic Reputation: 40%</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-green-500"></div>
                          <span>Location: 25%</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-orange-500"></div>
                          <span>Cost: 20%</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                          <span>Facilities: 15%</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-3">The table below shows the percentage of household expenditure on five categories in three different countries.</h4>
                    <div className={`overflow-x-auto ${theme === 'dark' ? 'bg-slate-800' : 'bg-slate-100'} rounded-lg p-6`}>
                      <table className="w-full text-sm">
                        <thead>
                          <tr className={`border-b-2 ${theme === 'dark' ? 'border-slate-700' : 'border-slate-300'}`}>
                            <th className="text-left py-3 px-4 font-bold">Category</th>
                            <th className="text-center py-3 px-4 font-bold">Country A</th>
                            <th className="text-center py-3 px-4 font-bold">Country B</th>
                            <th className="text-center py-3 px-4 font-bold">Country C</th>
                            <th className="text-center py-3 px-4 font-bold">Average</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className={`border-b ${theme === 'dark' ? 'border-slate-700' : 'border-slate-200'} hover:${theme === 'dark' ? 'bg-slate-700' : 'bg-slate-50'}`}>
                            <td className="py-3 px-4 font-medium">Housing</td>
                            <td className="text-center py-3 px-4">35%</td>
                            <td className="text-center py-3 px-4">28%</td>
                            <td className="text-center py-3 px-4">32%</td>
                            <td className="text-center py-3 px-4 font-bold">31.7%</td>
                          </tr>
                          <tr className={`border-b ${theme === 'dark' ? 'border-slate-700' : 'border-slate-200'} hover:${theme === 'dark' ? 'bg-slate-700' : 'bg-slate-50'}`}>
                            <td className="py-3 px-4 font-medium">Food</td>
                            <td className="text-center py-3 px-4">18%</td>
                            <td className="text-center py-3 px-4">22%</td>
                            <td className="text-center py-3 px-4">15%</td>
                            <td className="text-center py-3 px-4 font-bold">18.3%</td>
                          </tr>
                          <tr className={`border-b ${theme === 'dark' ? 'border-slate-700' : 'border-slate-200'} hover:${theme === 'dark' ? 'bg-slate-700' : 'bg-slate-50'}`}>
                            <td className="py-3 px-4 font-medium">Transport</td>
                            <td className="text-center py-3 px-4">12%</td>
                            <td className="text-center py-3 px-4">15%</td>
                            <td className="text-center py-3 px-4">18%</td>
                            <td className="text-center py-3 px-4 font-bold">15.0%</td>
                          </tr>
                          <tr className={`border-b ${theme === 'dark' ? 'border-slate-700' : 'border-slate-200'} hover:${theme === 'dark' ? 'bg-slate-700' : 'bg-slate-50'}`}>
                            <td className="py-3 px-4 font-medium">Education</td>
                            <td className="text-center py-3 px-4">20%</td>
                            <td className="text-center py-3 px-4">18%</td>
                            <td className="text-center py-3 px-4">16%</td>
                            <td className="text-center py-3 px-4 font-bold">18.0%</td>
                          </tr>
                          <tr className={`border-b ${theme === 'dark' ? 'border-slate-700' : 'border-slate-200'} hover:${theme === 'dark' ? 'bg-slate-700' : 'bg-slate-50'}`}>
                            <td className="py-3 px-4 font-medium">Healthcare</td>
                            <td className="text-center py-3 px-4">8%</td>
                            <td className="text-center py-3 px-4">12%</td>
                            <td className="text-center py-3 px-4">10%</td>
                            <td className="text-center py-3 px-4 font-bold">10.0%</td>
                          </tr>
                          <tr className={`border-b ${theme === 'dark' ? 'border-slate-700' : 'border-slate-200'} hover:${theme === 'dark' ? 'bg-slate-700' : 'bg-slate-50'}`}>
                            <td className="py-3 px-4 font-medium">Entertainment</td>
                            <td className="text-center py-3 px-4">5%</td>
                            <td className="text-center py-3 px-4">7%</td>
                            <td className="text-center py-3 px-4">8%</td>
                            <td className="text-center py-3 px-4 font-bold">6.7%</td>
                          </tr>
                          <tr className={`border-b ${theme === 'dark' ? 'border-slate-700' : 'border-slate-200'} hover:${theme === 'dark' ? 'bg-slate-700' : 'bg-slate-50'}`}>
                            <td className="py-3 px-4 font-medium">Clothing</td>
                            <td className="text-center py-3 px-4">6%</td>
                            <td className="text-center py-3 px-4">5%</td>
                            <td className="text-center py-3 px-4">7%</td>
                            <td className="text-center py-3 px-4 font-bold">6.0%</td>
                          </tr>
                          <tr className={`hover:${theme === 'dark' ? 'bg-slate-700' : 'bg-slate-50'}`}>
                            <td className="py-3 px-4 font-medium">Other</td>
                            <td className="text-center py-3 px-4">15%</td>
                            <td className="text-center py-3 px-4">17%</td>
                            <td className="text-center py-3 px-4">19%</td>
                            <td className="text-center py-3 px-4 font-bold">17.0%</td>
                          </tr>
                        </tbody>
                        <tfoot>
                          <tr className={`border-t-2 ${theme === 'dark' ? 'border-slate-600' : 'border-slate-400'}`}>
                            <td className="py-3 px-4 font-bold">Total</td>
                            <td className="text-center py-3 px-4 font-bold">119%</td>
                            <td className="text-center py-3 px-4 font-bold">124%</td>
                            <td className="text-center py-3 px-4 font-bold">125%</td>
                            <td className="text-center py-3 px-4 font-bold">122.7%</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                </div>
                
                <div className={`p-4 rounded-xl ${theme === 'dark' ? 'bg-slate-800' : 'bg-slate-100'}`}>
                  <p className="text-sm font-medium mb-2">Summarize the information by selecting and reporting the main features, and make comparisons where relevant.</p>
                  <p className="text-sm opacity-70">{L('Напишите не менее 150 слов.', 'Кем дегенде 150 сөз жазыңыз.', 'Write at least 150 words.', 'Schreibe mindestens 150 Wörter.')}</p>
                </div>
              </div>
            ) : (
              <div className={`rounded-2xl p-8 border-l-4 border-purple-600 relative ${theme === 'dark' ? 'bg-[#1a202c]/50' : 'bg-purple-50'}`}>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-lg">Task 2</h3>
                  <span className="text-slate-500 text-xs">{L('Минимум 250 слов', 'Кем дегенде 250 сөз', 'Minimum 250 words', 'Mindestens 250 Wörter')}</span>
                </div>
                <p className="leading-relaxed text-base opacity-90">
                  Some people believe that technology has made our lives more complicated. Others argue that it has made life easier. Discuss both views and give your own opinion.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className={`rounded-3xl shadow-2xl p-10 mb-20 ${theme === 'dark' ? 'bg-[#2d3748]' : 'bg-white'}`}>
          <div className="flex justify-between items-center mb-4 text-xs font-medium">
            <span className="text-slate-500">{L('Ваше эссе:', 'Сіздің эссеңіз:', 'Your essay:', 'Dein Aufsatz:')}</span>
            <span className={isTooShort ? 'text-red-500' : 'text-green-500'}>{wordCount} {L('слов', 'сөз', 'words', 'Wörter')}</span>
          </div>

          <textarea
            value={essay}
            onChange={(e) => setEssay(e.target.value)}
            placeholder={L('Начните писать ваше эссе здесь...', 'Эссеңізді осында жаза бастаңыз...', 'Start writing your essay here...', 'Beginne deinen Aufsatz hier...')}
            className={`w-full h-[400px] p-6 rounded-2xl border bg-transparent text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all resize-none leading-relaxed font-mono ${theme === 'dark' ? 'border-slate-700' : 'border-slate-200 text-slate-900'}`}
          />
          
          <div className="mt-4 h-6">
            {isTooShort && (
              <p className="text-red-500 text-xs">{L('Вам нужно написать еще', 'Сізге тағы', 'You need to write', 'Du musst noch')} {Math.max(0, 250 - wordCount)} {L('слов', 'сөз', 'more words', 'Wörter schreiben')}</p>
            )}
          </div>

          <div className="flex justify-end mt-8">
            <button
              disabled={isTooShort}
              className="bg-[#a0aec0] text-slate-800 px-8 py-4 rounded-xl font-bold flex items-center gap-3 hover:bg-slate-300 transition-all disabled:opacity-50"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z"></path></svg>
              {L('Отправить на оценку AI', 'AI бағалауына жіберу', 'Submit for AI scoring', 'Zur KI-Bewertung senden')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WritingPractice;
