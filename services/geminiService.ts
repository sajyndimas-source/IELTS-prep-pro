
import { Type, Modality } from "@google/genai";
import { WritingFeedback, ReadingTask, VocabItem, SpeakingCard, ListeningTask } from "../types";
import { FALLBACK_I18N } from "./fallbackI18n";

const SUPABASE_URL: string = (import.meta as any).env?.VITE_SUPABASE_URL || '';
const SUPABASE_ANON: string = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';

const normalizeGeminiResponse = (json: any) => {
  const parts = json?.candidates?.[0]?.content?.parts || [];
  return {
    text: parts.filter((p: any) => p.text).map((p: any) => p.text).join(''),
    candidates: json?.candidates,
  };
};

const proxyGenerateContent = async (request: any) => {
  const req = { ...request };
  if (typeof req.contents === 'string') {
    req.contents = [{ parts: [{ text: req.contents }] }];
  } else if (Array.isArray(req.contents)) {
    req.contents = req.contents.map((c: any) =>
      typeof c === 'string' ? { parts: [{ text: c }] } : c
    );
  }
  const res = await fetch(`${SUPABASE_URL}/functions/v1/gemini-proxy`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SUPABASE_ANON}`,
      'apikey': SUPABASE_ANON,
    },
    body: JSON.stringify(req),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message || `Gemini proxy error ${res.status}`);
  return normalizeGeminiResponse(json);
};

const RATE_LIMIT_CONFIG = {
  maxRetries: 3,
  baseDelay: 1000,
  maxDelay: 30000,
  lastRequestTime: new Map<string, number>(),
  minRequestInterval: 2000
};

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const getBackoffDelay = (retryCount: number, baseDelay: number, maxDelay: number) => {
  const exponentialDelay = baseDelay * Math.pow(2, retryCount);
  const jitter = Math.random() * 0.3 * exponentialDelay;
  return Math.min(exponentialDelay + jitter, maxDelay);
};

const checkRateLimit = (endpoint: string): void => {
  const now = Date.now();
  const lastRequest = RATE_LIMIT_CONFIG.lastRequestTime.get(endpoint) || 0;
  const timeSinceLastRequest = now - lastRequest;
  
  if (timeSinceLastRequest < RATE_LIMIT_CONFIG.minRequestInterval) {
    const waitTime = RATE_LIMIT_CONFIG.minRequestInterval - timeSinceLastRequest;
    throw new Error(`Rate limit: Please wait ${Math.ceil(waitTime / 1000)} seconds before making another request.`);
  }
  
  RATE_LIMIT_CONFIG.lastRequestTime.set(endpoint, now);
};

const makeAPICallWithRetry = async (
  apiCall: () => Promise<any>,
  endpoint: string,
  maxRetries: number = RATE_LIMIT_CONFIG.maxRetries,
  timeoutMs: number = 75000
): Promise<any> => {
  checkRateLimit(endpoint);
  
  let lastError: Error;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await Promise.race([
        apiCall(),
        sleep(timeoutMs).then(() => { throw new Error('Request timeout'); })
      ]);
      return result;
    } catch (error: any) {
      lastError = error;

      if (error.message === 'Request timeout') {
        throw error;
      }

      if (error.message?.includes('429') || error.message?.includes('quota') || error.message?.includes('exceeded')) {
        if (attempt === maxRetries) {
          throw new Error('API quota exceeded. Please try again later or check your billing settings.');
        }
        
        const delay = getBackoffDelay(attempt, RATE_LIMIT_CONFIG.baseDelay, RATE_LIMIT_CONFIG.maxDelay);
        console.warn(`Rate limit hit. Retrying in ${Math.ceil(delay / 1000)} seconds... (Attempt ${attempt + 1}/${maxRetries + 1})`);
        await sleep(delay);
      } else {
        if (attempt === Math.min(1, maxRetries)) {
          throw error;
        }
        await sleep(1000);
      }
    }
  }
  
  throw lastError;
};

const MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];

const callWithModelFallback = async (
  buildRequest: (model: string) => any,
  endpoint: string,
  options: { timeoutMs?: number; models?: string[] } = {}
): Promise<any> => {
  const models = options.models || MODELS;
  const timeoutMs = options.timeoutMs || 75000;
  let lastError: any;
  for (const model of models) {
    try {
      return await makeAPICallWithRetry(() => proxyGenerateContent(buildRequest(model)), endpoint, RATE_LIMIT_CONFIG.maxRetries, timeoutMs);
    } catch (e: any) {
      lastError = e;
      console.warn(`Model ${model} failed for ${endpoint}:`, e?.message || e);
    }
  }
  throw lastError;
};

const questionSchema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.NUMBER },
    question: { type: Type.STRING },
    options: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          text: { type: Type.STRING }
        },
        required: ["id", "text"]
      }
    },
    correctAnswer: { type: Type.STRING }
  },
  required: ["id", "question", "options", "correctAnswer"]
};

export const generateDiagnosticTest = async (): Promise<any> => {
  const prompt = `Generate a mini IELTS Diagnostic Test (10 questions). 
  Include 4 Grammar, 3 Vocabulary, and 3 Reading logic questions. 
  JSON format. All questions in English. Options A, B, C.`;
  
  const response = await callWithModelFallback(
    (model) => ({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: questionSchema
            }
          },
          required: ["questions"]
        }
      }
    }),
    'diagnostic-test'
  );
  return JSON.parse(response.text);
};

const FALLBACK_VOCAB: Record<string, VocabItem[]> = {
  Education: [
    { word: 'compulsory', explanation: 'Обязательный. Нельзя выбрать —must be done.', example: 'English is a compulsory subject in many schools.' },
    { word: 'curriculum', explanation: 'Учебная программа — весь набор предметов.', example: 'The school revised its curriculum this year.' },
    { word: 'literacy', explanation: 'Грамотность — умение читать и писать.', example: 'Financial literacy is important for adults.' },
    { word: 'scholarship', explanation: 'Стипендия — деньги за учёбу.', example: 'She won a scholarship to study abroad.' },
    { word: 'tuition', explanation: 'Плата за обучение.', example: 'Tuition fees have risen sharply.' },
    { word: 'dropout', explanation: 'Бросить учёбу — перестать посещать занятия.', example: 'The dropout rate decreased last year.' },
    { word: 'seminar', explanation: 'Семинар — групповое занятие для обсуждения.', example: 'The professor gave a seminar on AI.' },
    { word: 'accommodate', explanation: 'Вмещать, предоставлять жильё.', example: 'The dorm can accommodate 200 students.' },
    { word: 'meritocracy', explanation: 'Меритократия — власть заслуженных.', example: 'They believe in meritocracy at work.' },
    { word: 'pedagogy', explanation: 'Педагогика — методика преподавания.', example: 'Modern pedagogy uses digital tools.' }
  ],
  Technology: [
    { word: 'innovative', explanation: 'Инновационный — использующий новые идеи.', example: 'The company is known for innovative products.' },
    { word: 'automation', explanation: 'Автоматизация — работа без участия человека.', example: 'Automation has changed the factory floor.' },
    { word: 'cutting-edge', explanation: 'Передовой, самый современный.', example: 'They use cutting-edge software.' },
    { word: 'user-friendly', explanation: 'Удобный в использовании.', example: 'The app has a user-friendly design.' },
    { word: 'obsolete', explanation: 'Устаревший — больше не нужный.', example: 'Fax machines are almost obsolete.' },
    { word: 'reliable', explanation: 'Надёжный — можно доверять.', example: 'This is a reliable source of information.' },
    { word: 'breakthrough', explanation: 'Прорыв — важное открытие.', example: 'A breakthrough in battery tech.' },
    { word: 'streamline', explanation: 'Упорядочить, оптимизировать процесс.', example: 'The app streamlines our workflow.' },
    { word: 'hack', explanation: 'Взлом/лайфхак — неофициальный способ.', example: 'She found a life hack for studying.' },
    { word: 'interface', explanation: 'Интерфейс — способ взаимодействия с устройством.', example: 'The interface is very intuitive.' }
  ],
  Environment: [
    { word: 'sustainable', explanation: 'Устойчивый — не вредящий природе в будущем.', example: 'We need sustainable energy sources.' },
    { word: 'emissions', explanation: 'Выбросы — вредные газы в атмосферу.', example: 'Carbon emissions must be reduced.' },
    { word: 'renewable', explanation: 'Возобновляемый — solar, wind energy.', example: 'Renewable energy is growing fast.' },
    { word: 'degradation', explanation: 'Разрушение, ухудшение состояния.', example: 'Soil degradation is a serious problem.' },
    { word: 'biodiversity', explanation: 'Биоразнообразие — variety of life.', example: 'The park protects local biodiversity.' },
    { word: 'conservation', explanation: 'Охрана, сохранение природы.', example: 'Wildlife conservation needs global support.' },
    { word: 'habitat', explanation: 'Среда обитания животного/растения.', example: 'Pollution destroys animal habitats.' },
    { word: 'carbon footprint', explanation: 'Углеродный след — выбросы CO2 от человека.', example: 'Flying increases your carbon footprint.' },
    { word: 'deforestation', explanation: 'Вырубка лесов.', example: 'Deforestation causes climate change.' },
    { word: 'endangered', explanation: 'Находящийся под угрозой исчезновения.', example: 'Tigers are endangered animals.' }
  ],
  Society: [
    { word: 'inequality', explanation: 'Неравенство — разница в возможностях.', example: 'Income inequality is rising.' },
    { word: 'urbanization', explanation: 'Урбанизация — рост городов.', example: 'Urbanization creates housing problems.' },
    { word: 'demographic', explanation: 'Демографический — связанный с населением.', example: 'Demographic changes affect the economy.' },
    { word: 'cohesion', explanation: 'Сплочённость — единство общества.', example: 'Social cohesion is important for stability.' },
    { word: 'stigma', explanation: 'Стигма — негативное клеймо.', example: 'There is still a stigma around mental health.' },
    { word: 'welfare', explanation: 'Благосостояние, социальная помощь.', example: 'The state provides welfare support.' },
    { word: 'integration', explanation: 'Интеграция — встраивание в общество.', example: 'Language helps immigrant integration.' },
    { word: 'prejudice', explanation: 'Предубеждение — предвзятое мнение.', example: 'Prejudice against immigrants is wrong.' },
    { word: 'public sector', explanation: 'Государственный сектор.', example: 'She works in the public sector.' },
    { word: 'grassroots', explanation: 'Народный, снизу доверху.', example: 'A grassroots movement started the change.' }
  ],
  Health: [
    { word: 'epidemic', explanation: 'Эпидемия — массовое распространение болезни.', example: 'The epidemic spread quickly.' },
    { word: 'nutrition', explanation: 'Питание — что мы едим.', example: 'Good nutrition prevents illness.' },
    { word: 'prevention', explanation: 'Профилактика — предотвращение болезни.', example: 'Prevention is better than cure.' },
    { word: 'chronic', explanation: 'Хронический — длительный, постоянный.', example: 'Chronic diseases need long treatment.' },
    { word: 'immune', explanation: 'Иммунный — защищающий от болезней.', example: 'A strong immune system helps.' },
    { word: 'sedentary', explanation: 'Малоподвижный — без физической активности.', example: 'A sedentary lifestyle is risky.' },
    { word: 'diagnosis', explanation: 'Диагноз — определение болезни.', example: 'The diagnosis took two weeks.' },
    { word: 'recovery', explanation: 'Выздоровление, восстановление.', example: 'Her recovery was fast.' },
    { word: 'outbreak', explanation: 'Вспышка болезни.', example: 'The outbreak affected thousands.' },
    { word: 'well-being', explanation: 'Благополучие — физическое и mental health.', example: 'Exercise improves well-being.' }
  ],
  Business: [
    { word: 'revenue', explanation: 'Доход, выручка компании.', example: 'Annual revenue grew by 10%.' },
    { word: 'entrepreneur', explanation: 'Предприниматель.', example: 'The entrepreneur started at 22.' },
    { word: 'merger', explanation: 'Слияние двух компаний.', example: 'The merger created a giant firm.' },
    { word: 'stakeholder', explanation: 'Заинтересованная сторона.', example: 'All stakeholders attended the meeting.' },
    { word: 'profit margin', explanation: 'Маржа прибыли — % от продаж.', example: 'Small shops have low profit margins.' },
    { word: 'liquidity', explanation: 'Ликвидность — способность платить быстро.', example: 'The company lacks liquidity.' },
    { word: 'fluctuate', explanation: 'Колебаться — меняться вверх-вниз.', example: 'Oil prices fluctuate daily.' },
    { word: 'dividend', explanation: 'Дивиденд — часть прибыли акционерам.', example: 'The stock pays a high dividend.' },
    { word: 'franchise', explanation: 'Франшиза — бизнес по готовой модели.', example: 'He opened a coffee franchise.' },
    { word: 'benchmark', explanation: 'Бенчмарк — стандарт для сравнения.', example: 'Sales exceeded the benchmark.' }
  ],
  Art: [
    { word: 'aesthetic', explanation: 'Эстетический — связанный с красотой.', example: 'The design has great aesthetic value.' },
    { word: 'patron', explanation: 'Меценат — спонсор искусства.', example: 'A wealthy patron funded the museum.' },
    { word: 'curator', explanation: 'Куратор — организатор выставок.', example: 'The curator chose the paintings.' },
    { word: 'masterpiece', explanation: 'Шедевр.', example: 'The painting is a true masterpiece.' },
    { word: 'exhibition', explanation: 'Выставка.', example: 'The exhibition attracted many visitors.' },
    { word: 'interpretation', explanation: 'Интерпретация — своё понимание.', example: 'Every viewer has their own interpretation.' },
    { word: 'canvas', explanation: 'Холст — основа для картины.', example: 'She painted on a large canvas.' },
    { word: 'renowned', explanation: 'Всемирно известный, прославленный.', example: 'A renowned artist visited the city.' },
    { word: 'sculpture', explanation: 'Скульптура — объёмное произведение искусства.', example: 'The sculpture stands in the square.' },
    { word: 'audience', explanation: 'Аудитория — зрители/слушатели.', example: 'The audience applauded loudly.' }
  ],
  Travel: [
    { word: 'itinerary', explanation: 'Маршрут поездки по дням.', example: 'Our itinerary includes three cities.' },
    { word: 'accommodation', explanation: 'Жильё во время поездки.', example: 'We booked accommodation online.' },
    { word: 'landmark', explanation: 'Достопримечательность.', example: 'Big Ben is a famous landmark.' },
    { word: 'departure', explanation: 'Отправление, вылет.', example: 'Departure is at 9 AM.' },
    { word: 'souvenir', explanation: 'Сувенир — вещь на память.', example: 'She bought a souvenir for her mother.' },
    { word: 'jet lag', explanation: 'Джетлаг — усталость после перелёта.', example: 'Jet lag made him sleepy for days.' },
    { word: 'hostel', explanation: 'Хостел — дешёвое общее жильё.', example: 'We stayed in a hostel in Berlin.' },
    { word: 'scenery', explanation: 'Пейзаж, вид surroundings.', example: 'The mountain scenery was breathtaking.' },
    { word: 'customs', explanation: 'Таможня; also традиции.', example: 'We passed customs quickly.' },
    { word: 'backpacker', explanation: 'Бэкпекер — путешественник с рюкзаком.', example: 'Backpackers love this route.' }
  ]
};

const FALLBACK_GRAMMAR: Record<string, any[]> = {
  Tenses: [
    { rule: 'Present Perfect vs Past Simple', explanation: 'Present Perfect связывает прошлое с настоящим (have done), Past Simple — завершённое действие в прошлом (did).', example: 'I have lived here for 5 years. / I moved here in 2020.' },
    { rule: 'Future forms', explanation: 'Will для решений/предсказаний, going to для планов, Present Continuous для договорённостей.', example: 'I will help you. / We are going to travel. / I am meeting him tomorrow.' },
    { rule: 'Past Perfect', explanation: 'had + V3 — действие, которое произошло РАНЬШЕ другого прошлого действия.', example: 'The train had left before we arrived.' }
  ],
  'Passive Voice': [
    { rule: 'Formation', explanation: 'be + V3. Время показывает форма be: is made, was built, will be done.', example: 'The bridge was built in 1990.' },
    { rule: 'When to use', explanation: 'Когда важен результат или неизвестен исполнитель.', example: 'My car was stolen last night.' },
    { rule: 'With modals', explanation: 'modal + be + V3: must be finished, should be checked.', example: 'The report must be submitted today.' }
  ],
  Conditionals: [
    { rule: 'Zero conditional', explanation: 'If + Present, Present — общие истины.', example: 'If you heat ice, it melts.' },
    { rule: 'First conditional', explanation: 'If + Present, will + V — реальное будущее.', example: 'If it rains, we will stay home.' },
    { rule: 'Second conditional', explanation: 'If + Past, would + V — нереальная ситуация.', example: 'If I were rich, I would travel.' },
    { rule: 'Third conditional', explanation: 'If + Past Perfect, would have + V3 — сожаление о прошлом.', example: 'If I had studied, I would have passed.' }
  ],
  'Relative Clauses': [
    { rule: 'Who / which / that', explanation: 'Who — люди, which — вещи, that — оба.', example: 'The woman who called is my teacher.' },
    { rule: 'Where / when / why', explanation: 'Относительные наречия для места, времени, причины.', example: 'The city where I was born is small.' },
    { rule: 'Defining vs Non-defining', explanation: 'Defining без запятых (важно), non-defining с запятыми (доп. инфо).', example: 'My brother who lives abroad is a doctor. / My brother, who lives abroad, is a doctor.' }
  ],
  'Modal Verbs': [
    { rule: 'Ability & permission', explanation: 'can/could — умение и разрешение, may — вежливое разрешение.', example: 'Can I go now? / You may leave.' },
    { rule: 'Obligation', explanation: 'must/have to — должен, should — совет.', example: 'You must wear a helmet. / You should see a doctor.' },
    { rule: 'Deduction', explanation: 'must be — уверенность, might/could be — предположение, can\'t be — невозможность.', example: 'He must be tired. / It can\'t be true.' }
  ],
  Articles: [
    { rule: 'a / an / the', explanation: 'a/an — один из многих, the — конкретный или единственный.', example: 'I saw a dog. The dog was black.' },
    { rule: 'No article', explanation: 'Без артикля: множественное общее, неисчисляемые обобщения.', example: 'I like music. Dogs are loyal.' },
    { rule: 'Common mistakes', explanation: 'the с superlatives, уникальными вещами (the sun), first mentions.', example: 'The best student. The internet.' }
  ],
  Prepositions: [
    { rule: 'Time prepositions', explanation: 'at — точное время, on — дни/даты, in — месяцы/годы/время суток.', example: 'at 5pm, on Monday, in July, in the morning' },
    { rule: 'Place prepositions', explanation: 'in — внутри, on — на поверхности, at — точка.', example: 'in the box, on the table, at the door' },
    { rule: 'Fixed phrases', explanation: 'Много устойчивых сочетаний нужно запоминать: depend on, listen to, good at.', example: 'She is good at math. It depends on you.' }
  ],
  'Complex Structures': [
    { rule: 'Inversion', explanation: 'Перестановка для强调ения: Never have I seen...', example: 'Never have I been so happy.' },
    { rule: 'Participle clauses', explanation: '-ing/-ed форма вместо придаточного предложения.', example: 'Walking down the street, I saw him.' },
    { rule: 'Wish / If only', explanation: 'wish + Past — сожаление о настоящем, wish + Past Perfect — о прошлом.', example: 'I wish I had more time.' }
  ]
};

const pickFallback = <T,>(map: Record<string, T[]>, key: string): T[] => map[key] || map[Object.keys(map)[0]];

const localizeFallback = <T extends { explanation: string }>(items: T[], kind: 'v' | 'g', topic: string, lang: string): T[] => {
  const code = { Russian: 'ru', Kazakh: 'kk', English: 'en', German: 'de' }[lang] || 'ru';
  if (code === 'ru') return items;
  const tr = code === 'en' ? 'en' : code === 'kk' ? 'kk' : 'de';
  return items.map((it, i) => {
    const t = FALLBACK_I18N[`${kind}:${topic}:${i}`];
    return t ? { ...it, explanation: t[tr as 'en' | 'kk' | 'de'] || it.explanation } : it;
  });
};

export const generateVocabTopic = async (topic: string, lang: string = 'Russian'): Promise<VocabItem[]> => {
  try {
    const prompt = `Generate 20 advanced IELTS vocabulary words for: "${topic}". Provide short explanations in ${lang} and short examples in English. Vary difficulty from B2 to C1. JSON format.`;
    const response = await makeAPICallWithRetry(
      () => proxyGenerateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                word: { type: Type.STRING },
                explanation: { type: Type.STRING },
                example: { type: Type.STRING }
              },
              required: ["word", "explanation", "example"]
            }
          }
        }
      }),
      'vocab-topic'
    );
    const parsed = JSON.parse(response.text);
    if (Array.isArray(parsed) && parsed.length) return parsed;
  } catch (e) {
    console.warn('Vocab API failed, using fallback:', e);
  }
  return localizeFallback(pickFallback(FALLBACK_VOCAB, topic), 'v', topic, lang);
};

export const generateGrammarTopic = async (topic: string, lang: string = 'Russian'): Promise<any[]> => {
  try {
    const prompt = `Explain IELTS Grammar topic: "${topic}". Provide 3 key rules. Write rule titles in English, explanations in ${lang}, examples in English. JSON format.`;
    const response = await makeAPICallWithRetry(
      () => proxyGenerateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                rule: { type: Type.STRING },
                explanation: { type: Type.STRING },
                example: { type: Type.STRING }
              },
              required: ["rule", "explanation", "example"]
            }
          }
        }
      }),
      'grammar-topic'
    );
    const parsed = JSON.parse(response.text);
    if (Array.isArray(parsed) && parsed.length) return parsed;
  } catch (e) {
    console.warn('Grammar API failed, using fallback:', e);
  }
  return localizeFallback(pickFallback(FALLBACK_GRAMMAR, topic), 'g', topic, lang);
};

const W1_TOPICS = [
  'daily time spent on social media by age group',
  'number of international students in three countries',
  'monthly rainfall in four cities',
  'electricity production by source',
  'online shopping spending per household',
  'museum visitor numbers over a decade',
  'weekly hours worked in different sectors',
  'house prices in five neighbourhoods',
  'passenger numbers on three train lines',
  'recycling rates in European countries',
  'smartphone ownership by age group',
  'coffee consumption per capita',
  'tourist arrivals by region',
  'car sales by fuel type',
  'internet usage in rural vs urban areas',
  'library book loans over five years',
  'percentage of adults with university degrees',
  'water usage by household type',
  'cinema ticket sales by genre',
  'fast food market share by chain',
  'number of bikes sold per year',
  'average house size over decades',
  'employee numbers in a company by department',
  'weekly exercise frequency by age group',
  'international tourist arrivals by country',
  'percentage of households with broadband',
  'new car registrations by colour',
  'coffee shop openings per year in a city',
  'student enrolment by subject',
  'pet ownership rates',
  'electric car sales growth',
  'wedding guest numbers by decade',
  'farm crop yields by type',
  'streaming service subscribers',
  'airline passenger numbers by route',
  'percentage of waste sent to landfill',
  'number of smartphones sold worldwide',
  'average salary by profession',
  'book sales by genre'
];

const W1_FALLBACKS = [
  {
    title: 'Visitor numbers to three London museums',
    prompt: 'The chart below shows the number of visitors to three museums in London from 2000 to 2020.',
    chartType: 'bar',
    xLabels: ['2000', '2005', '2010', '2015', '2020'],
    series: [
      { name: 'British Museum', values: [4.2, 4.8, 5.5, 6.1, 6.8] },
      { name: 'National Gallery', values: [3.5, 4.1, 4.6, 5.0, 5.4] },
      { name: 'Tate Modern', values: [1.2, 2.0, 2.9, 3.8, 4.5] }
    ]
  },
  {
    title: 'Daily internet usage by age group',
    prompt: 'The line graph below shows the average number of hours per day spent online by three age groups between 2010 and 2020.',
    chartType: 'line',
    xLabels: ['2010', '2012', '2014', '2016', '2018', '2020'],
    series: [
      { name: '18-24', values: [3.1, 3.8, 4.5, 5.1, 5.6, 6.0] },
      { name: '25-44', values: [2.2, 2.7, 3.1, 3.6, 4.0, 4.4] },
      { name: '45+', values: [1.1, 1.4, 1.7, 2.0, 2.3, 2.6] }
    ]
  },
  {
    title: 'Household spending by category',
    prompt: 'The pie chart below shows how an average household budget was spent in 2023.',
    chartType: 'pie',
    pieData: [
      { name: 'Housing', value: 32 },
      { name: 'Food', value: 18 },
      { name: 'Transport', value: 15 },
      { name: 'Leisure', value: 12 },
      { name: 'Other', value: 23 }
    ]
  },
  {
    title: 'Recycling rates in selected countries',
    prompt: 'The table below shows the percentage of household waste recycled in five European countries in 2022 and 2023.',
    chartType: 'table',
    columns: ['Country', '2022 (%)', '2023 (%)', 'Change'],
    rows: [
      ['Germany', '68', '70', '+2'],
      ['Sweden', '49', '52', '+3'],
      ['France', '27', '29', '+2'],
      ['Spain', '22', '24', '+2'],
      ['Italy', '18', '21', '+3']
    ]
  }
];

export const generateWritingTopic = async (taskType: string): Promise<any> => {
  if (taskType === 'Task 1') {
    const chartType = ['line', 'bar', 'pie', 'table'][Math.floor(Math.random() * 4)];
    const topic = W1_TOPICS[Math.floor(Math.random() * W1_TOPICS.length)];
    const typeHint = {
      line: 'a LINE graph showing a trend over time (xLabels = years/periods)',
      bar: 'a BAR chart comparing categories or groups (xLabels = categories, series = the compared groups)',
      pie: 'a PIE chart of proportions (pieData only)',
      table: 'a TABLE of figures (columns + rows only)'
    }[chartType];
    const prompt = `Generate ONE IELTS Academic Writing Task 1 question with REAL chart data.
    chartType MUST be "${chartType}" — a ${typeHint}.
    TOPIC: "${topic}". Do not write about any other subject.
    Return JSON:
    - title: short chart title
    - prompt: the task instruction sentence, e.g. "The ${chartType === 'line' ? 'line graph' : chartType === 'bar' ? 'bar chart' : chartType === 'pie' ? 'pie chart' : 'table'} below shows..."
    - chartType: "${chartType}"
    - For line/bar: xLabels (4-6 time periods or categories), series (1-3 items {name, values} with same length as xLabels, realistic numbers)
    - For pie: pieData (3-5 items {name, value} percentages summing to ~100)
    - For table: columns (3-5 column headers) and rows (4-7 rows of cells)
    IMPORTANT: fill ALL fields relevant to chartType "${chartType}". Data must be internally consistent and realistic.`;

    const isValidChart = (p: any) => {
      if (!p || !p.chartType) return false;
      if (p.chartType === 'pie') return Array.isArray(p.pieData) && p.pieData.length >= 3;
      if (p.chartType === 'table') return Array.isArray(p.columns) && p.columns.length >= 2 && Array.isArray(p.rows) && p.rows.length >= 3;
      return Array.isArray(p.xLabels) && p.xLabels.length >= 4 && Array.isArray(p.series) && p.series.length >= 1 && p.series.every((s: any) => Array.isArray(s.values) && s.values.length === p.xLabels.length);
    };

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await callWithModelFallback(
          (model) => ({
            model,
            contents: prompt + (attempt ? ` Return complete data for chartType "${chartType}".` : ''),
            config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                prompt: { type: Type.STRING },
                chartType: { type: Type.STRING },
                xLabels: { type: Type.ARRAY, items: { type: Type.STRING } },
                series: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      values: { type: Type.ARRAY, items: { type: Type.NUMBER } }
                    },
                    required: ["name", "values"]
                  }
                },
                pieData: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      value: { type: Type.NUMBER }
                    },
                    required: ["name", "value"]
                  }
                },
                columns: { type: Type.ARRAY, items: { type: Type.STRING } },
                rows: { type: Type.ARRAY, items: { type: Type.ARRAY, items: { type: Type.STRING } } }
              },
              required: ["title", "prompt", "chartType"]
            }
          }
        }),
        'writing-topic-task1',
        { timeoutMs: 120000, models: ['gemini-3.5-flash-lite', 'gemini-3.8-flash'] }
      );
      const parsed = JSON.parse(response.text);
      if (isValidChart(parsed)) return parsed;
      } catch (error: any) {
        console.error('Task 1 topic generation error:', error);
      }
    }
    return W1_FALLBACKS[Math.floor(Math.random() * W1_FALLBACKS.length)];
  }

  const W2_TOPICS = [
    'the impact of social media on teenagers',
    'whether university education should be free',
    'the benefits and drawbacks of remote work',
    'how cities can reduce traffic congestion',
    'whether governments should ban single-use plastics',
    'the role of sports in society',
    'whether children should learn a second language at primary school',
    'the effects of fast food on public health',
    'whether technology makes people less sociable',
    'the importance of protecting endangered animals',
    'whether arts and music should be compulsory in school',
    'the advantages and disadvantages of studying abroad'
  ];
  const w2Topic = W2_TOPICS[Math.floor(Math.random() * W2_TOPICS.length)];
  const prompt = `Generate ONE specific IELTS Writing Task 2 question about: "${w2Topic}". Return JSON with title and prompt. The prompt must be a full question asking to discuss both views or give opinion. Do NOT write about any other topic.`;

  try {
    const response = await makeAPICallWithRetry(
      () => proxyGenerateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              prompt: { type: Type.STRING }
            },
            required: ["title", "prompt"]
          }
        }
      }),
      'writing-topic'
    );
    return JSON.parse(response.text);
  } catch (error: any) {
    console.error('Writing topic generation error:', error);
    const task2Fallbacks = [
      { title: 'Education and Technology', prompt: 'Some people believe that technology has made our lives more complex, while others think it has made them easier. Discuss both views and give your own opinion.' },
      { title: 'Urban Living', prompt: 'Many people prefer to live in large cities, while others enjoy living in rural areas. Discuss both views and give your own opinion.' },
      { title: 'Remote Work', prompt: 'Some people think that working from home benefits employees, while others believe it harms teamwork and career growth. Discuss both views and give your own opinion.' },
      { title: 'Fast Food', prompt: 'The consumption of fast food has increased significantly. Do the advantages of this trend outweigh the disadvantages?' },
      { title: 'Animal Testing', prompt: 'Some people argue that animal testing should be banned, while others say it is necessary for medical progress. Discuss both views and give your own opinion.' }
    ];
    return task2Fallbacks[Math.floor(Math.random() * task2Fallbacks.length)];
  }
};

export const getWritingFeedback = async (essay: string, task: string, lang: string = 'Russian'): Promise<WritingFeedback> => {
  const prompt = `Act as an expert IELTS examiner and Anti-Template Detector. 
  Evaluate this ${task} essay:
  "${essay}"
  
  Special requirement: Detect memorized phrases and templates. If the student uses too many "IELTS phrases" that sound robotic, explain that this will lower the score for Lexical Resource.

  CRITICAL: In the corrections array, list AT LEAST 6 concrete mistakes the student actually made in THIS essay (grammar, vocabulary, spelling, punctuation, word order, unnatural phrasing). For each: 'original' = exact wrong fragment copied from the essay, 'suggested' = corrected version, 'explanation' = short explanation of the rule in ${lang}. Do not invent generic examples — only real errors from the text.

  Return a strictly formatted JSON. Detailed feedback in ${lang}.`;

  try {
    const response = await makeAPICallWithRetry(
      () => proxyGenerateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              bandScore: { type: Type.NUMBER },
              overallComments: { type: Type.STRING },
              taskResponse: { type: Type.STRING },
              coherenceAndCohesion: { type: Type.STRING },
              lexicalResource: { type: Type.STRING },
              grammaticalRangeAndAccuracy: { type: Type.STRING },
              corrections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    original: { type: Type.STRING },
                    suggested: { type: Type.STRING },
                    explanation: { type: Type.STRING }
                  }
                }
              }
            },
            required: ["bandScore", "overallComments", "taskResponse", "coherenceAndCohesion", "lexicalResource", "grammaticalRangeAndAccuracy", "corrections"]
          }
        }
      }),
      'writing-feedback'
    );
    return JSON.parse(response.text);
  } catch (error: any) {
    console.warn('Pro model failed, trying flash model:', error.message);
    try {
      const response = await makeAPICallWithRetry(
        () => proxyGenerateContent({
          model: "gemini-3.8-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                bandScore: { type: Type.NUMBER },
                overallComments: { type: Type.STRING },
                taskResponse: { type: Type.STRING },
                coherenceAndCohesion: { type: Type.STRING },
                lexicalResource: { type: Type.STRING },
                grammaticalRangeAndAccuracy: { type: Type.STRING },
                corrections: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      original: { type: Type.STRING },
                      suggested: { type: Type.STRING },
                      explanation: { type: Type.STRING }
                    }
                  }
                }
              },
              required: ["bandScore", "overallComments", "taskResponse", "coherenceAndCohesion", "lexicalResource", "grammaticalRangeAndAccuracy", "corrections"]
            }
          }
        }),
        'writing-feedback-flash'
      );
      return JSON.parse(response.text);
    } catch (fallbackError: any) {
      console.error('Both models failed:', fallbackError);
      const fbText = { Russian: 'API временно недоступен. Попробуйте позже.', Kazakh: 'API уақытша қолжетімсіз. Кейінірек қайталап көріңіз.', English: 'API is temporarily unavailable. Please try again later.', German: 'API ist vorübergehend nicht verfügbar. Bitte später erneut versuchen.' }[lang] || 'API временно недоступен. Попробуйте позже.';
      return {
        bandScore: 6.0,
        overallComments: fbText,
        taskResponse: fbText,
        coherenceAndCohesion: fbText,
        lexicalResource: fbText,
        grammaticalRangeAndAccuracy: fbText,
        corrections: []
      };
    }
  }
};

const listeningQuestionSchema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.NUMBER },
    type: { type: Type.STRING, description: "One of: 'mcq', 'tfng', 'completion'" },
    question: { type: Type.STRING },
    options: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          text: { type: Type.STRING }
        },
        required: ["id", "text"]
      }
    },
    correctAnswer: { type: Type.STRING }
  },
  required: ["id", "type", "question", "options", "correctAnswer"]
};

export const generateListeningTask = async (difficulty: string): Promise<any> => {
  const section = difficulty === 'Easy' ? 1 : difficulty === 'Medium' ? 2 : 4;
  const prompt = `Generate an IELTS Listening Section ${section} task with MIXED question types exactly like the real IELTS exam.

Transcript: 350-450 words of spoken-style English.

Questions: EXACTLY 14 questions in this distribution:
- 5 'mcq': question with 3 options (ids "A","B","C"). correctAnswer = option id.
- 5 'tfng': a statement about the recording; options are exactly [{"id":"True","text":"True"},{"id":"False","text":"False"},{"id":"Not Given","text":"Not Given"}]. correctAnswer = "True" | "False" | "Not Given".
- 4 'completion': a sentence or note with a blank written as "_____" where a word/number from the recording is missing. options = []. correctAnswer = the missing word(s), max 3 words, exactly as heard (numbers as digits or words matching the transcript).

Order the questions randomly mixed (not grouped by type). 'question' field holds the question text / statement / gapped sentence. Plain JSON, no explanations.`;
  const response = await callWithModelFallback(
    (model) => ({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            transcript: { type: Type.STRING },
            accent: { type: Type.STRING },
            section: { type: Type.NUMBER },
            isDialogue: { type: Type.BOOLEAN },
            questions: {
              type: Type.ARRAY,
              items: listeningQuestionSchema
            }
          },
          required: ["title", "transcript", "questions"]
        }
      }
    }),
    'listening-task',
    { timeoutMs: 180000, models: ['gemini-3.5-flash-lite', 'gemini-3.8-flash'] }
  );
  const parsed = JSON.parse(response.text);
  if (!parsed?.transcript || !Array.isArray(parsed.questions) || parsed.questions.length < 5) {
    throw new Error('Invalid listening task response');
  }
  return parsed;
};

const readingQuestionSchema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.NUMBER },
    type: { type: Type.STRING, description: "One of: 'mcq', 'tfng', 'ynng', 'matching', 'completion'" },
    question: { type: Type.STRING },
    options: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          text: { type: Type.STRING }
        },
        required: ["id", "text"]
      }
    },
    correctAnswer: { type: Type.STRING }
  },
  required: ["id", "type", "question", "options", "correctAnswer"]
};

const READING_TOPICS: Record<number, string[]> = {
  1: [
    'a community centre introducing new evening classes',
    'a hotel describing its renovated rooms and facilities',
    'a city council notice about changes to public transport',
    'a sports club advertising its membership benefits',
    'a museum exhibition about local history',
    'a company handbook explaining the staff wellness programme',
    'a national park visitor guide',
    'a library announcing extended opening hours',
    'an airline describing its baggage policy',
    'a job advertisement for a part-time position',
    'a restaurant review page on a travel website',
    'a university campus tour leaflet',
    'a new shopping mall opening announcement',
    'a neighbourhood watch group newsletter',
    'a language school course description'
  ],
  2: [
    'the history of urban gardening movements',
    'how remote work changed office design',
    'the rise and fall of a famous department store chain',
    'developments in renewable energy storage',
    'the psychology of queueing behaviour',
    'how public libraries adapted to the digital age',
    'the economics of space tourism',
    'changing attitudes towards fast fashion',
    'the impact of streaming services on the music industry',
    'a study on sleep patterns in shift workers',
    'the history of coastal lighthouses',
    'how cities are redesigning public spaces',
    'the role of fermentation in food culture',
    'the evolution of payment methods',
    'a report on teen volunteer programmes'
  ],
  3: [
    'the cognitive science of bilingualism',
    'critiques of the gig economy labour model',
    'the role of mycorrhizal networks in forest ecology',
    'philosophical debates about free will and determinism',
    'the economics of antibiotic resistance',
    'how artificial neural networks learn language',
    'the sociology of queue culture',
    'archaeological evidence for prehistoric trade routes',
    'the ethics of gene editing in humans',
    'urban heat island effects and mitigation strategies',
    'the mathematics of epidemic modelling',
    'changing paradigms in memory research',
    'the political economy of water rights',
    'neuroplasticity and second-language acquisition',
    'the history of central banking theory'
  ]
};

export const generateReadingTask = async (section: number): Promise<ReadingTask> => {
  const sectionInfo: Record<number, { desc: string; words: string }> = {
    1: { desc: "IELTS Reading Passage 1 (easiest): General Training style — everyday or workplace topic, factual and easy to follow.", words: "500-700" },
    2: { desc: "IELTS Reading Passage 2 (medium): workplace, social or historical topic with some abstract ideas and opinions.", words: "700-850" },
    3: { desc: "IELTS Reading Passage 3 (hardest): IELTS Academic style — scientific, philosophical or technical subject with a dense, complex argument.", words: "800-1000" }
  };
  const info = sectionInfo[section] || sectionInfo[1];
  const qCount = section === 1 ? 14 : 13;
  const topics = READING_TOPICS[section] || READING_TOPICS[1];
  const topic = topics[Math.floor(Math.random() * topics.length)];

  const prompt = `Generate ${info.desc}
  Passage length: ${info.words} words, written in clear academic English, split into paragraphs.
  TOPIC: the passage must be about "${topic}". Do NOT write about any other subject.
  If you include paragraph-matching questions, label each paragraph at its start with [A], [B], [C] etc.

  Questions: EXACTLY ${qCount} questions with a realistic IELTS mix of these types (order randomly mixed):
  - 'mcq': a question with 4 options (ids "A","B","C","D"). correctAnswer = option id.
  - 'tfng': a statement; options exactly [{"id":"True","text":"True"},{"id":"False","text":"False"},{"id":"Not Given","text":"Not Given"}]. correctAnswer = "True"|"False"|"Not Given".
  - 'ynng': a statement about the writer's claims; options [{"id":"Yes","text":"Yes"},{"id":"No","text":"No"},{"id":"Not Given","text":"Not Given"}]. correctAnswer = "Yes"|"No"|"Not Given".
  - 'matching': match an item to an option (e.g. paragraph letter or heading); provide 4-7 options with ids "A","B","C"... correctAnswer = the matching option id.
  - 'completion': a sentence, note, summary or table row with a blank written as "_____"; options = []; correctAnswer = missing word(s), max 3 words, copied exactly from the passage.

  'question' field holds the question text / statement / gapped sentence. Questions must be answerable ONLY from the passage. Plain JSON, no explanations.`;

  const response = await callWithModelFallback(
    (model) => ({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            passage: { type: Type.STRING },
            questions: {
              type: Type.ARRAY,
              items: readingQuestionSchema
            }
          },
          required: ["title", "passage", "questions"]
        }
      }
    }),
    'reading-task',
    { timeoutMs: 180000, models: ['gemini-3.5-flash-lite', 'gemini-3.8-flash'] }
  );
  const parsed = JSON.parse(response.text);
  if (!parsed?.passage || !Array.isArray(parsed.questions) || parsed.questions.length < 10) {
    throw new Error('Invalid reading task response');
  }
  return parsed;
};

const TTS_VOICES: Record<string, string> = {
  Easy: 'Kore',
  Medium: 'Charon',
  Hard: 'Fenrir',
};

export const generateSpeech = async (text: string, isDialogue: boolean = false, difficulty: string = "Medium"): Promise<{ data: string; mimeType: string }> => {
  const response = await makeAPICallWithRetry(
    () => proxyGenerateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: TTS_VOICES[difficulty] || 'Kore' }
          }
        }
      }
    }),
    'tts'
  );
  const inline = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!inline?.data) {
    throw new Error('TTS returned no audio data');
  }
  return { data: inline.data, mimeType: inline.mimeType || 'audio/L16;codec=pcm;rate=24000' };
};

export const getSpeakingCategories = (): {id: string, name: string, icon: string}[] => {
  return [
    { id: 'people', name: 'People', icon: '👥' },
    { id: 'places', name: 'Places', icon: '📍' },
    { id: 'events', name: 'Events', icon: '📅' },
    { id: 'objects', name: 'Objects', icon: '🎁' },
    { id: 'hobbies', name: 'Hobbies', icon: '🎮' },
    { id: 'work', name: 'Work', icon: '💼' },
    { id: 'education', name: 'Education', icon: '📚' },
    { id: 'technology', name: 'Technology', icon: '💻' },
    { id: 'environment', name: 'Environment', icon: '🌍' },
    { id: 'culture', name: 'Culture', icon: '🎭' }
  ];
};

export const generateSpeakingCard = async (): Promise<SpeakingCard> => {
  try {
    const topics = [
      "Describe your favorite book",
      "Describe a movie you recently watched", 
      "Describe your best friend",
      "Describe your childhood home",
      "Describe a festival in your country",
      "Describe a skill you would like to learn",
      "Describe your favorite food",
      "Describe a piece of technology you use daily",
      "Describe a teacher who influenced you",
      "Describe a vacation you enjoyed",
      "Describe your favorite season",
      "Describe a sport you like to watch",
      "Describe an animal you like",
      "Describe a building you admire",
      "Describe a song you love",
      "Describe your daily routine",
      "Describe a shopping center you know",
      "Describe a piece of art you like",
      "Describe your first job",
      "Describe a wedding you attended",
      "Describe a historical place you visited",
      "Describe your favorite website",
      "Describe a traditional product from your country",
      "Describe a person you admire",
      "Describe a city you would like to live in",
      "Describe your favorite photograph",
      "Describe a garden you like",
      "Describe your favorite subject at school",
      "Describe a restaurant you enjoy",
      "Describe your favorite mode of transport",
      "Describe a happy memory from childhood",
      "Describe something you made yourself"
    ];
    
    const randomTopic = topics[Math.floor(Math.random() * topics.length)];
    
    const prompt = `Generate an IELTS Speaking Cue Card with this topic: "${randomTopic}". Return ONLY JSON with topic, category, and prompts array (3-4 questions).`;
    
    const response = await makeAPICallWithRetry(
      () => proxyGenerateContent({
        model: "gemini-3.8-flash",
        contents: [{ parts: [{ text: prompt }] }],
      }),
      'speaking-card'
    );
    
    console.log("Raw API Response:", response.text);
    
    const jsonMatch = response.text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      console.log("Extracted JSON:", parsed);
      return parsed;
    }
    
    throw new Error("Invalid JSON response");
    
  } catch (error: any) {
    console.error("API Error details:", error);
    return getFallbackSpeakingCard();
  }
};

const FALLBACK_CARDS: SpeakingCard[] = [
  { topic: "Describe a skill you would like to learn", category: "Skills & Education", prompts: ["What the skill is", "Why you want to learn it", "How you would learn it", "And explain how this skill would benefit you"] },
  { topic: "Describe a historical place you visited", category: "History and Culture", prompts: ["Where this place is located", "When you went there and who you went with", "What you saw and did there", "And explain why you found this place interesting"] },
  { topic: "Describe your favorite book", category: "Hobbies & Leisure", prompts: ["What the book is about", "When you first read it", "Why you enjoyed it", "And explain what you learned from it"] },
  { topic: "Describe a movie you recently watched", category: "Hobbies & Leisure", prompts: ["What the movie is about", "When and where you watched it", "Who you watched it with", "And explain why you liked or disliked it"] },
  { topic: "Describe your best friend", category: "People", prompts: ["Who your best friend is", "How you met", "What you usually do together", "And explain why you value this friendship"] },
  { topic: "Describe your childhood home", category: "Places", prompts: ["Where your childhood home was", "What it looked like", "What memories you have of it", "And explain how you feel about it now"] },
  { topic: "Describe a festival in your country", category: "Culture", prompts: ["What the festival is called", "When and how it is celebrated", "What special food or activities there are", "And explain why it is important to people"] },
  { topic: "Describe a piece of technology you use daily", category: "Technology", prompts: ["What the technology is", "How often you use it", "What you use it for", "And explain how it has changed your life"] },
  { topic: "Describe a teacher who influenced you", category: "Education", prompts: ["Who the teacher is", "What subject they taught", "What made them special", "And explain how they influenced you"] },
  { topic: "Describe a vacation you enjoyed", category: "Travel", prompts: ["Where you went", "Who you went with", "What activities you did", "And explain why you enjoyed it so much"] },
  { topic: "Describe your favorite season", category: "Nature", prompts: ["Which season it is", "What the weather is like", "What activities people do in this season", "And explain why it is your favorite"] },
  { topic: "Describe a sport you like to watch", category: "Hobbies & Leisure", prompts: ["What the sport is", "How often you watch it", "Who your favorite team or player is", "And explain why you enjoy watching it"] },
  { topic: "Describe an animal you like", category: "Nature", prompts: ["What the animal is", "Where it lives", "What it looks like and how it behaves", "And explain why you like it"] },
  { topic: "Describe a building you admire", category: "Places", prompts: ["Where the building is", "What it looks like", "What it is used for", "And explain why you admire it"] },
  { topic: "Describe a song you love", category: "Hobbies & Leisure", prompts: ["What the song is and who sings it", "When you first heard it", "What the song is about", "And explain why you love it"] },
  { topic: "Describe your daily routine", category: "Lifestyle", prompts: ["What time you usually wake up", "What you do during the day", "What you do in the evening", "And explain whether you enjoy your routine"] },
  { topic: "Describe a restaurant you enjoy", category: "Food", prompts: ["Where the restaurant is", "What kind of food they serve", "What the atmosphere is like", "And explain why you enjoy going there"] },
  { topic: "Describe your favorite mode of transport", category: "Travel", prompts: ["What the transport is", "How often you use it", "What you like about it", "And explain how it compares to other options"] },
  { topic: "Describe a happy memory from childhood", category: "People", prompts: ["What the memory is about", "How old you were", "Who was with you", "And explain why it makes you happy"] },
  { topic: "Describe something you made yourself", category: "Hobbies & Leisure", prompts: ["What you made", "When and why you made it", "What materials or tools you used", "And explain how you felt when you finished"] },
  { topic: "Describe a person you admire", category: "People", prompts: ["Who the person is", "How you know them", "What qualities they have", "And explain why you admire them"] },
  { topic: "Describe a city you would like to live in", category: "Places", prompts: ["Which city it is", "What you know about it", "Why you would like to live there", "And explain what challenges you might face"] },
  { topic: "Describe your favorite photograph", category: "Hobbies & Leisure", prompts: ["What the photograph shows", "When and where it was taken", "Who is in it", "And explain why it is special to you"] },
  { topic: "Describe a garden you like", category: "Nature", prompts: ["Where the garden is", "What plants grow there", "When you visit it", "And explain why you like it"] },
  { topic: "Describe a traditional product from your country", category: "Culture", prompts: ["What the product is", "How it is made", "Where people buy it", "And explain why it is famous"] },
  { topic: "Describe a wedding you attended", category: "Events", prompts: ["Whose wedding it was", "Where and when it took place", "What happened at the wedding", "And explain why you enjoyed it"] },
  { topic: "Describe a piece of art you like", category: "Culture", prompts: ["What the artwork is", "Where you saw it", "What you like about it", "And explain what feelings it gives you"] },
  { topic: "Describe your first job", category: "Work", prompts: ["What the job was", "How you got it", "What your responsibilities were", "And explain what you learned from it"] },
  { topic: "Describe a shopping center you know", category: "Places", prompts: ["Where it is located", "What shops it has", "When you usually go there", "And explain what you like or dislike about it"] },
  { topic: "Describe a sport you play or would like to play", category: "Hobbies & Leisure", prompts: ["What the sport is", "When you started playing it", "Who you play with", "And explain why you enjoy it"] },
  { topic: "Describe a time when you helped someone", category: "People", prompts: ["Who you helped and how you know them", "What the situation was", "What you did to help", "And explain how you felt afterwards"] },
  { topic: "Describe a noisy place you have been to", category: "Places", prompts: ["Where the place is", "What made it noisy", "When you were there", "And explain how you felt about it"] },
];

let lastFallbackIndex = -1;
const getFallbackSpeakingCard = (): SpeakingCard => {
  let idx = Math.floor(Math.random() * FALLBACK_CARDS.length);
  if (idx === lastFallbackIndex) {
    idx = (idx + 1) % FALLBACK_CARDS.length;
  }
  lastFallbackIndex = idx;
  return FALLBACK_CARDS[idx];
};

export const askIELTSBuddy = async (message: string, lang: string = 'Russian', persona: string = ''): Promise<string> => {
  const response = await callWithModelFallback(
    (model) => ({
      model,
      contents: message,
      config: { systemInstruction: `You are an IELTS preparation buddy chatbot.${persona ? ` Persona: ${persona}` : ''} Rules: ALWAYS answer the user's question first and helpfully, THEN briefly correct any English grammar/vocabulary mistakes they made (1-2 sentences max, only if there are real errors). Keep answers concise. Reply in ${lang}.` },
    }),
    'ielts-buddy'
  );
  return response.text;
};

