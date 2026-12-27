import { DEFAULT_CHARACTER_STYLE, DEFAULT_PERSONAL_CONTENT, DEFAULT_SETTINGS, createInitialSaveData } from '../data/defaultContent';
import { PersonalContent, SaveData } from '../types/game';

const SAVE_KEY = 'jeetu_little_world_save_v2';
const CONTENT_KEY = 'jeetu_little_world_content_v2';

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialSaveData();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const base = createInitialSaveData();
    return {
      ...base,
      ...parsed,
      schemaVersion: 3,
      unlockedWorldIds: Array.isArray(parsed.unlockedWorldIds) && parsed.unlockedWorldIds.length > 0
        ? parsed.unlockedWorldIds
        : base.unlockedWorldIds,
      heartStars: Array.isArray(parsed.heartStars) ? parsed.heartStars : [],
      memoryPetals: Array.isArray(parsed.memoryPetals) ? parsed.memoryPetals : [],
      secretTokens: Array.isArray(parsed.secretTokens) ? parsed.secretTokens : [],
      badges: Array.isArray(parsed.badges) ? parsed.badges : [],
      discoveredSecrets: Array.isArray(parsed.discoveredSecrets) ? parsed.discoveredSecrets : [],
      completedQuestIds: Array.isArray(parsed.completedQuestIds) ? parsed.completedQuestIds : [],
      completedMiniGames: Array.isArray(parsed.completedMiniGames) ? parsed.completedMiniGames : [],
      collectedItems: parsed.collectedItems && typeof parsed.collectedItems === 'object' ? parsed.collectedItems : {},
      characterStyle: { ...DEFAULT_CHARACTER_STYLE, ...(parsed.characterStyle || {}) },
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
        joystickEnabled: (parsed.schemaVersion ?? 0) < 3 ? true : (parsed.settings?.joystickEnabled ?? true),
      },
    };
  } catch {
    return createInitialSaveData();
  }
}

export function persistSaveData(data: SaveData): SaveData {
  const stamped: SaveData = { ...data, lastSavedAt: new Date().toISOString() };
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(stamped));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return stamped;
}

export function resetSaveData(): SaveData {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
  const fresh = createInitialSaveData();
  return persistSaveData(fresh);
}

export function loadPersonalContent(): PersonalContent {
  try {
    const raw = localStorage.getItem(CONTENT_KEY);
    if (!raw) return DEFAULT_PERSONAL_CONTENT;
    const parsed = JSON.parse(raw) as Partial<PersonalContent>;
    const reasons22 = Array.isArray(parsed.reasons22) && parsed.reasons22.length === 22
      ? parsed.reasons22
      : DEFAULT_PERSONAL_CONTENT.reasons22;
    return {
      ...DEFAULT_PERSONAL_CONTENT,
      ...parsed,
      reasons22,
      memories: Array.isArray(parsed.memories) && parsed.memories.length > 0
        ? parsed.memories
        : DEFAULT_PERSONAL_CONTENT.memories,
      timeline: Array.isArray(parsed.timeline) && parsed.timeline.length > 0
        ? parsed.timeline
        : DEFAULT_PERSONAL_CONTENT.timeline,
      quizQuestions: Array.isArray(parsed.quizQuestions) && parsed.quizQuestions.length > 0
        ? parsed.quizQuestions
        : DEFAULT_PERSONAL_CONTENT.quizQuestions,
      insideJokes: Array.isArray(parsed.insideJokes) && parsed.insideJokes.length > 0
        ? parsed.insideJokes
        : DEFAULT_PERSONAL_CONTENT.insideJokes,
    };
  } catch {
    return DEFAULT_PERSONAL_CONTENT;
  }
}

export function savePersonalContent(content: PersonalContent): void {
  try {
    localStorage.setItem(CONTENT_KEY, JSON.stringify(content));
  } catch {
    // Ignore quota errors
  }
}

export function getBirthdayCountdown(targetIso: string): {
  passed: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
} {
  const targetMs = new Date(targetIso).getTime();
  const nowMs = Date.now();
  const diff = targetMs - nowMs;
  if (Number.isNaN(targetMs) || diff <= 0) {
    return { passed: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { passed: false, days, hours, minutes, seconds };
}
