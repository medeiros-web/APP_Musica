export enum Difficulty {
  SIMPLIFIED = 'simplified',
  ADAPTED = 'adapted',
  ORIGINAL = 'original'
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  content: string; // The formatted chord sheet
  difficulty: Difficulty;
  createdAt: number;
  originalKey?: string;
  strummingPattern?: string; // Ex: "⬇️  ⬇️⬆️  ⬇️⬆️"
  rhythmName?: string; // Ex: "Pop Rock", "Valsa", "Dedlilhado"
}

export interface SearchResult {
  title: string;
  artist: string;
  snippet?: string;
}

export interface UserSettings {
  knownChords: string[];
}

export interface ScrollSettings {
  isPlaying: boolean;
  speed: number; // 3, 5, 8
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  suggestedSong?: Song; // If the AI suggests a song update/creation
  timestamp: number;
}

export type ViewState = 'HOME' | 'SEARCH_RESULTS' | 'CHORD_SELECTOR' | 'SONG_DISPLAY' | 'LIBRARY' | 'CHAT' | 'TUNER';