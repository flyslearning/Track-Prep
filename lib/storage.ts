import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

export function generateId(): string {
  return Crypto.randomUUID();
}

const AUTH_KEYS = {
  USER: "trackprep_user",
  GUEST: "trackprep_guest",
};

export async function setGuestMode(): Promise<void> {
  await AsyncStorage.setItem(AUTH_KEYS.GUEST, "true");
}

export async function setUser(userId: string): Promise<void> {
  await AsyncStorage.setItem(AUTH_KEYS.USER, userId);
  await AsyncStorage.setItem(AUTH_KEYS.GUEST, "false");
}

export async function getUserId(): Promise<string | null> {
  return AsyncStorage.getItem(AUTH_KEYS.USER);
}

export async function isGuest(): Promise<boolean> {
  const g = await AsyncStorage.getItem(AUTH_KEYS.GUEST);
  return g === "true";
}

export interface Syllabus {
  id: string;
  name: string;
  description: string;
  createdDate: string;
  deadline: string | null;
  color: string;
}

export interface Topic {
  id: string;
  syllabusId: string;
  parentTopicId: string | null;
  level: number;
  title: string;
  status: 'not_started' | 'in_progress' | 'completed';
  estimatedMinutes: number;
  notes: string;
  order: number;
}

export interface StudySession {
  id: string;
  topicId: string | null;
  syllabusId: string | null;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  sessionType: 'study' | 'short_break' | 'long_break';
}

export interface FlashcardDeck {
  id: string;
  topicId: string | null;
  syllabusId: string | null;
  name: string;
  createdDate: string;
  color: string;
}

export interface Flashcard {
  id: string;
  deckId: string;
  question: string;
  answer: string;
  easeFactor: number;
  interval: number;
  nextReviewDate: string;
  reviewCount: number;
  lastReviewed: string | null;
}

export interface Note {
  id: string;
  topicId: string | null;
  syllabusId: string | null;
  title: string;
  content: string;
  tags: string[];
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  checklist: ChecklistItem[];
}

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface StreakData {
  date: string;
  minutesStudied: number;
  sessionsCompleted: number;
  topicsCompleted: number;
  cardsReviewed: number;
}

export interface AppSettings {
  studyDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
  cyclesBeforeLongBreak: number;
  dailyGoalMinutes: number;
}

const KEYS = {
  SYLLABI: 'trackprep_syllabi',
  TOPICS: 'trackprep_topics',
  SESSIONS: 'trackprep_sessions',
  DECKS: 'trackprep_decks',
  FLASHCARDS: 'trackprep_flashcards',
  NOTES: 'trackprep_notes',
  STREAKS: 'trackprep_streaks',
  SETTINGS: 'trackprep_settings',
};

const DEFAULT_SETTINGS: AppSettings = {
  studyDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  cyclesBeforeLongBreak: 4,
  dailyGoalMinutes: 120,
};

async function getItem<T>(key: string, fallback: T): Promise<T> {
  try {
    const data = await AsyncStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
  } catch {
    return fallback;
  }
}

