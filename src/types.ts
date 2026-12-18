export type EnglishLevel = 'beginner' | 'intermediate' | 'advanced';

export type VoiceName = 'Kore' | 'Puck' | 'Zephyr';

export type SpeakingPace = 'normal' | 'slow';

export type NavView = 'practice' | 'topics' | 'wordbook' | 'history';

export interface VocabWord {
  word: string;
  partOfSpeech: string;
  phonetic: string;
  definition: string;
  example: string;
}

export interface SavedWord extends VocabWord {
  id: string;
  level: EnglishLevel;
  savedAt: string;
  fromTopic: string;
  reviewedCount: number;
}

export interface PhrasingTip {
  original: string;
  natural: string;
  reason: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  vocab?: VocabWord;
  tip?: PhrasingTip;
  replyHints?: string[];
}

export interface ChatSession {
  id: string;
  title: string;
  level: EnglishLevel;
  topicId?: string;
  practiceWord?: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface TopicItem {
  id: string;
  title: string;
  category: string;
  description: string;
  image?: string;
  imageAlt?: string;
  openers: Record<EnglishLevel, { text: string; hints: string[] }>;
}

export interface AppSettings {
  level: EnglishLevel;
  levelSelected: boolean;
  showTips: boolean;
  pace: SpeakingPace;
  voice: VoiceName;
}

export interface ChatApiResponse {
  reply: string;
  vocab?: VocabWord;
  tip?: PhrasingTip;
  replyHints: string[];
  suggestedTitle: string;
}
