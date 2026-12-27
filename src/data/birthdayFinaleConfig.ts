/**
 * ============================================================================
 * SINGLE EDITABLE CONFIG FOR THE GRAND FINALE BIRTHDAY CELEBRATION
 * ----------------------------------------------------------------------------
 * Edit the recipient's name, banner text, guest list (names, photos, messages,
 * voice notes), memory photo wall, birthday song audio, and final letter here.
 *
 * Leave photoUrl / voiceNoteUrl / birthdaySongUrl empty ("") to use the
 * built-in stylized placeholder visuals & synthesized music-box birthday song.
 * To use your own assets, place files in /public/assets/finale/ and enter the
 * path like "/assets/finale/mom.jpg" or "/assets/finale/dad_voice.mp3".
 * ============================================================================
 */

import goldenHourImg from '../assets/images/museum_golden_hour_1798198422096.jpg';
import cozyCafeImg from '../assets/images/museum_cozy_cafe_1798198422210.jpg';
import blossomWalkImg from '../assets/images/museum_blossom_walk_1798198424236.jpg';
import sparklersNightImg from '../assets/images/museum_sparklers_night_1798198423927.jpg';
import lavenderPicnicImg from '../assets/images/museum_lavender_picnic_1798198423546.jpg';
import floatingLanternsImg from '../assets/images/museum_floating_lanterns_1798198426017.jpg';

export type MuseumMusicThemeId =
  | 'golden_waltz'
  | 'cafe_lofi'
  | 'blossom_carousel'
  | 'midnight_sparkler'
  | 'lavender_harp'
  | 'lantern_serenade';

export interface FinaleMuseumExhibit {
  id: string;
  title: string;
  caption: string;
  dateLabel: string;
  /** Replace with your own photo path (e.g. "/assets/finale/photo1.jpg") anytime! */
  photoUrl: string;
  /** Optional real MP3/OGG URL. Empty plays the built-in unique musical theme below. */
  musicUrl: string;
  musicThemeId: MuseumMusicThemeId;
  musicTitle: string;
  frameAccentHex: string;
}

export interface FinaleGuestConfig {
  id: string;
  name: string;
  relation: string;
  message: string;
  /** Optional photo URL (e.g. "/assets/finale/mom.jpg"). Empty uses placeholder card. */
  photoUrl: string;
  /** Optional voice note audio URL (e.g. "/assets/finale/mom.mp3"). */
  voiceNoteUrl: string;
  outfitColor: string;
  accentColor: string;
  hatColor: string;
  skinTone: string;
  hairColor: string;
}

export interface FinaleMemoryPhoto {
  id: string;
  title: string;
  caption: string;
  dateLabel: string;
  /** Optional photo URL. Empty renders a warm illustrated placeholder card. */
  photoUrl: string;
  tintHex: string;
  emoji: string;
}

export interface BirthdayFinaleConfig {
  /** Change this ONE line to update the banner, fireworks, letter & titles! */
  recipientName: string;
  bannerText: string;
  surpriseWord: string;
  /** Optional custom birthday song MP3/OGG path. Empty uses built-in music-box song. */
  birthdaySongUrl: string;
  guideInviteTitle: string;
  guideInviteLines: string[];
  guideLetterTitle: string;
  guideLetterLines: string[];
  guests: FinaleGuestConfig[];
  memoryPhotos: FinaleMemoryPhoto[];
  museumExhibits: FinaleMuseumExhibit[];
}

