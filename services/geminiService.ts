
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { WritingFeedback, ReadingTask, VocabItem, SpeakingCard, ListeningTask } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Rate limiting configuration
const RATE_LIMIT_CONFIG = {
  maxRetries: 3,
  baseDelay: 1000, // 1 second
  maxDelay: 30000, // 30 seconds
  lastRequestTime: new Map<string, number>(),
  minRequestInterval: 2000 // 2 seconds between requests
};

// Helper function for exponential backoff with jitter
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const getBackoffDelay = (retryCount: number, baseDelay: number, maxDelay: number) => {
  const exponentialDelay = baseDelay * Math.pow(2, retryCount);
  const jitter = Math.random() * 0.3 * exponentialDelay; // Add 30% jitter
  return Math.min(exponentialDelay + jitter, maxDelay);
};

// Rate limiting helper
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

// Enhanced API call wrapper with retry logic
const makeAPICallWithRetry = async (
  apiCall: () => Promise<any>,
  endpoint: string,
  maxRetries: number = RATE_LIMIT_CONFIG.maxRetries
): Promise<any> => {
  checkRateLimit(endpoint);
  
  let lastError: Error;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await apiCall();
      return result;
    } catch (error: any) {
      lastError = error;
      
      // Check if it's a quota exceeded error
      if (error.message?.includes('429') || error.message?.includes('quota') || error.message?.includes('exceeded')) {
        if (attempt === maxRetries) {
          throw new Error('API quota exceeded. Please try again later or check your billing settings.');
        }
        
        const delay = getBackoffDelay(attempt, RATE_LIMIT_CONFIG.baseDelay, RATE_LIMIT_CONFIG.maxDelay);
        console.warn(`Rate limit hit. Retrying in ${Math.ceil(delay / 1000)} seconds... (Attempt ${attempt + 1}/${maxRetries + 1})`);
        await sleep(delay);
      } else {
        // For non-quota errors, don't retry as much
        if (attempt === Math.min(1, maxRetries)) {
          throw error;
        }
        await sleep(1000); // Brief delay for other errors
      }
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
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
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
  });
  return JSON.parse(response.text);
};

export const generateVocabTopic = async (topic: string): Promise<VocabItem[]> => {
  const prompt = `Generate 6 advanced IELTS vocabulary words for: "${topic}". Provide short explanations in Russian and short examples. JSON format.`;
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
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
  });
  return JSON.parse(response.text);
};

export const generateGrammarTopic = async (topic: string): Promise<any[]> => {
  const prompt = `Explain IELTS Grammar topic: "${topic}". Provide 3 key rules with examples. JSON format.`;
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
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
  });
  return JSON.parse(response.text);
};

export const generateWritingTopic = async (taskType: string): Promise<{title: string, prompt: string}> => {
  const prompt = `Generate ONE specific IELTS Writing ${taskType} question. Topic: common IELTS theme. Return JSON.`;
  
  try {
    const response = await makeAPICallWithRetry(
      () => ai.models.generateContent({
        model: "gemini-3-flash-preview",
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
    // Fallback topics
    const fallbackTopics = {
      'Task 1': {
        title: 'Academic Writing Task 1',
        prompt: 'The chart below shows the number of men and women in further education in Britain in three periods and whether they were studying full-time or part-time. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.'
      },
      'Task 2': {
        title: 'Education and Technology',
        prompt: 'Some people believe that technology has made our lives more complex, while others think it has made them easier. Discuss both views and give your own opinion.'
      }
    };
    return fallbackTopics[taskType as keyof typeof fallbackTopics] || fallbackTopics['Task 2'];
  }
};

export const getWritingFeedback = async (essay: string, task: string): Promise<WritingFeedback> => {
  const prompt = `Act as an expert IELTS examiner and Anti-Template Detector. 
  Evaluate this ${task} essay:
  "${essay}"
  
  Special requirement: Detect memorized phrases and templates. If the student uses too many "IELTS phrases" that sound robotic, explain that this will lower the score for Lexical Resource.
  
  Return a strictly formatted JSON. Detailed feedback in Russian.`;

  try {
    const response = await makeAPICallWithRetry(
      () => ai.models.generateContent({
        model: "gemini-3-pro-preview",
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
            required: ["bandScore", "overallComments", "taskResponse", "coherenceAndCohesion", "lexicalResource", "grammaticalRangeAndAccuracy"]
          }
        }
      }),
      'writing-feedback'
    );
    return JSON.parse(response.text);
  } catch (error: any) {
    // Fallback to flash model if pro model fails
    console.warn('Pro model failed, trying flash model:', error.message);
    try {
      const response = await makeAPICallWithRetry(
        () => ai.models.generateContent({
          model: "gemini-3-flash-preview",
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
              required: ["bandScore", "overallComments", "taskResponse", "coherenceAndCohesion", "lexicalResource", "grammaticalRangeAndAccuracy"]
            }
          }
        }),
        'writing-feedback-flash'
      );
      return JSON.parse(response.text);
    } catch (fallbackError: any) {
      console.error('Both models failed:', fallbackError);
      return {
        bandScore: 6.0,
        overallComments: "API временно недоступен. Попробуйте позже.",
        taskResponse: "Не удалось оценить из-за технических проблем.",
        coherenceAndCohesion: "Не удалось оценить из-за технических проблем.",
        lexicalResource: "Не удалось оценить из-за технических проблем.",
        grammaticalRangeAndAccuracy: "Не удалось оценить из-за технических проблем.",
        corrections: []
      };
    }
  }
};

