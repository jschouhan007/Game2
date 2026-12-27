import guideAvatarUrl from '../assets/images/guide_avatar_1798196561312.jpg';

/**
 * ============================================================================
 * SINGLE EDITABLE CONFIG FOR GUIDE CHARACTER, DIALOGUES & LEVEL QUESTS
 * ----------------------------------------------------------------------------
 * Edit the guide's name, avatar, hint timing, dialogues, and level objectives
 * right here. All popups and quest targets read directly from this file.
 * ============================================================================
 */

export interface GuideCharacterConfig {
  /** Change this to rename the guide everywhere in the game. */
  name: string;
  role: string;
  avatarUrl: string;
  accentColor: string;
  /** Milliseconds per typed character in the dialogue box. */
  typingSpeedMs: number;
  /** Seconds without quest progress before the guide pops up a hint. */
  idleHintDelaySeconds: number;
}

export interface QuestStepConfig {
  id: string;
  label: string;
  x: number;
  z: number;
  /** How close the player must walk (meters) to reach this step. */
  triggerRadius: number;
  kind: 'footprints' | 'torn_note';
}

export interface LevelQuestConfig {
  id: string;
  number: number;
  title: string;
  introLines: string[];
  idleHintLines: string[];
  completionLines: string[];
  /** Steps executed in order. The objective arrow always points to the active step. */
  steps: QuestStepConfig[];
}

export const GUIDE_CHARACTER: GuideCharacterConfig = {
  name: 'Jaiuu',
  role: 'Valley Scout',
  avatarUrl: guideAvatarUrl,
  accentColor: '#f5b951',
  typingSpeedMs: 8,
  idleHintDelaySeconds: 45,
};

/** Dialogue shown right when the player enters the game from the title screen. */
export const GAME_INTRO_DIALOGUE: {
  title: string;
  lines: string[];
} = {
  title: 'Welcome to the Valley!',
  lines: [
    "Hey there, Jeetu! I'm Jaiuu, the valley scout. I'm glad you're finally here.",
    "Something curious washed up near the East Bridge this morning, and I left my compass humming to guide you.",
    "Whenever you're ready, follow my hints and the golden arrow—I'll check in if you ever get stuck!",
  ],
};

/**
 * Add future levels here (Level 2, Level 3, ...).
 * Right now only Level 1 is configured and active.
 */
export const LEVEL_QUESTS: LevelQuestConfig[] = [
  {
    id: 'level_1',
    number: 1,
    title: 'Follow the Footprints',
    introLines: [
      'Level 1: Someone hurried from the plaza toward the river—look at the glowing footprints on the grass.',
      'Follow the trail step by step toward the East Bridge and see what they dropped!',
    ],
    idleHintLines: [
      "Still exploring? No rush! Follow the golden arrow pointing toward the glowing footprints on the ground.",
      "The trail curves east toward the arched stone river bridge—look closely near the lantern post for the torn note.",
    ],
    completionLines: [
      'You found the torn note! It smells faintly of pine smoke and cinnamon.',
      'It reads: "Meet beneath the old bridge before dusk—bring the lantern key." What a mystery!',
      'Level 1 complete! Keep exploring the valley while we prepare the next chapter.',
    ],
    steps: [
      {
        id: 'l1_fp_1',
        label: 'Fresh Footprints',
        x: 2.2,
        z: 10.6,
        triggerRadius: 2.8,
        kind: 'footprints',
      },
      {
        id: 'l1_fp_2',
        label: 'Trail Eastward',
        x: 7.4,
        z: 7.8,
        triggerRadius: 2.8,
        kind: 'footprints',
      },
      {
        id: 'l1_fp_3',
        label: 'Path to the River',
        x: 13.0,
        z: 4.8,
        triggerRadius: 2.8,
        kind: 'footprints',
      },
      {
        id: 'l1_fp_4',
        label: 'Bridge Approach',
        x: 18.4,
        z: 2.8,
        triggerRadius: 2.9,
        kind: 'footprints',
      },
      {
        id: 'l1_torn_note',
        label: 'Torn Note',
        x: 21.0,
        z: -0.9,
        triggerRadius: 3.1,
        kind: 'torn_note',
      },
    ],
  },
];
