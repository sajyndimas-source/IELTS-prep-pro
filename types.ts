
export interface WritingFeedback {
  bandScore: number;
  overallComments: string;
  taskResponse: string;
  coherenceAndCohesion: string;
  lexicalResource: string;
  grammaticalRangeAndAccuracy: string;
  corrections: {
    original: string;
    suggested: string;
    explanation: string;
  }[];
}

export interface TranscriptionItem {
  type: 'user' | 'ai';
  text: string;
  timestamp: number;
}

export interface ReadingQuestion {
  id: number;
  question: string;
  options: { id: string; text: string }[];
  correctAnswer: string;
}

export interface ReadingTask {
  title: string;
  passage: string;
  questions: ReadingQuestion[];
}

export interface ListeningTask {
  title: string;
  transcript: string;
  // Fix: Added missing property isDialogue which is returned by the API
  isDialogue: boolean;
  questions: ReadingQuestion[];
}

export interface VocabItem {
  word: string;
  explanation: string;
  example: string;
}

export interface SpeakingCard {
  topic: string;
  prompts: string[];
  category: string;
}