export const getReadingAnalysis = async (score: number, total: number, passage: string, errors: any[], lang: string = 'Russian'): Promise<string> => {
  const response = await callWithModelFallback(
    (model) => ({
      model,
      contents: `Analyze reading score ${score}/${total}. Explain errors in ${lang}. Passage: ${passage.slice(0, 3000)}. Errors: ${JSON.stringify(errors.slice(0, 10))}`,
    }),
    'reading-analysis'
  );
  return response.text;
};

export const createLiveSpeakingSession = (callbacks: any, systemInstruction?: string) => {
  return new Promise((resolve, reject) => {
    const wsBase = SUPABASE_URL.replace(/^http/, 'ws');
    const ws = new WebSocket(`${wsBase}/functions/v1/gemini-live?apikey=${encodeURIComponent(SUPABASE_ANON)}`);

    const session = {
      sendRealtimeInput: (params: any) => {
        const rt: any = {};
        if (params.media) {
          const blobs = Array.isArray(params.media) ? params.media : [params.media];
          rt.mediaChunks = blobs.map((b: any) => ({ data: b.data, mimeType: b.mimeType }));
        }
        if (params.audio) rt.audio = { data: params.audio.data, mimeType: params.audio.mimeType };
        if (params.text) rt.text = params.text;
        if (Object.keys(rt).length) ws.send(JSON.stringify({ realtimeInput: rt }));
      },
      close: () => ws.close(),
    };

    ws.onopen = () => {
      ws.send(JSON.stringify({
        setup: {
          model: 'models/gemini-2.5-flash-native-audio-preview-09-2025',
          generationConfig: {
            responseModalities: [Modality.AUDIO],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
          },
          systemInstruction: {
            parts: [{ text: systemInstruction || 'You are an IELTS examiner. Be strict and professional. If the student uses templates, call it out.' }],
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
      }));
      callbacks?.onopen?.();
      resolve(session);
    };
    ws.onmessage = (e) => {
      const raw = e.data;
      const parse = (text: string) => { try { callbacks?.onmessage?.(JSON.parse(text)); } catch { /* ignore non-JSON frames */ } };
      if (typeof raw === 'string') parse(raw);
      else if (raw instanceof Blob) raw.text().then(parse).catch(() => {});
      else if (raw instanceof ArrayBuffer) parse(new TextDecoder().decode(raw));
      else if (ArrayBuffer.isView(raw)) parse(new TextDecoder().decode(raw));
    };
    ws.onerror = (e) => { callbacks?.onerror?.(e); reject(e); };
    ws.onclose = (e) => { callbacks?.onclose?.(e); };
  });
};
