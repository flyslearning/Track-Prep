import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import { Storage, Syllabus, Topic, StudySession, FlashcardDeck, Flashcard, Note, StreakData, AppSettings } from './storage';

interface AppContextValue {
  syllabi: Syllabus[];
  topics: Topic[];
  sessions: StudySession[];
  decks: FlashcardDeck[];
  flashcards: Flashcard[];
  notes: Note[];
  streaks: StreakData[];
  settings: AppSettings;
  currentStreak: number;
  loading: boolean;
  refresh: () => Promise<void>;
  saveSyllabus: (s: Syllabus) => Promise<void>;
  deleteSyllabus: (id: string) => Promise<void>;
  saveTopic: (t: Topic) => Promise<void>;
  deleteTopic: (id: string) => Promise<void>;
  saveSession: (s: StudySession) => Promise<void>;
  saveDeck: (d: FlashcardDeck) => Promise<void>;
  deleteDeck: (id: string) => Promise<void>;
  saveFlashcard: (c: Flashcard) => Promise<void>;
  deleteFlashcard: (id: string) => Promise<void>;
  saveNote: (n: Note) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  updateStreak: (updates: Partial<StreakData>) => Promise<void>;
  saveSettings: (s: AppSettings) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [syllabi, setSyllabi] = useState<Syllabus[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [decks, setDecks] = useState<FlashcardDeck[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [streaks, setStreaks] = useState<StreakData[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    studyDuration: 25, shortBreakDuration: 5, longBreakDuration: 15,
    cyclesBeforeLongBreak: 4, dailyGoalMinutes: 120,
  });
  const [currentStreak, setCurrentStreak] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [sy, tp, se, dk, fc, nt, st, sg, cs] = await Promise.all([
      Storage.getSyllabi(), Storage.getTopics(), Storage.getSessions(),
      Storage.getDecks(), Storage.getFlashcards(), Storage.getNotes(),
      Storage.getStreaks(), Storage.getSettings(), Storage.getCurrentStreak(),
    ]);
    setSyllabi(sy); setTopics(tp); setSessions(se); setDecks(dk);
    setFlashcards(fc); setNotes(nt); setStreaks(st); setSettings(sg);
    setCurrentStreak(cs); setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const saveSyllabus = useCallback(async (s: Syllabus) => {
    await Storage.saveSyllabus(s); await refresh();
  }, [refresh]);
  const deleteSyllabus = useCallback(async (id: string) => {
    await Storage.deleteSyllabus(id); await refresh();
  }, [refresh]);
  const saveTopic = useCallback(async (t: Topic) => {
    await Storage.saveTopic(t); await refresh();
  }, [refresh]);
  const deleteTopic = useCallback(async (id: string) => {
    await Storage.deleteTopic(id); await refresh();
  }, [refresh]);
  const saveSession = useCallback(async (s: StudySession) => {
    await Storage.saveSession(s); await refresh();
  }, [refresh]);
  const saveDeck = useCallback(async (d: FlashcardDeck) => {
    await Storage.saveDeck(d); await refresh();
  }, [refresh]);
  const deleteDeck = useCallback(async (id: string) => {
    await Storage.deleteDeck(id); await refresh();
  }, [refresh]);
  const saveFlashcard = useCallback(async (c: Flashcard) => {
    await Storage.saveFlashcard(c); await refresh();
  }, [refresh]);
  const deleteFlashcard = useCallback(async (id: string) => {
    await Storage.deleteFlashcard(id); await refresh();
  }, [refresh]);
  const saveNote = useCallback(async (n: Note) => {
    await Storage.saveNote(n); await refresh();
  }, [refresh]);
  const deleteNote = useCallback(async (id: string) => {
    await Storage.deleteNote(id); await refresh();
  }, [refresh]);
  const updateStreak = useCallback(async (updates: Partial<StreakData>) => {
    await Storage.updateStreak(updates); await refresh();
  }, [refresh]);
  const saveSettingsFn = useCallback(async (s: AppSettings) => {
    await Storage.saveSettings(s); await refresh();
  }, [refresh]);

  const value = useMemo(() => ({
    syllabi, topics, sessions, decks, flashcards, notes, streaks, settings,
    currentStreak, loading, refresh, saveSyllabus, deleteSyllabus, saveTopic,
    deleteTopic, saveSession, saveDeck, deleteDeck, saveFlashcard,
    deleteFlashcard, saveNote, deleteNote, updateStreak, saveSettings: saveSettingsFn,
  }), [syllabi, topics, sessions, decks, flashcards, notes, streaks, settings,
    currentStreak, loading, refresh, saveSyllabus, deleteSyllabus, saveTopic,
    deleteTopic, saveSession, saveDeck, deleteDeck, saveFlashcard,
    deleteFlashcard, saveNote, deleteNote, updateStreak, saveSettingsFn]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
