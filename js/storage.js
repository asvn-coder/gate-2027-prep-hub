/* Versioned localStorage Persistence, Backup (Export/Import), Streak & Reset */

import { todayIso } from './utils.js';

export const STORAGE_KEY = 'gate2027_prep_hub_v1';
export const SCHEMA_VERSION = 1;

export const BOOKMARK_TAGS = ['Important', 'Formula', 'Weak', 'Revise', 'Doubt'];

export function createDefaultState() {
  const prefersDark = typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  return {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    theme: prefersDark ? 'dark' : 'light',
    primaryBranch: 'CS',
    secondaryBranch: '',
    selectedShift: 'CS1',
    customTargetDate: '',
    dailyHours: 4,
    targetMode: 'safe', // 'survival' | 'safe' | 'top'
    currentLevel: 'intermediate', // 'beginner' | 'intermediate' | 'revision'
    includeRetiredInPlan: false,
    completedTopics: {}, // { [topicId]: isoTimestamp }
    notes: {}, // { [topicId]: string }
    bookmarks: {}, // { [topicId]: string[] }
    studyStreak: {
      count: 0,
      lastDate: '',
      best: 0,
      history: [], // recent YYYY-MM-DD dates (capped at 60)
    },
    careerPrefs: {
      branch: 'CS',
      state: 'ALL',
      age: '',
      category: 'UR',
      deskOnly: false,
      minGradPercent: 65,
    },
    customPapers: {}, // { [paperCode]: uploadedJsonObject }
    archiveUrls: {}, // { [key]: customUrl }
    ui: {
      hideRetired: false,
      activeFilter: 'all',
      syllabusView: 'cards',
    },
  };
}

function migrate(raw) {
  const defaults = createDefaultState();
  if (!raw || typeof raw !== 'object') return defaults;
  return {
    ...defaults,
    ...raw,
    schemaVersion: SCHEMA_VERSION,
    studyStreak: { ...defaults.studyStreak, ...(raw.studyStreak || {}) },
    careerPrefs: { ...defaults.careerPrefs, ...(raw.careerPrefs || {}) },
    ui: { ...defaults.ui, ...(raw.ui || {}) },
    completedTopics: raw.completedTopics && typeof raw.completedTopics === 'object' ? raw.completedTopics : {},
    notes: raw.notes && typeof raw.notes === 'object' ? raw.notes : {},
    bookmarks: raw.bookmarks && typeof raw.bookmarks === 'object' ? raw.bookmarks : {},
    customPapers: raw.customPapers && typeof raw.customPapers === 'object' ? raw.customPapers : {},
    archiveUrls: raw.archiveUrls && typeof raw.archiveUrls === 'object' ? raw.archiveUrls : {},
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    return migrate(JSON.parse(raw));
  } catch (err) {
    console.warn('Could not read localStorage state, using defaults:', err);
    return createDefaultState();
  }
}

export function saveState(state) {
  try {
    state.updatedAt = new Date().toISOString();
    state.schemaVersion = SCHEMA_VERSION;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.warn('Failed to persist state to localStorage:', err);
    return false;
  }
}

export function recordStudyActivity(state) {
  const today = todayIso();
  const s = state.studyStreak || { count: 0, lastDate: '', best: 0, history: [] };
  if (s.lastDate === today) return s;

  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;

  if (s.lastDate === yesterday) {
    s.count = (s.count || 0) + 1;
  } else {
    s.count = 1;
  }
  s.lastDate = today;
  s.best = Math.max(s.best || 0, s.count);
  const hist = new Set(Array.isArray(s.history) ? s.history : []);
  hist.add(today);
  s.history = Array.from(hist).sort().slice(-60);
  state.studyStreak = s;
  return s;
}

export function getDisplayStreak(state) {
  const s = state.studyStreak;
  if (!s || !s.lastDate) return 0;
  const today = todayIso();
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
  if (s.lastDate === today || s.lastDate === yesterday) return s.count || 0;
  return 0;
}

export function buildExportPayload(state) {
  return {
    app: 'GATE 2027 Prep Hub',
    exportedAt: new Date().toISOString(),
    schemaVersion: SCHEMA_VERSION,
    data: state,
  };
}

export function parseImportPayload(jsonText, currentState, mode = 'replace') {
  const parsed = JSON.parse(jsonText);
  const incoming = parsed && parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
  if (!incoming || typeof incoming !== 'object') {
    throw new Error('Invalid backup format.');
  }
  const migrated = migrate(incoming);
  if (mode === 'merge') {
    return {
      ...currentState,
      ...migrated,
      completedTopics: { ...currentState.completedTopics, ...migrated.completedTopics },
      notes: { ...currentState.notes, ...migrated.notes },
      bookmarks: { ...currentState.bookmarks, ...migrated.bookmarks },
      customPapers: { ...currentState.customPapers, ...migrated.customPapers },
      archiveUrls: { ...currentState.archiveUrls, ...migrated.archiveUrls },
    };
  }
  return migrated;
}

export function resetProgressState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (_) {}
  return createDefaultState();
}

export function getStorageFootprintKB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || '';
    return (new Blob([raw]).size / 1024).toFixed(1);
  } catch (_) {
    return '0.0';
  }
}
