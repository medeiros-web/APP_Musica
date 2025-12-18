import { Song, UserSettings } from "../types";
import { INITIAL_KNOWN_CHORDS } from "../constants";

const SONGS_KEY = 'violao_toca_facil_songs';
const HISTORY_KEY = 'violao_toca_facil_history';
const SETTINGS_KEY = 'violao_toca_facil_settings';

// --- FAVORITES (LIBRARY) ---

export const saveSongToLibrary = (song: Song): void => {
  const songs = getLibrary();
  // Check for duplicates based on title + artist + difficulty
  const exists = songs.some(s => s.title === song.title && s.artist === song.artist && s.difficulty === song.difficulty);
  if (!exists) {
    const updated = [song, ...songs];
    localStorage.setItem(SONGS_KEY, JSON.stringify(updated));
  }
};

export const getLibrary = (): Song[] => {
  const data = localStorage.getItem(SONGS_KEY);
  return data ? JSON.parse(data) : [];
};

export const deleteSongFromLibrary = (id: string): void => {
  const songs = getLibrary();
  const updated = songs.filter(s => s.id !== id);
  localStorage.setItem(SONGS_KEY, JSON.stringify(updated));
};

// --- HISTORY (AUTO-SAVE) ---

export const saveSongToHistory = (song: Song): void => {
  const history = getHistory();
  // Remove duplicate if exists (to move it to top)
  const filtered = history.filter(s => !(s.title === song.title && s.artist === song.artist && s.difficulty === song.difficulty));
  
  // Add to top, limit to 50 items
  const updated = [song, ...filtered].slice(0, 50);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
};

export const getHistory = (): Song[] => {
  const data = localStorage.getItem(HISTORY_KEY);
  return data ? JSON.parse(data) : [];
};

export const clearHistory = (): void => {
  localStorage.removeItem(HISTORY_KEY);
};

// --- SETTINGS ---

export const getSettings = (): UserSettings => {
  const data = localStorage.getItem(SETTINGS_KEY);
  return data ? JSON.parse(data) : { knownChords: INITIAL_KNOWN_CHORDS };
};

export const saveSettings = (settings: UserSettings): void => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

// --- BACKUP & RESTORE ---

export const exportData = (): string => {
  const data = {
    library: getLibrary(),
    history: getHistory(),
    settings: getSettings(),
    timestamp: Date.now()
  };
  return JSON.stringify(data);
};

export const importData = (jsonString: string): boolean => {
  try {
    const data = JSON.parse(jsonString);
    if (data.library) localStorage.setItem(SONGS_KEY, JSON.stringify(data.library));
    if (data.history) localStorage.setItem(HISTORY_KEY, JSON.stringify(data.history));
    if (data.settings) localStorage.setItem(SETTINGS_KEY, JSON.stringify(data.settings));
    return true;
  } catch (e) {
    console.error("Invalid backup file", e);
    return false;
  }
};