async function setItem<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export const Storage = {
  async getSyllabi(): Promise<Syllabus[]> {
    return getItem(KEYS.SYLLABI, []);
  },
  async saveSyllabus(s: Syllabus): Promise<void> {
    const all = await this.getSyllabi();
    const idx = all.findIndex(x => x.id === s.id);
    if (idx >= 0) all[idx] = s;
    else all.push(s);
    await setItem(KEYS.SYLLABI, all);
  },
  async deleteSyllabus(id: string): Promise<void> {
    const all = await this.getSyllabi();
    await setItem(KEYS.SYLLABI, all.filter(x => x.id !== id));
    const topics = await this.getTopics();
    await setItem(KEYS.TOPICS, topics.filter(t => t.syllabusId !== id));
  },

  async getTopics(): Promise<Topic[]> {
    return getItem(KEYS.TOPICS, []);
  },
  async getTopicsBySyllabus(syllabusId: string): Promise<Topic[]> {
    const all = await this.getTopics();
    return all.filter(t => t.syllabusId === syllabusId).sort((a, b) => a.order - b.order);
  },
  async saveTopic(t: Topic): Promise<void> {
    const all = await this.getTopics();
    const idx = all.findIndex(x => x.id === t.id);
    if (idx >= 0) all[idx] = t;
    else all.push(t);
    await setItem(KEYS.TOPICS, all);
  },
  async deleteTopic(id: string): Promise<void> {
    const all = await this.getTopics();
    const toDelete = new Set<string>();
    const findChildren = (parentId: string) => {
      toDelete.add(parentId);
      all.filter(t => t.parentTopicId === parentId).forEach(c => findChildren(c.id));
    };
    findChildren(id);
    await setItem(KEYS.TOPICS, all.filter(t => !toDelete.has(t.id)));
  },

  async getSessions(): Promise<StudySession[]> {
    return getItem(KEYS.SESSIONS, []);
  },
  async saveSession(s: StudySession): Promise<void> {
    const all = await this.getSessions();
    all.push(s);
    await setItem(KEYS.SESSIONS, all);
  },

  async getDecks(): Promise<FlashcardDeck[]> {
    return getItem(KEYS.DECKS, []);
  },
  async saveDeck(d: FlashcardDeck): Promise<void> {
    const all = await this.getDecks();
    const idx = all.findIndex(x => x.id === d.id);
    if (idx >= 0) all[idx] = d;
    else all.push(d);
    await setItem(KEYS.DECKS, all);
  },
  async deleteDeck(id: string): Promise<void> {
    const all = await this.getDecks();
    await setItem(KEYS.DECKS, all.filter(x => x.id !== id));
    const cards = await this.getFlashcards();
    await setItem(KEYS.FLASHCARDS, cards.filter(c => c.deckId !== id));
  },

  async getFlashcards(): Promise<Flashcard[]> {
    return getItem(KEYS.FLASHCARDS, []);
  },
  async getFlashcardsByDeck(deckId: string): Promise<Flashcard[]> {
    const all = await this.getFlashcards();
    return all.filter(c => c.deckId === deckId);
  },
  async saveFlashcard(c: Flashcard): Promise<void> {
    const all = await this.getFlashcards();
    const idx = all.findIndex(x => x.id === c.id);
    if (idx >= 0) all[idx] = c;
    else all.push(c);
    await setItem(KEYS.FLASHCARDS, all);
  },
  async deleteFlashcard(id: string): Promise<void> {
    const all = await this.getFlashcards();
    await setItem(KEYS.FLASHCARDS, all.filter(x => x.id !== id));
  },

  async getNotes(): Promise<Note[]> {
    return getItem(KEYS.NOTES, []);
  },
  async saveNote(n: Note): Promise<void> {
    const all = await this.getNotes();
    const idx = all.findIndex(x => x.id === n.id);
    if (idx >= 0) all[idx] = n;
    else all.push(n);
    await setItem(KEYS.NOTES, all);
  },
  async deleteNote(id: string): Promise<void> {
    const all = await this.getNotes();
    await setItem(KEYS.NOTES, all.filter(x => x.id !== id));
  },

  async getStreaks(): Promise<StreakData[]> {
    return getItem(KEYS.STREAKS, []);
  },
  async updateStreak(updates: Partial<StreakData>): Promise<void> {
    const all = await this.getStreaks();
    const today = new Date().toISOString().split('T')[0];
    const idx = all.findIndex(s => s.date === today);
      if (idx >= 0) {
        if (updates.minutesStudied !== undefined) {
          all[idx].minutesStudied += updates.minutesStudied;
        }

        if (updates.sessionsCompleted !== undefined) {
          all[idx].sessionsCompleted += updates.sessionsCompleted;
        }

        if (updates.topicsCompleted !== undefined) {
          all[idx].topicsCompleted += updates.topicsCompleted;
        }

        if (updates.cardsReviewed !== undefined) {
          all[idx].cardsReviewed += updates.cardsReviewed;
        }

      } else {
        all.push({
          date: today,
          minutesStudied: updates.minutesStudied || 0,
          sessionsCompleted: updates.sessionsCompleted || 0,
          topicsCompleted: updates.topicsCompleted || 0,
          cardsReviewed: updates.cardsReviewed || 0,
        });
      }
    await setItem(KEYS.STREAKS, all);
  },

  async getSettings(): Promise<AppSettings> {
    return getItem(KEYS.SETTINGS, DEFAULT_SETTINGS);
  },
  async saveSettings(s: AppSettings): Promise<void> {
    await setItem(KEYS.SETTINGS, s);
  },

  async getCurrentStreak(): Promise<number> {
    const streaks = await this.getStreaks();
    if (streaks.length === 0) return 0;
    const sorted = streaks
      .filter(s => s.minutesStudied > 0)
      .sort((a, b) => b.date.localeCompare(a.date));
    if (sorted.length === 0) return 0;
    let count = 0;
    const today = new Date();
    for (let i = 0; i < sorted.length; i++) {
      const expected = new Date(today);
      expected.setDate(expected.getDate() - i);
      const expectedStr = expected.toISOString().split('T')[0];
      if (sorted[i]?.date === expectedStr) {
        count++;
      } else {
        break;
      }
    }  
    return count;
  },
  async exportAllData() {
  const [
    syllabi,
    topics,
    sessions,
    decks,
    flashcards,
    notes,
    streaks,
    settings
  ] = await Promise.all([
    this.getSyllabi(),
    this.getTopics(),
    this.getSessions(),
    this.getDecks(),
    this.getFlashcards(),
    this.getNotes(),
    this.getStreaks(),
    this.getSettings(),
  ]);

  return {
    syllabi,
    topics,
    sessions,
    decks,
    flashcards,
    notes,
    streaks,
    settings,
  };
  },

async clearAllData() {
  await AsyncStorage.multiRemove([
    KEYS.SYLLABI,
    KEYS.TOPICS,
    KEYS.SESSIONS,
    KEYS.DECKS,
    KEYS.FLASHCARDS,
    KEYS.NOTES,
    KEYS.STREAKS,
    KEYS.SETTINGS,
  ]);
},

  getSyllabusProgress(topics: Topic[]): number {
    if (topics.length === 0) return 0;
    const completed = topics.filter(t => t.status === 'completed').length;
    return Math.round((completed / topics.length) * 100);
  },

  getDueFlashcards(cards: Flashcard[]): Flashcard[] {
    const now = new Date().toISOString();
    return cards.filter(c => c.nextReviewDate <= now);
  },

  reviewFlashcard(card: Flashcard, quality: number): Flashcard {
    let { easeFactor, interval, reviewCount } = card;
    if (quality < 3) {
      interval = 1;
    } else {
      if (reviewCount === 0) interval = 1;
      else if (reviewCount === 1) interval = 6;
      else interval = Math.round(interval * easeFactor);
    }
    easeFactor = Math.max(1.3, easeFactor + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    const next = new Date();
    next.setDate(next.getDate() + interval);
    return {
      ...card,
      easeFactor,
      interval,
      reviewCount: reviewCount + 1,
      nextReviewDate: next.toISOString(),
      lastReviewed: new Date().toISOString(),
    };
  },
};
