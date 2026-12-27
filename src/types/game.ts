export type WorldId =
  | 'welcome_garden'
  | 'memory_meadows'
  | 'heartwood_forest'
  | 'giggle_village'
  | 'starlight_library'
  | 'treasure_cavern'
  | 'birthday_kingdom';

export type QualityMode = 'low' | 'medium' | 'high';
export type TextSize = 'normal' | 'large';
export type TimeOfDay = 'auto' | 'morning' | 'afternoon' | 'sunset' | 'night';
export type WeatherMode = 'clear' | 'petals' | 'rain';
export type ValleyZoneId = 'center' | 'farm' | 'village' | 'bridge' | 'kids';

export interface CharacterStyle {
  hairColor: string;
  skinTone: string;
  eyeColor: string;
  outfitColor: string;
  accentColor: string;
  hairStyle: 'long' | 'bob' | 'ponytail';
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  warmReply: string;
}

export interface MemorySlot {
  id: string;
  title: string;
  caption: string;
  dateLabel: string;
  emoji: string;
  photoDataUrl?: string;
}

export interface TimelineEvent {
  id: string;
  label: string;
  note: string;
}

export interface PersonalContent {
  recipientName: string;
  birthdayDateIso: string; // e.g. '2027-02-08T00:00:00'
  turningAge: number;
  invitationLetter: string;
  reasons22: string[];
  memories: MemorySlot[];
  timeline: TimelineEvent[];
  quizQuestions: QuizQuestion[];
  insideJokes: string[];
  finalLetter: string;
  closingNoteTitle: string;
  closingNoteBody: string;
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  cameraSensitivity: number;
  joystickEnabled: boolean;
  joystickSize: number;
  joystickOpacity: number;
  textSize: TextSize;
  reducedMotion: boolean;
  quality: QualityMode;
  subtitles: boolean;
}

export interface SaveData {
  schemaVersion: number;
  currentWorldId: WorldId;
  unlockedWorldIds: WorldId[];
  heartStars: WorldId[];
  memoryPetals: number[]; // 1..22
  secretTokens: number[]; // 1..12
  badges: WorldId[];
  discoveredSecrets: string[];
  completedQuestIds: string[];
  completedMiniGames: string[];
  collectedItems: Record<string, boolean>; // world-scoped interactable IDs
  litCandles: number; // 0..22
  chosenWish: string;
  unlockedFinale: boolean;
  seenIntroLetter: boolean;
  seenScratchKeep: boolean;
  characterStyle: CharacterStyle;
  settings: GameSettings;
  lastSavedAt: string;
}

export interface WorldConfig {
  id: WorldId;
  order: number;
  name: string;
  subtitle: string;
  starName: string;
  badgeName: string;
  mapImage: string;
  mapPin: { x: number; y: number }; // percentage on 00_world_overview.png
  accentHex: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  keyPos: [number, number, number];
  mainQuestTitle: string;
  mainQuestDesc: string;
  sideQuestDesc: string;
  secretDesc: string;
  islandRadius: number;
  spawnPos: [number, number];
  nextWorldId?: WorldId;
  isNight?: boolean;
}

export interface NearbyPrompt {
  id: string;
  label: string;
  sublabel?: string;
  kind: InteractableKind;
  distance: number;
}

export type InteractableKind =
  | 'dew_drop'
  | 'fountain'
  | 'star_shrine'
  | 'memory_fragment'
  | 'memory_tree'
  | 'windmill'
  | 'lookout'
  | 'petal'
  | 'root_puzzle'
  | 'firefly'
  | 'npc'
  | 'quiz_stand'
  | 'balloon_booth'
  | 'book_puzzle'
  | 'constellation'
  | 'clue_phrase'
  | 'clue_fragment'
  | 'secret_token'
  | 'crystal_puzzle'
  | 'vault'
  | 'star_court'
  | 'cake_plaza'
  | 'fireworks_balcony'
  | 'secret_note'
  | 'portal'
  | 'scratch_chest'
  | 'gift_box'
  | 'feed_fish'
  | 'rowboat'
  | 'bench'
  | 'farm_harvest';

export type ActiveModal =
  | 'none'
  | 'map'
  | 'journal'
  | 'personalize'
  | 'settings'
  | 'dialogue'
  | 'memory_match'
  | 'friendship_quiz'
  | 'balloon_pop'
  | 'scratch_card'
  | 'root_puzzle'
  | 'book_puzzle'
  | 'constellation_puzzle'
  | 'code_puzzle'
  | 'crystal_puzzle'
  | 'finale';

export interface DialoguePayload {
  speaker: string;
  title?: string;
  lines: string[];
  accent?: string;
  badge?: string;
  isSecret?: boolean;
  onCloseAction?: () => void;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'gold' | 'blush' | 'lavender' | 'sage';
}

export interface ColliderCircle {
  x: number;
  z: number;
  radius: number;
}

export interface EngineSnapshot {
  worldId: WorldId;
  fps: number;
  nearbyPrompt: NearbyPrompt | null;
  playerX: number;
  playerZ: number;
}