export const BIRTHDAY_FINALE_CONFIG: BirthdayFinaleConfig = {
  recipientName: 'JEETU',
  bannerText: 'Happy Birthday {NAME}',
  surpriseWord: 'SURPRISE!',
  birthdaySongUrl: '',
  guideInviteTitle: 'Everyone Is Waiting!',
  guideInviteLines: [
    'Happy Birthday, {NAME}! Everyone gathered right here across the river to surprise you.',
    'Come on over to the cake in the center—we saved the very first wish just for you!',
  ],
  guideLetterTitle: 'A Letter For {NAME}',
  guideLetterLines: [
    'Dear {NAME},',
    'Every smile, late-night laugh, and quiet moment with you makes this world feel brighter.',
    'Replace these placeholder lines in src/data/birthdayFinaleConfig.ts with your own heartfelt birthday letter whenever you are ready.',
    'Here is to another year of wonder, courage, and joyful adventures ahead. Happy Birthday!',
  ],
  guests: [
    {
      id: 'guest_mom',
      name: 'Mom',
      relation: 'Family',
      message: 'Happy Birthday, sweetheart! So proud of the kind, bright soul you are every single day. (Placeholder message)',
      photoUrl: '',
      voiceNoteUrl: '',
      outfitColor: '#e07a9a',
      accentColor: '#ffd166',
      hatColor: '#f5b951',
      skinTone: '#e8be9e',
      hairColor: '#3a251e',
    },
    {
      id: 'guest_dad',
      name: 'Dad',
      relation: 'Family',
      message: 'Keep chasing big dreams and never lose your wonderful laugh. Wishing you the happiest birthday! (Placeholder message)',
      photoUrl: '',
      voiceNoteUrl: '',
      outfitColor: '#4c75a3',
      accentColor: '#f4d35e',
      hatColor: '#ff7b89',
      skinTone: '#dba986',
      hairColor: '#2d2320',
    },
    {
      id: 'guest_sibling',
      name: 'Sibling',
      relation: 'Family',
      message: 'Thanks for all the chaos, inside jokes, and always having my back. Happy Birthday! (Placeholder message)',
      photoUrl: '',
      voiceNoteUrl: '',
      outfitColor: '#66a882',
      accentColor: '#ffe082',
      hatColor: '#b88aff',
      skinTone: '#ecc2a2',
      hairColor: '#472c22',
    },
    {
      id: 'guest_grandma',
      name: 'Grandma',
      relation: 'Family',
      message: 'May your days always be warm, gentle, and filled with blessings and sweet treats. (Placeholder message)',
      photoUrl: '',
      voiceNoteUrl: '',
      outfitColor: '#9c78bd',
      accentColor: '#f8e6ff',
      hatColor: '#ff96c8',
      skinTone: '#e6bfa0',
      hairColor: '#c7c2cc',
    },
    {
      id: 'guest_bestie1',
      name: 'Best Friend 1',
      relation: 'Friend',
      message: 'To a million more adventures, terrible karaoke, and spontaneous coffee runs! Happy Birthday! (Placeholder message)',
      photoUrl: '',
      voiceNoteUrl: '',
      outfitColor: '#ff9a62',
      accentColor: '#fff2cc',
      hatColor: '#54c7c7',
      skinTone: '#e3b38f',
      hairColor: '#2f1f1c',
    },
    {
      id: 'guest_bestie2',
      name: 'Best Friend 2',
      relation: 'Friend',
      message: 'You make every gathering feel like home. So grateful for our friendship every year! (Placeholder message)',
      photoUrl: '',
      voiceNoteUrl: '',
      outfitColor: '#56b6c2',
      accentColor: '#ffe6f0',
      hatColor: '#ffd166',
      skinTone: '#d6a27e',
      hairColor: '#3f281f',
    },
    {
      id: 'guest_friend3',
      name: 'Friend 3',
      relation: 'Friend',
      message: 'Wishing you endless laughter, great playlists, and zero stress all year long! (Placeholder message)',
      photoUrl: '',
      voiceNoteUrl: '',
      outfitColor: '#d96b8c',
      accentColor: '#d4f5ff',
      hatColor: '#8cd696',
      skinTone: '#f0cbb0',
      hairColor: '#5c3824',
    },
    {
      id: 'guest_friend4',
      name: 'Friend 4',
      relation: 'Friend',
      message: 'Happy Birthday to the brightest spark in every room! Have the best night ever! (Placeholder message)',
      photoUrl: '',
      voiceNoteUrl: '',
      outfitColor: '#7a6fd1',
      accentColor: '#ffd166',
      hatColor: '#ff8a65',
      skinTone: '#dea883',
      hairColor: '#251a18',
    },
  ],
  memoryPhotos: [
    {
      id: 'mem_1',
      title: 'Golden Evening Walk',
      caption: 'That sunset where we talked until the stars came out.',
      dateLabel: 'Memory 1',
      photoUrl: goldenHourImg,
      tintHex: '#f5a97f',
      emoji: '🌅',
    },
    {
      id: 'mem_2',
      title: 'Cozy Café Catch-Up',
      caption: 'Warm mugs, fairy lights, and zero rush.',
      dateLabel: 'Memory 2',
      photoUrl: cozyCafeImg,
      tintHex: '#e6c280',
      emoji: '☕',
    },
    {
      id: 'mem_3',
      title: 'Cherry Blossom Twirl',
      caption: 'Drifting petals and the brightest laugh.',
      dateLabel: 'Memory 3',
      photoUrl: blossomWalkImg,
      tintHex: '#ff96c8',
      emoji: '🌸',
    },
    {
      id: 'mem_4',
      title: 'Rooftop Sparklers',
      caption: 'Golden sparks lighting up the night sky.',
      dateLabel: 'Memory 4',
      photoUrl: sparklersNightImg,
      tintHex: '#b89aff',
      emoji: '✨',
    },
    {
      id: 'mem_5',
      title: 'Lavender Afternoon',
      caption: 'Soft breeze, sunhat, and endless sunshine.',
      dateLabel: 'Memory 5',
      photoUrl: lavenderPicnicImg,
      tintHex: '#c8a6ff',
      emoji: '💜',
    },
    {
      id: 'mem_6',
      title: 'Lantern River Night',
      caption: 'Making wishes under glowing paper lanterns.',
      dateLabel: 'Memory 6',
      photoUrl: floatingLanternsImg,
      tintHex: '#ffd166',
      emoji: '🏮',
    },
  ],
  museumExhibits: [
    {
      id: 'exhibit_golden',
      title: 'Golden Hour Meadow',
      caption: 'Chasing warm sunlight through wildflowers—pure joy in every frame.',
      dateLabel: 'Exhibit I · Sunset Gallery',
      photoUrl: goldenHourImg,
      musicUrl: '',
      musicThemeId: 'golden_waltz',
      musicTitle: 'Golden Hour Waltz',
      frameAccentHex: '#f5b951',
    },
    {
      id: 'exhibit_cafe',
      title: 'Rainy Café Lights',
      caption: 'Warm latte, raindrops on the glass, and your favorite cozy corner.',
      dateLabel: 'Exhibit II · Cozy Nook',
      photoUrl: cozyCafeImg,
      musicUrl: '',
      musicThemeId: 'cafe_lofi',
      musicTitle: 'Rainy Café Lo-Fi',
      frameAccentHex: '#f29f7e',
    },
    {
      id: 'exhibit_blossom',
      title: 'Cherry Blossom Drift',
      caption: 'Petals spinning in the breeze, matching that effortless smile.',
      dateLabel: 'Exhibit III · Spring Pavilion',
      photoUrl: blossomWalkImg,
      musicUrl: '',
      musicThemeId: 'blossom_carousel',
      musicTitle: 'Blossom Carousel',
      frameAccentHex: '#ff96c8',
    },
    {
      id: 'exhibit_sparklers',
      title: 'Midnight Sparklers',
      caption: 'Bright sparks on a breezy rooftop—wishing you magic all year long.',
      dateLabel: 'Exhibit IV · Twilight Terrace',
      photoUrl: sparklersNightImg,
      musicUrl: '',
      musicThemeId: 'midnight_sparkler',
      musicTitle: 'Midnight Sparkler',
      frameAccentHex: '#ffd166',
    },
    {
      id: 'exhibit_lavender',
      title: 'Lavender Picnic',
      caption: 'Slow afternoons, pastel skies, and quiet peace surrounded by blooms.',
      dateLabel: 'Exhibit V · Meadow Alcove',
      photoUrl: lavenderPicnicImg,
      musicUrl: '',
      musicThemeId: 'lavender_harp',
      musicTitle: 'Lavender Harp',
      frameAccentHex: '#c29eff',
    },
    {
      id: 'exhibit_lanterns',
      title: 'Wish Upon Lanterns',
      caption: 'Every glowing lantern rising over the river carries a wish for you.',
      dateLabel: 'Exhibit VI · Starlight Hall',
      photoUrl: floatingLanternsImg,
      musicUrl: '',
      musicThemeId: 'lantern_serenade',
      musicTitle: 'Lantern Serenade',
      frameAccentHex: '#ffbe6b',
    },
  ],
};

export function formatFinaleText(template: string): string {
  return template.replace(/\{NAME\}/g, BIRTHDAY_FINALE_CONFIG.recipientName);
}