export const generateListeningTask = async (difficulty: string): Promise<any> => {
  const sectionInfo: Record<string, string> = {
    Easy: "Section 1: an everyday conversation between two speakers (e.g. booking a hotel, joining a club, arranging an event). Include form-filling style details: dates, times, prices, phone numbers, spelled names.",
    Medium: "Section 3: an academic discussion between 2-4 speakers (e.g. students and a tutor discussing an assignment or project). Include opinions, agreements, disagreements and reasons.",
    Hard: "Section 4: an academic lecture or monologue by one speaker on a scientific or university topic. Dense information, formal style, numbers and technical terms."
  };
  const section = difficulty === 'Easy' ? 1 : difficulty === 'Medium' ? 3 : 4;
  const prompt = `Generate a realistic IELTS Listening ${sectionInfo[difficulty]} task.

CRITICAL requirements for the transcript:
- Write it EXACTLY like real spoken English heard in the IELTS exam, NOT like a book or article.
- EVERY line must start with a speaker label followed by a colon, e.g. "Woman:", "Man:", "Tutor:", "Student 1:", "Lecturer:".
- Use natural speech: contractions (I'm, don't, we've), fillers (well, you know, actually, I mean), self-corrections, hesitations.
- Include numbers, dates, times and prices spoken naturally (e.g. "the fifteenth of March", "two fifty per night").
- For dialogues, speakers must sound like real people with different roles.
- Transcript length: about 350-500 words.
- Do NOT include stage directions, descriptions, or markdown.

Questions: create 5 multiple-choice questions (options A, B, C) that test specific details, opinions and common IELTS distractors. correctAnswer must be 'A', 'B' or 'C'.

Return JSON with fields: title, transcript, accent ("British" or "American"), section, isDialogue (boolean), questions array.`;
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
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
            items: questionSchema
          }
        },
        required: ["title", "transcript", "questions"]
      }
    }
  });
  return JSON.parse(response.text);
};

export const generateReadingTask = async (difficulty: string, qCount: number): Promise<ReadingTask> => {
  let difficultyContext = "";
  if (difficulty === 'Easy') difficultyContext = "Topic: Everyday life or workplace. Vocabulary: Common. Style: General Training Section 1 style.";
  else if (difficulty === 'Medium') difficultyContext = "Topic: News, social issues, or history. Vocabulary: Upper-intermediate. Style: General Training Section 3 or Academic Passage 1 style.";
  else difficultyContext = "Topic: Scientific, philosophical, or complex academic subject. Vocabulary: Advanced/C1. Style: IELTS Academic Reading Passage 3 style.";

  const prompt = `Generate an IELTS Reading task.
  Difficulty Level: ${difficulty}
  ${difficultyContext}
  Questions required: ${qCount}.
  Return JSON format with 'title', 'passage', and 'questions' array. Each question must have 'id', 'question', 'options' (array of {id, text}), and 'correctAnswer' (string, e.g. 'A').`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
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
            items: questionSchema
          }
        },
        required: ["title", "passage", "questions"]
      }
    }
  });
  return JSON.parse(response.text);
};

const TTS_VOICES: Record<string, string> = {
  Easy: 'Kore',
  Medium: 'Charon',
  Hard: 'Fenrir',
};

export const generateSpeech = async (text: string, isDialogue: boolean = false, difficulty: string = "Medium"): Promise<string> => {
  const response = await ai.models.generateContent({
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
  });
  const data = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!data) {
    throw new Error('TTS returned no audio data');
  }
  return data;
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
      () => ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ parts: [{ text: prompt }] }],
      }),
      'speaking-card'
    );
    
    console.log("Raw API Response:", response.text);
    
    // Extract JSON from text if it's wrapped in explanations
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

export const askIELTSBuddy = async (message: string): Promise<string> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: message,
    config: { systemInstruction: 'You are IELTS Buddy. Speak Russian/Kazakh.' },
  });
  return response.text;
};

export const getReadingAnalysis = async (score: number, total: number, passage: string, errors: any[]): Promise<string> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Analyze reading score ${score}/${total}. Explain errors in Russian.`,
  });
  return response.text;
};

export const createLiveSpeakingSession = (callbacks: any) => {
  return ai.live.connect({
    model: 'gemini-2.5-flash-native-audio-preview-09-2025',
    callbacks,
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
      systemInstruction: 'You are an IELTS examiner. Be strict and professional. If the student uses templates, call it out.',
    }
  });
};
