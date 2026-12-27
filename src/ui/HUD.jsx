import React, { useEffect, useRef, useState } from 'react';
import {
  Heart,
  Volume2,
  VolumeX,
  Map as MapIcon,
  Pause,
  Play,
  Sparkles,
  MessageCircle,
  Zap,
  ArrowUp,
  ChevronRight,
  Gift,
  Camera,
  Award,
  RotateCcw,
  Compass,
  Train,
  Bus,
  Ticket,
  CheckCircle2,
  Footprints,
  Fish,
  LogOut,
  Eye,
  Coffee,
  StickyNote,
  BookOpen,
  Shirt,
  Sliders,
  Download,
  Flame,
  Bell,
  BellRing,
  CloudRain,
  Sun,
  Sunset,
  Megaphone,
  X,
  Trash2,
} from 'lucide-react';
import { GAME_STATES, STORY_CONFIG } from '../config/storyConfig.js';

const JACKET_SWATCHES = [
  { label: 'Crimson', hex: '#a8213e' },
  { label: 'Teal', hex: '#1e6b6b' },
  { label: 'Royal Indigo', hex: '#3730a3' },
  { label: 'Marigold', hex: '#b45309' },
  { label: 'Rosewood', hex: '#9d174d' },
  { label: 'Forest', hex: '#166534' },
];

const SCARF_SWATCHES = [
  { label: 'Gold', hex: '#cf9b3a' },
  { label: 'Ivory', hex: '#f1e7d2' },
  { label: 'Coral', hex: '#e0635a' },
  { label: 'Mint', hex: '#4db69c' },
  { label: 'Plum', hex: '#9333ea' },
  { label: 'Sky', hex: '#38bdf8' },
];

const COW_BAND_SWATCHES = [
  { label: 'Vermilion', hex: '#dc2626' },
  { label: 'Saffron', hex: '#ea580c' },
  { label: 'Turquoise', hex: '#0d9488' },
  { label: 'Marigold', hex: '#ca8a04' },
  { label: 'Rose', hex: '#db2777' },
  { label: 'Navy', hex: '#1d4ed8' },
];

const PORTRAIT_PRESETS = {
  raju: { bg: '#5c2c16', accent: '#eab308', skin: '#c88f63', hair: '#231712', shirt: '#d97706', beard: true, hat: 'cap', pitch: 0.92 },
  '56': { bg: '#1e3a5f', accent: '#f59e0b', skin: '#c58a5f', hair: '#1c1512', shirt: '#f8fafc', moustache: true, hat: 'chef', pitch: 0.88 },
  sarafa: { bg: '#6b1d2f', accent: '#facc15', skin: '#cc9366', hair: '#29201c', shirt: '#fef3c7', moustache: true, hat: 'turban', pitch: 0.82 },
  halwai: { bg: '#6b1d2f', accent: '#facc15', skin: '#cc9366', hair: '#29201c', shirt: '#fef3c7', moustache: true, hat: 'turban', pitch: 0.82 },
  lala: { bg: '#4c1d95', accent: '#fb923c', skin: '#c99063', hair: '#3b322e', shirt: '#fde68a', beard: true, hat: 'turban', pitch: 0.78 },
  haveli: { bg: '#164e63', accent: '#f59e0b', skin: '#c98e62', hair: '#1f1612', shirt: '#991b1b', moustache: true, hat: 'turban', pitch: 0.86 },
  maya: { bg: '#4a1d4f', accent: '#f9a8d4', skin: '#d8a07a', hair: '#241417', shirt: '#ec4899', hat: 'none', pitch: 1.24 },
  aarav: { bg: '#1f3f2b', accent: '#a3e635', skin: '#c88e64', hair: '#1a1412', shirt: '#e2e8f0', hat: 'chef', pitch: 0.96 },
  kabir: { bg: '#2e1f47', accent: '#c4b5fd', skin: '#cb9166', hair: '#1b1410', shirt: '#334155', hat: 'none', pitch: 0.94 },
  jeetu: { bg: '#5e172c', accent: '#f4c76b', skin: '#dfa983', hair: '#1f1213', shirt: '#a8213e', hat: 'none', pitch: 1.32 },
  jaiuu: { bg: '#19344f', accent: '#7dd3fc', skin: '#d19870', hair: '#1b1512', shirt: '#2563eb', hat: 'none', pitch: 0.95 },
  cow: { bg: '#3b2c1a', accent: '#f59e0b', isCow: true, pitch: 0.65 },
};

function resolvePortrait(speaker = '') {
  const s = speaker.toLowerCase();
  if (s.includes('jeetu') && !s.includes('cow')) return PORTRAIT_PRESETS.jeetu;
  if (s.includes('cow')) return PORTRAIT_PRESETS.cow;
  if (s.includes('jaiuu')) return PORTRAIT_PRESETS.jaiuu;
  if (s.includes('raju')) return PORTRAIT_PRESETS.raju;
  if (s.includes('56') || s.includes('chaat')) return PORTRAIT_PRESETS['56'];
  if (s.includes('sarafa') || s.includes('halwai')) return PORTRAIT_PRESETS.sarafa;
  if (s.includes('lala') || s.includes('jalebi')) return PORTRAIT_PRESETS.lala;
  if (s.includes('haveli') || s.includes('host')) return PORTRAIT_PRESETS.haveli;
  if (s.includes('maya')) return PORTRAIT_PRESETS.maya;
  if (s.includes('aarav')) return PORTRAIT_PRESETS.aarav;
  if (s.includes('kabir')) return PORTRAIT_PRESETS.kabir;
  return { bg: '#2f233f', accent: '#e6cb8a', skin: '#cb9166', hair: '#211613', shirt: '#475569', hat: 'none', pitch: 1.0 };
}

function NPCPortraitBadge({ speaker }) {
  const p = resolvePortrait(speaker);
  return (
    <div
      className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border-2 border-[#d4a34a] shrink-0 overflow-hidden shadow-lg relative hidden sm:flex items-center justify-center"
      style={{ background: `radial-gradient(circle at 35% 30%, ${p.accent}33, ${p.bg})` }}
    >
      {p.isCow ? (
        <svg viewBox="0 0 80 80" className="w-full h-full">
          <path d="M18 28 Q10 18 22 16 L28 28 Z" fill="#f2e6d0" stroke="#78350f" strokeWidth="1.5" />
          <path d="M62 28 Q70 18 58 16 L52 28 Z" fill="#f2e6d0" stroke="#78350f" strokeWidth="1.5" />
          <ellipse cx="40" cy="43" rx="22" ry="20" fill="#f7f1e6" stroke="#451a03" strokeWidth="1.5" />
          <ellipse cx="32" cy="34" rx="7" ry="6" fill="#5c3a21" />
          <rect x="22" y="24" width="36" height="5.5" rx="2.5" fill="#dc2626" />
          <circle cx="32" cy="40" r="2.8" fill="#1c1917" />
          <circle cx="48" cy="40" r="2.8" fill="#1c1917" />
          <ellipse cx="40" cy="54" rx="13" ry="8" fill="#e8b8b8" stroke="#9f5a5a" strokeWidth="1.2" />
          <circle cx="35" cy="53" r="2" fill="#6b2b2b" />
          <circle cx="45" cy="53" r="2" fill="#6b2b2b" />
        </svg>
      ) : (
        <svg viewBox="0 0 80 80" className="w-full h-full">
          {/* Shoulders & outfit */}
          <path d="M10 82 Q12 58 40 58 Q68 58 70 82 Z" fill={p.shirt} />
          <path d="M31 58 L40 67 L49 58" fill="none" stroke={p.accent} strokeWidth="3" />
          {/* Neck */}
          <rect x="33" y="48" width="14" height="12" rx="4" fill={p.skin} />
          {/* Ears */}
          <circle cx="23" cy="37" r="4" fill={p.skin} />
          <circle cx="57" cy="37" r="4" fill={p.skin} />
          {/* Head */}
          <ellipse cx="40" cy="36" rx="16.5" ry="18.5" fill={p.skin} />
          {/* Hair / Hat */}
          {p.hat === 'turban' ? (
            <path d="M21 29 Q22 10 40 10 Q58 10 59 29 Q40 23 21 29 Z" fill={p.accent} />
          ) : p.hat === 'chef' ? (
            <path d="M24 27 L24 18 Q26 8 40 8 Q54 8 56 18 L56 27 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
          ) : p.hat === 'cap' ? (
            <path d="M22 28 Q26 14 40 14 Q54 14 58 28 L63 29 L22 29 Z" fill="#1e293b" />
          ) : (
            <path d="M22 33 Q22 14 40 14 Q58 14 58 33 Q49 23 40 24 Q31 23 22 33 Z" fill={p.hair} />
          )}
          {/* Eyes & Brows */}
          <path d="M29 31 Q33 29 36 31" fill="none" stroke="#241510" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M44 31 Q47 29 51 31" fill="none" stroke="#241510" strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="33" cy="36" rx="2.6" ry="2.2" fill="#ffffff" />
          <ellipse cx="47" cy="36" rx="2.6" ry="2.2" fill="#ffffff" />
          <circle cx="33.2" cy="36" r="1.4" fill="#1f1410" />
          <circle cx="47.2" cy="36" r="1.4" fill="#1f1410" />
          {/* Nose */}
          <path d="M40 36 L38.5 42.5 L41.5 43" fill="none" stroke="#7c4a2d" strokeWidth="1.3" strokeLinecap="round" />
          {/* Moustache / Beard */}
          {p.beard && <path d="M25 43 Q40 60 55 43 Q51 48 40 48 Q29 48 25 43 Z" fill={p.hair} opacity="0.92" />}
          {p.moustache && <path d="M31 45 Q36 42 40 45 Q44 42 49 45" fill="none" stroke={p.hair} strokeWidth="2.4" strokeLinecap="round" />}
          {/* Warm smile */}
          <path d="M34 47.5 Q40 51.5 46 47.5" fill="none" stroke="#7c2d2d" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
}

function CityMinimap({ minimap, city }) {
  if (!minimap) return null;
  const { px, pz, pyaw, townR, stationPos, cow, chests = [], gifts = [], notes = [], landmarks = [] } = minimap;
  const size = 112;
  const center = size / 2;
  const mapR = townR + 8;
  const toXY = (wx, wz) => ({
    x: center + (wx / mapR) * (center - 9),
    y: center + (wz / mapR) * (center - 9),
  });
  const me = toXY(px, pz);
  const arrowDeg = 180 - (pyaw * 180) / Math.PI;

  return (
    <div
      className="relative rounded-full bg-[#131822]/90 border-2 border-[#c8a354]/75 shadow-[0_10px_28px_rgba(0,0,0,0.55)] overflow-hidden shrink-0 hidden sm:block"
      style={{ width: `${size}px`, height: `${size}px` }}
      title={`${city?.name || 'Town'} Radar`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Outer town ring road */}
        <circle cx={center} cy={center} r={center - 11} fill="none" stroke="#c8a354" strokeOpacity="0.28" strokeWidth="1.4" strokeDasharray="3 3" />
        {/* Inner garden plaza */}
        <circle cx={center} cy={center} r={10} fill="#214d3d" stroke="#c8a354" strokeOpacity="0.45" strokeWidth="1" />
        <circle cx={center} cy={center} r={3.5} fill="#60a5fa" opacity="0.8" />

        {/* Landmarks */}
        {landmarks.map((lm, i) => {
          const pt = toXY(lm.x, lm.z);
          const color =
            lm.type?.includes('temple') ? '#f59e0b' :
            lm.type === 'sarovar' ? '#38bdf8' :
            lm.type === 'childrens_park' ? '#4ade80' : '#cbd5e1';
          return <rect key={`lm-${i}`} x={pt.x - 2.6} y={pt.y - 2.6} width="5.2" height="5.2" rx="1" fill={color} opacity="0.88" />;
        })}

        {/* Station / Bus stand pin */}
        {stationPos && (() => {
          const st = toXY(stationPos.x, stationPos.z);
          return <rect x={st.x - 3.5} y={st.y - 3.5} width="7" height="7" rx="1.5" fill="#e11d48" stroke="#fff7ed" strokeWidth="1" />;
        })()}

        {/* Unopened Chests (gold diamonds) */}
        {chests.map((c, i) => {
          const pt = toXY(c.x, c.z);
          return <polygon key={`ch-${i}`} points={`${pt.x},${pt.y - 3.2} ${pt.x + 3.2},${pt.y} ${pt.x},${pt.y + 3.2} ${pt.x - 3.2},${pt.y}`} fill="#fbbf24" stroke="#451a03" strokeWidth="0.6" />;
        })}

        {/* Unvisited Gift Shops (pink dots) */}
        {gifts.map((g, i) => {
          const pt = toXY(g.x, g.z);
          return <circle key={`gf-${i}`} cx={pt.x} cy={pt.y} r="3" fill="#f472b6" stroke="#831843" strokeWidth="0.7" />;
        })}

        {/* Uncollected Sticky Notes (yellow dots) */}
        {notes.map((n, i) => {
          const pt = toXY(n.x, n.z);
          return <circle key={`nt-${i}`} cx={pt.x} cy={pt.y} r="2.2" fill="#fef08a" />;
        })}

        {/* Cow */}
        {cow && (() => {
          const cw = toXY(cow.x, cow.z);
          return <circle cx={cw.x} cy={cw.y} r="2.6" fill="#fffaf2" stroke="#dc2626" strokeWidth="1.2" />;
        })()}

        {/* Player heading arrow */}
        <g transform={`translate(${me.x}, ${me.y}) rotate(${arrowDeg})`}>
          <polygon points="0,-6 4.4,4.2 0,2.2 -4.4,4.2" fill="#34d399" stroke="#ffffff" strokeWidth="1" />
        </g>
      </svg>
      <span className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px] font-bold text-[#e6cb8a]/90 leading-none pointer-events-none">N</span>
      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[8px] font-bold text-white/60 leading-none pointer-events-none truncate max-w-[74px]">
        {city?.name}
      </span>
    </div>
  );
}

function TypewriterText({ text, onBlip, pitch = 1.0 }) {
  const [shown, setShown] = useState('');
  const blipRef = useRef(onBlip);
  blipRef.current = onBlip;
  useEffect(() => {
    setShown('');
    let i = 0;
    const id = window.setInterval(() => {
      i += 2;
      setShown(text.slice(0, i));
      if (i % 6 === 2 && i < text.length && blipRef.current) {
        blipRef.current(pitch + (Math.random() - 0.5) * 0.08);
      }
      if (i >= text.length) window.clearInterval(id);
    }, 16);
    return () => window.clearInterval(id);
  }, [text, pitch]);
  return <span>{shown}</span>;
}

function PolaroidCard({ item, showDownload = false }) {
  const [imgFailed, setImgFailed] = useState(false);
  return (
    <div
      className="bg-[#fffaf2] p-2.5 pb-4 rounded-sm shadow-[0_14px_30px_rgba(0,0,0,0.45)] border border-[#e7d6c0] transition-transform hover:scale-105 hover:z-10"
      style={{ transform: `rotate(${item.rotate || 0}deg)` }}
    >
      <div className="aspect-[4/3] w-full overflow-hidden bg-[#2b1d2e] rounded-xs relative">
        {!imgFailed ? (
          <img
            src={item.image}
            alt={item.title}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#be123c] to-[#312e81] text-[#fde68a] font-display text-sm px-2 text-center">
            {item.title}
          </div>
        )}
        {showDownload && !imgFailed && item.image?.startsWith('data:') && (
          <a
            href={item.image}
            download={`${(item.title || 'jeetu-photo').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`}
            title="Download photo"
            className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-md bg-[#16141e]/85 hover:bg-[#d9a941] text-[#f5ede0] hover:text-[#1f1410] flex items-center justify-center transition shadow"
          >
            <Download className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
      <div className="mt-2 px-0.5 text-[#2c1a16]">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display font-bold text-sm leading-tight">{item.title}</h4>
          <span className="text-[11px] font-semibold text-[#9a3412] shrink-0">{item.city}</span>
        </div>
        <p className="text-[11px] text-[#5c4033] mt-0.5 leading-snug">{item.caption}</p>
      </div>
    </div>
  );
}

/**
 * Refined Console-Inspired 360° Thumbstick Controller
 * - Beveled brass-and-slate track ring with crisp N/E/S/W chevrons
 * - Sculpted ivory-gold thumb cap with subtle tilt feedback
 */
function Joystick360({ onChange }) {
  const baseRef = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const maxR = 36;

  const updateFromEvent = (e) => {
    const rect = baseRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx / maxR, dy / maxR);
  };

  const reset = () => {
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div className="pointer-events-auto flex flex-col items-center gap-1">
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setActive(true);
          updateFromEvent(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0) updateFromEvent(e);
        }}
        onPointerUp={reset}
        onPointerCancel={reset}
        className={`relative w-28 h-28 sm:w-32 sm:h-32 rounded-full touch-none flex items-center justify-center cursor-grab active:cursor-grabbing shadow-[0_12px_28px_rgba(0,0,0,0.48)] transition-colors border-2 ${
          active
            ? 'bg-[#1a1822]/92 border-[#e0b85c]'
            : 'bg-[#16151d]/82 border-[#c8a354]/45'
        }`}
      >
        {/* Inner engraved guide ring */}
        <div className="absolute inset-2.5 rounded-full border border-white/12 pointer-events-none" />
        <div className="absolute inset-6 rounded-full border border-white/8 pointer-events-none" />

        {/* Crisp directional chevrons */}
        <span className="absolute top-2 text-[9px] font-bold text-[#e6cb8a]/80 pointer-events-none">▲</span>
        <span className="absolute bottom-2 text-[9px] font-bold text-[#e6cb8a]/80 pointer-events-none">▼</span>
        <span className="absolute left-2.5 text-[9px] font-bold text-[#e6cb8a]/80 pointer-events-none">◀</span>
        <span className="absolute right-2.5 text-[9px] font-bold text-[#e6cb8a]/80 pointer-events-none">▶</span>

        {/* Sculpted center thumb cap */}
        <div
          className={`w-12 h-12 sm:w-13 sm:h-13 rounded-full pointer-events-none flex items-center justify-center border-2 transition-transform duration-75 shadow-[0_6px_14px_rgba(0,0,0,0.45)] ${
            active
              ? 'bg-gradient-to-b from-[#f3d485] to-[#c79838] border-[#fff7e0]'
              : 'bg-gradient-to-b from-[#3d3a46] to-[#26242d] border-[#d4ae58]/70'
          }`}
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        >
          <div className={`w-4 h-4 rounded-full ${active ? 'bg-[#fff7e0]/65' : 'bg-[#d4ae58]/35'}`} />
        </div>
      </div>
      <span className="text-[10px] font-semibold tracking-wider uppercase text-[#f0e6d2]/75">
        WASD · Move
      </span>
    </div>
  );
}

export function HUD({ snapshot, actions }) {
  const [scrapTab, setScrapTab] = useState('letter');
  const [activePanel, setActivePanel] = useState(null); // null | 'journal' | 'wardrobe' | 'settings'
  const [journalTab, setJournalTab] = useState('gifts');
  const [confirmReset, setConfirmReset] = useState(false);
  const [hidePortraitHint, setHidePortraitHint] = useState(false);
  const swipeStartY = useRef(null);
  const holdBlowTimer = useRef(null);

  if (!snapshot) return null;
  const {
    state,
    difficultyId,
    hearts,
    maxHearts,
    city,
    cityIndex,
    totalCities,
    cupcakes,
    chestsOpened,
    treasures,
    cowJoined,
    cowComing = false,
    introPage,
    dialogue,
    nearby,
    hasTicket,
    guideLabel,
    boardingStage,
    sarovarMode,
    templeName,
    activeBuff,
    activeNote,
    activeGift,
    giftsCollected = [],
    giftsTotal = 8,
    notesFound = 0,
    notesTotal = 10,
    collectedNoteList = [],
    capturedPhotos = [],
    photoFlash = 0,
    hasSavedGame = false,
    settings = {},
    wardrobe = {},
    ticketStamped = false,
    diyasReleased = 0,
    parkRideType = 'merry',
    rideWaveActive = false,
    minimap = null,
    selectedMapCityId,
    cityProgress,
    dashRatio = 0,
    muted,
    paused,
    mapPeek,
    mapLabels = [],
    toast,
    excusesPopped,
    excuseReply,
    blowProgress,
    cutComplete,
  } = snapshot;

  const selectedMapCity =
    STORY_CONFIG.cities.find((c) => c.id === selectedMapCityId) || city;
  const nextCityObj = STORY_CONFIG.cities[cityIndex + 1];
  const isBusCity = city?.transportType === 'bus';
  const TransportIcon = isBusCity ? Bus : Train;

  const isMapView = state === GAME_STATES.MAP_INTRO || state === GAME_STATES.MAP_TRAVEL || mapPeek;

  const dashRadius = 26;
  const dashCirc = 2 * Math.PI * dashRadius;
  const dashOffset = dashCirc * Math.max(0, Math.min(1, dashRatio));
  const dashReady = dashRatio <= 0.01;

  const startBlowHold = () => {
    actions.advanceBlowCandles(0.32);
    if (holdBlowTimer.current) window.clearInterval(holdBlowTimer.current);
    holdBlowTimer.current = window.setInterval(() => {
      actions.advanceBlowCandles(0.22);
    }, 180);
  };

  const stopBlowHold = () => {
    if (holdBlowTimer.current) {
      window.clearInterval(holdBlowTimer.current);
      holdBlowTimer.current = null;
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between overflow-hidden select-none">
      {/* Dismissible portrait hint */}
      {!hidePortraitHint && (
        <div className="portrait:flex hidden absolute top-3 left-1/2 -translate-x-1/2 z-50 pointer-events-auto items-center gap-2 bg-[#1c1326]/95 border border-[#d4a34a]/50 text-[#fff6ed] px-3 py-1.5 rounded-md text-xs shadow-lg">
          <span>Best experienced in landscape</span>
          <button
            onClick={() => setHidePortraitHint(true)}
            className="text-[#f5b951] font-bold px-1 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Toast Notification Banner */}
      {toast && state === GAME_STATES.PLAYING && !mapPeek && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-[#19161f]/94 border border-[#d4a34a]/55 text-[#f7eedc] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium shadow-xl animate-pop-in">
          {toast}
        </div>
      )}

      {/* Projected Museum-Style City Labels on the Cloudless 3D India Map */}
      {isMapView &&
        mapLabels.map((lbl) => (
          <button
            key={lbl.id}
            onClick={() => actions.focusMapCity(lbl.id)}
            style={{
              left: `${lbl.x}px`,
              top: `${lbl.y}px`,
              transform: 'translate(-50%, -115%)',
            }}
            className={`pointer-events-auto absolute px-3 py-1.5 rounded-lg border text-[11px] sm:text-xs font-semibold shadow-[0_8px_20px_rgba(0,0,0,0.45)] transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              lbl.id === selectedMapCityId
                ? 'bg-[#e6b94c] text-[#1a130b] border-[#fff8e6] scale-110 z-30'
                : lbl.hovered
                ? 'bg-[#d9ab49] text-[#1a130b] border-[#fff8e6] scale-105 z-20'
                : lbl.visited
                ? 'bg-[#17212e]/94 text-[#f5ebda] border-[#d4a94c]/85 hover:bg-[#233245]'
                : 'bg-[#1d2735]/90 text-[#e4ecf4] border-white/30 hover:border-[#d4a94c]'
            }`}
          >
            <span className={`text-[10px] font-bold uppercase tracking-wider ${lbl.hovered || lbl.id === selectedMapCityId ? 'text-[#422a09]' : 'text-[#d9ab49]'}`}>
              {lbl.act}
            </span>
            <span>{lbl.name}</span>
          </button>
        ))}

      {/* 1. TITLE SCREEN */}
      {state === GAME_STATES.TITLE && (
        <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-between py-8 px-4 bg-gradient-to-t from-[#190e24]/88 via-transparent to-[#190e24]/45">
          <div className="text-center mt-2 sm:mt-6 drop-shadow-[0_4px_20px_rgba(0,0,0,0.7)]">
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.26em] text-[#e6cb8a]">
              Open-World 3D Birthday Quest · 5 Indian Cities
            </p>
            <h1 className="font-display text-4xl sm:text-6xl font-bold text-[#fff8f0] mt-1 tracking-tight">
              {STORY_CONFIG.title}
            </h1>
            <p className="text-sm sm:text-base text-[#f7eadc]/90 mt-1.5 max-w-lg mx-auto">
              Betma · Indore · Khandwa · Jalandhar · Eastwood Village
            </p>
          </div>

          <div className="w-full max-w-md bg-[#1d1526]/94 border border-[#d4a34a]/50 rounded-xl p-5 shadow-2xl">
            <div className="grid grid-cols-2 gap-2.5 mb-4">
              {Object.values(STORY_CONFIG.difficulties).map((diff) => {
                const active = difficultyId === diff.id;
                return (
                  <button
                    key={diff.id}
                    onClick={() => actions.setDifficulty(diff.id)}
                    className={`p-3 rounded-lg border text-left transition cursor-pointer ${
                      active
                        ? 'bg-[#a8213e] border-[#e6cb8a] text-white'
                        : 'bg-[#2c2139] border-white/15 text-[#f7eadc] hover:border-[#d4a34a]/60'
                    }`}
                  >
                    <div className="font-display font-bold text-sm">{diff.label}</div>
                    <div className="text-[11px] opacity-85 mt-0.5">{diff.desc}</div>
                  </button>
                );
              })}
            </div>
            {hasSavedGame && (
              <button
                onClick={actions.continueSavedGame}
                className="w-full mb-2.5 py-3 rounded-lg bg-gradient-to-b from-[#23827a] to-[#165953] hover:from-[#29968d] text-[#f5fbf9] font-display font-bold text-base shadow-lg flex items-center justify-center gap-2 cursor-pointer transition border border-[#a8d8c8]/50"
              >
                <Play className="w-4 h-4 fill-current" />
                Continue Journey
              </button>
            )}
            <button
              onClick={actions.startFromTitle}
              className="w-full py-3.5 rounded-lg bg-gradient-to-b from-[#e5bc5c] to-[#c49234] hover:from-[#eed079] hover:to-[#d2a141] active:scale-[0.98] text-[#1f1410] font-display font-bold text-lg shadow-lg flex items-center justify-center gap-2 cursor-pointer transition border border-[#fff2cf]/50"
            >
              {hasSavedGame ? 'New Adventure' : 'Start Adventure'}
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* 2. 3-PAGE ANIMATED STORYBOOK INTRO */}
      {state === GAME_STATES.INTRO_STORYBOOK && (
        <div className="pointer-events-auto absolute inset-0 flex items-center justify-center p-4 bg-[#160e20]/82">
          {(() => {
            const page = STORY_CONFIG.introPages[introPage] || STORY_CONFIG.introPages[0];
            return (
              <div className="w-full max-w-xl bg-[#fff7ec] text-[#2c1a16] rounded-xl border-2 border-[#b88b3a] shadow-2xl p-6 sm:p-8 animate-pop-in">
                <div className="flex items-center justify-between text-xs font-semibold text-[#8c3d1e] uppercase tracking-wider">
                  <span>{page.kicker}</span>
                  <span>{page.noteTag}</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold mt-2 text-[#1e1210]">
                  {page.title}
                </h2>
                <div className="h-0.5 w-16 bg-[#b88b3a] my-3" />
                <p className="text-sm sm:text-base leading-relaxed text-[#432c22] min-h-[96px]">
                  <TypewriterText key={introPage} text={page.text} />
                </p>
                <div className="flex items-center justify-between mt-6 pt-4 border-t border-[#e7d6c0]">
                  <button
                    onClick={actions.skipIntroToMap}
                    className="text-xs sm:text-sm font-semibold text-[#7c5321] hover:text-[#2c1a16] px-2 py-1 cursor-pointer"
                  >
                    Skip to 3D India Map
                  </button>
                  <button
                    onClick={actions.nextIntroPage}
                    className="px-5 py-2.5 rounded-lg bg-[#9e2228] hover:bg-[#b92d34] text-white font-semibold text-sm flex items-center gap-1.5 cursor-pointer shadow"
                  >
                    {introPage < STORY_CONFIG.introPages.length - 1 ? 'Next Page' : 'Explore 3D India Map'}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* 3. INTERACTIVE CLOUDLESS 3D INDIA MAP OVERLAY */}
      {isMapView && (
        <>
          <div className="pointer-events-auto flex items-center justify-between p-3 sm:p-4">
            <div className="bg-[#131d2b]/92 border border-[#d4a94c]/50 rounded-xl px-4 py-2 text-[#f2ece1] shadow-xl">
              <div className="text-[11px] uppercase tracking-[0.2em] text-[#e6cb8a] font-semibold">
                {state === GAME_STATES.MAP_TRAVEL ? 'BDAY EXP En Route' : '3D India Topographic Map'}
              </div>
              <div className="text-xs text-[#dce4ec]/85 mt-0.5">
                Drag to orbit · Right-drag to pan · Scroll or pinch to zoom · Click any city pin
              </div>
            </div>
            <button
              onClick={actions.resetMapOverview}
              className="px-3.5 py-2 rounded-xl bg-[#131d2b]/92 border border-[#d4a94c]/45 text-[#f2ece1] hover:bg-[#223247] text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-lg"
            >
              <Compass className="w-4 h-4 text-[#e6cb8a]" />
              Full India View
            </button>
          </div>

          <div className="pointer-events-auto inset-x-0 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3 bg-gradient-to-t from-[#0d1622]/94 to-transparent">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#fff8f0]">
                {state === GAME_STATES.MAP_INTRO
                  ? `Selected: Act ${selectedMapCity.act} · ${selectedMapCity.name}`
                  : `Act ${city.act} of ${totalCities} · ${city.name}`}
              </h2>
              <p className="text-xs text-[#d6e0ea]/85">
                {state === GAME_STATES.MAP_INTRO
                  ? 'Click any city pin to preview or jump straight there — or start from Betma!'
                  : `Click any city pin to fast-travel · ${selectedMapCity.region}`}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap justify-center">
              {selectedMapCity && (state === GAME_STATES.MAP_INTRO || mapPeek) && (
                <button
                  onClick={() => actions.travelToCity(selectedMapCity.id)}
                  className="px-5 py-2.5 rounded-xl bg-[#1f6e66] hover:bg-[#27857c] text-[#f4fbf9] font-bold text-sm shadow-xl cursor-pointer flex items-center gap-1.5 border border-[#a8d8c8]/50"
                >
                  <Train className="w-4 h-4" />
                  Go to {selectedMapCity.name}
                </button>
              )}
              {state === GAME_STATES.MAP_INTRO && (
                <button
                  onClick={actions.startJourneyFromMap}
                  className="px-7 py-3 rounded-xl bg-gradient-to-b from-[#e5bc5c] to-[#c49234] hover:from-[#eed079] hover:to-[#d2a141] text-[#1f1410] font-display font-bold text-lg shadow-xl cursor-pointer flex items-center gap-2 border border-[#fff2cf]/50"
                >
                  Start Journey
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
              {mapPeek && (
                <button
                  onClick={actions.toggleMapPeek}
                  className="px-5 py-2.5 rounded-xl bg-[#f2ece1] text-[#16202e] font-semibold text-sm cursor-pointer shadow"
                >
                  Return to {city.name}
                </button>
              )}
            </div>
          </div>
        </>
      )}

      {/* 4. ACTIVE 3D OPEN-WORLD GAMEPLAY HUD */}
      {state === GAME_STATES.PLAYING && !mapPeek && (
        <>
          {/* Refined Top Status & Utility Bar */}
          <div className="pointer-events-auto flex items-start justify-between gap-2 p-3 sm:p-4">
            <div className="bg-[#16141e]/88 border border-[#d4a94c]/35 rounded-xl px-4 py-2 text-[#f6efe2] shadow-xl">
              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: maxHearts }).map((_, i) => (
                    <Heart
                      key={i}
                      className={`w-4 h-4 ${i < hearts ? 'fill-[#d93654] text-[#d93654]' : 'text-white/22'}`}
                    />
                  ))}
                </div>
                <span className="text-white/25">·</span>
                <span className="text-xs font-semibold text-[#e6cb8a]">{cupcakes} Cupcakes</span>
                <span className="text-white/25">·</span>
                <span className="text-xs font-semibold text-[#a7d6c0]">{chestsOpened} Chests</span>
                {cowJoined && (
                  <>
                    <span className="text-white/25">·</span>
                    <span className="text-xs font-semibold text-[#e8a2b2]">Cow Squad</span>
                  </>
                )}
              </div>
              <div className="text-[11px] text-[#e8dfd0]/85 mt-1 flex items-center gap-2 flex-wrap">
                <strong className="text-white">Act {city.act}/{totalCities} · {city.name}</strong>
                {city.stationPos && cityProgress && (
                  <>
                    <span className="text-white/25">|</span>
                    <span className={cityProgress.chestsDone >= cityProgress.chestsTotal ? 'text-[#86d9a8]' : 'text-[#e8dfd0]/80'}>
                      Chests {cityProgress.chestsDone}/{cityProgress.chestsTotal}
                    </span>
                    <span className="text-white/25">·</span>
                    <span className={cityProgress.npcsDone >= cityProgress.npcsTotal ? 'text-[#86d9a8]' : 'text-[#e8dfd0]/80'}>
                      Clues {cityProgress.npcsDone}/{cityProgress.npcsTotal}
                    </span>
                    <span className="text-white/25">·</span>
                    <span className={`inline-flex items-center gap-1 font-semibold ${hasTicket ? 'text-[#86d9a8]' : 'text-[#f2c46d]'}`}>
                      {hasTicket ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Ticket className="w-3.5 h-3.5" />}
                      {hasTicket ? 'Ticket Ready' : 'Buy Ticket'}
                    </span>
                  </>
                )}
              </div>
              {guideLabel && (
                <div className="text-[11px] text-[#f2c46d] mt-1 flex items-center gap-1.5 font-medium">
                  <Footprints className="w-3.5 h-3.5 shrink-0" />
                  <span>Footsteps → {guideLabel}</span>
                </div>
              )}
              {(activeBuff || notesFound > 0 || giftsCollected.length > 0) && (
                <div className="text-[11px] mt-1 flex items-center gap-2.5 flex-wrap">
                  {activeBuff && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#fbbf24]">
                      <Coffee className="w-3.5 h-3.5" />
                      {activeBuff.label} ({Math.max(1, Math.ceil(activeBuff.timer))}s)
                    </span>
                  )}
                  {giftsCollected.length > 0 && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#f9a8d4]">
                      <Gift className="w-3.5 h-3.5" />
                      Gifts {giftsCollected.length}/{giftsTotal}
                    </span>
                  )}
                  {notesFound > 0 && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#fef08a]">
                      <StickyNote className="w-3.5 h-3.5" />
                      Notes {notesFound}/{notesTotal}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                <button
                  onClick={() => setActivePanel(activePanel === 'journal' ? null : 'journal')}
                  title="Travel Journal & Album"
                  className={`h-9 px-2.5 rounded-xl border cursor-pointer text-xs font-semibold flex items-center gap-1.5 shadow-lg transition ${
                    activePanel === 'journal'
                      ? 'bg-[#d9a941] border-[#fff2cf] text-[#1f1410]'
                      : 'bg-[#16141e]/88 border-[#d4a94c]/40 text-[#f2c46d] hover:bg-[#272336]'
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  <span className="hidden md:inline">Journal</span>
                </button>
                <button
                  onClick={() => setActivePanel(activePanel === 'wardrobe' ? null : 'wardrobe')}
                  title="Jeetu & Cow Wardrobe"
                  className={`w-9 h-9 rounded-xl border cursor-pointer flex items-center justify-center shadow-lg transition ${
                    activePanel === 'wardrobe'
                      ? 'bg-[#d9a941] border-[#fff2cf] text-[#1f1410]'
                      : 'bg-[#16141e]/88 border-[#d4a94c]/35 text-[#e6cb8a] hover:bg-[#272336]'
                  }`}
                >
                  <Shirt className="w-4 h-4" />
                </button>
                <button
                  onClick={() => { setConfirmReset(false); setActivePanel(activePanel === 'settings' ? null : 'settings'); }}
                  title="Settings & Weather"
                  className={`w-9 h-9 rounded-xl border cursor-pointer flex items-center justify-center shadow-lg transition ${
                    activePanel === 'settings'
                      ? 'bg-[#d9a941] border-[#fff2cf] text-[#1f1410]'
                      : 'bg-[#16141e]/88 border-white/15 text-[#f5ede0] hover:bg-[#272336]'
                  }`}
                >
                  <Sliders className="w-4 h-4" />
                </button>
                <button
                  onClick={actions.openPhotoMode}
                  title="Landmark Photo Mode (P)"
                  className="h-9 px-3 rounded-xl bg-[#16141e]/88 border border-[#d4a94c]/45 text-[#f2c46d] hover:bg-[#272336] cursor-pointer text-xs font-semibold flex items-center gap-1.5 shadow-lg"
                >
                  <Camera className="w-4 h-4" />
                  <span className="hidden sm:inline">Photo{capturedPhotos.length > 0 ? ` (${capturedPhotos.length})` : ''}</span>
                </button>
                {city.stationPos && (
                  <button
                    onClick={actions.guideToStation}
                    title={isBusCity ? 'Guide footsteps to Betma Bus Stand / AC Bus Door' : 'Guide footsteps straight to Station Ticket Counter / Coach Door'}
                    className="h-9 px-3 rounded-xl bg-[#272017]/92 border border-[#d4a94c]/55 text-[#f2c46d] hover:bg-[#3a2e1f] cursor-pointer text-xs font-semibold flex items-center gap-1.5 shadow-lg"
                  >
                    <TransportIcon className="w-4 h-4" />
                    <span className="hidden sm:inline">
                      {isBusCity ? (hasTicket ? 'To Bus' : 'To Bus Stand') : hasTicket ? 'To Coach' : 'To Station'}
                    </span>
                  </button>
                )}
                <button
                  onClick={actions.toggleMapPeek}
                  title="Open 3D India Map & Fast Travel (M)"
                  className="h-9 px-3 rounded-xl bg-[#16141e]/88 border border-[#d4a94c]/35 text-[#e6cb8a] hover:bg-[#272336] cursor-pointer text-xs font-semibold flex items-center gap-1.5 shadow-lg"
                >
                  <MapIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">Cities</span>
                </button>
                <button
                  onClick={actions.toggleMute}
                  title="Mute / Unmute"
                  className="w-9 h-9 rounded-xl bg-[#16141e]/88 border border-white/15 text-[#f5ede0] hover:bg-[#272336] cursor-pointer flex items-center justify-center shadow-lg"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  onClick={actions.togglePause}
                  title="Pause"
                  className="w-9 h-9 rounded-xl bg-[#16141e]/88 border border-white/15 text-[#f5ede0] hover:bg-[#272336] cursor-pointer flex items-center justify-center shadow-lg"
                >
                  {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
              </div>
              {settings.showMinimap !== false && !activePanel && !activeNote && (
                <CityMinimap minimap={minimap} city={city} />
              )}
            </div>
          </div>

          {/* Redesigned Tactile Bottom Controller Cluster */}
          <div className="flex items-end justify-between px-4 pb-4 sm:px-6 sm:pb-5">
            {/* Left: Sculpted 360° Joystick */}
            <Joystick360 onChange={actions.setJoystick} />

            {/* Center: Clean minimalist desktop tip */}
            <div className="hidden lg:flex items-center gap-2 text-[11px] font-medium text-[#f2eadb]/85 bg-[#16141e]/78 px-3.5 py-1.5 rounded-lg border border-white/12 mb-2">
              <span>Drag Viewport to Look 360°</span>
              <span className="text-white/30">·</span>
              <span>Scroll Zoom</span>
              <span className="text-white/30">·</span>
              <span>M Map</span>
            </div>

            {/* Right: Ergonomic Action Cluster */}
            <div className="pointer-events-auto flex items-end gap-3">
              {/* Context Interact / Ticket / Board Train / Cow Treat Button */}
              {nearby && (
                <div className="flex items-center gap-2 mb-1">
                  {nearby.kind === 'pet_cow' && giftsCollected.length > 0 && (
                    <button
                      onClick={actions.feedCowSnack}
                      className="px-3.5 py-3 rounded-xl font-bold text-xs sm:text-sm shadow-[0_10px_24px_rgba(0,0,0,0.45)] border bg-[#9d174d] hover:bg-[#be185d] text-[#fff1f2] border-[#fbcfe8]/70 flex items-center gap-1.5 cursor-pointer transition animate-pop-in active:scale-95"
                    >
                      <Gift className="w-4 h-4 shrink-0" />
                      <span className="whitespace-nowrap">Give Treat</span>
                    </button>
                  )}
                  <button
                    onClick={actions.triggerInteract}
                    className={`px-4 py-3 rounded-xl font-bold text-xs sm:text-sm shadow-[0_10px_24px_rgba(0,0,0,0.45)] border flex items-center gap-2 cursor-pointer transition animate-pop-in active:scale-95 ${
                      nearby.kind === 'train_locked'
                        ? 'bg-[#3b2f26] text-[#f5d89a] border-[#d4a94c]/60'
                        : 'bg-gradient-to-b from-[#e8bf60] to-[#c49234] hover:from-[#f0cf7b] hover:to-[#d1a040] text-[#1f140d] border-[#fff2cf]/70'
                    }`}
                  >
                    {nearby.kind === 'train' ? (
                      <TransportIcon className="w-4 h-4 shrink-0" />
                    ) : nearby.kind === 'ticket' || nearby.kind === 'train_locked' ? (
                      <Ticket className="w-4 h-4 shrink-0" />
                    ) : nearby.kind === 'sarovar' ? (
                      <Fish className="w-4 h-4 shrink-0" />
                    ) : nearby.kind === 'temple' || nearby.kind === 'park_ride' ? (
                      <Sparkles className="w-4 h-4 shrink-0" />
                    ) : nearby.kind === 'snack' ? (
                      <Coffee className="w-4 h-4 shrink-0" />
                    ) : nearby.kind === 'sticky_note' ? (
                      <StickyNote className="w-4 h-4 shrink-0" />
                    ) : nearby.kind === 'pet_cow' ? (
                      <Heart className="w-4 h-4 shrink-0 fill-current" />
                    ) : nearby.kind === 'npc' && nearby.label.startsWith('Receive Gift') ? (
                      <Gift className="w-4 h-4 shrink-0" />
                    ) : (
                      <MessageCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span className="whitespace-nowrap">{nearby.label}</span>
                    <span className="hidden sm:inline text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/15">
                      E
                    </span>
                  </button>
                </div>
              )}

              {/* Call Cow Whistle Button (visible once Jeetu the Cow joins!) */}
              {cowJoined && (
                <div className="flex flex-col items-center gap-1">
                  <button
                    onClick={actions.callCow}
                    className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center shadow-[0_10px_22px_rgba(0,0,0,0.45)] border-2 transition active:scale-92 cursor-pointer ${
                      cowComing
                        ? 'bg-gradient-to-b from-[#f0c766] to-[#c48d29] border-[#fff7e0] text-[#1f140d] scale-105'
                        : 'bg-[#2a2130]/90 hover:bg-[#3a2d42] border-[#d4a94c]/75 text-[#f3cf75]'
                    }`}
                    title="Whistle to Call Jeetu the Cow (C)"
                  >
                    <BellRing className={`w-5 h-5 ${cowComing ? 'animate-bounce' : ''}`} />
                  </button>
                  <span className="text-[10px] font-semibold tracking-wider uppercase text-[#f0e6d2]/75">
                    Cow (C)
                  </span>
                </div>
              )}

              {/* Dash / Cow Stampede Button with radial cooldown sweep */}
              <div className="flex flex-col items-center gap-1">
                <button
                  onClick={actions.triggerDash}
                  className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center shadow-[0_10px_22px_rgba(0,0,0,0.45)] border-2 transition active:scale-92 cursor-pointer ${
                    dashReady
                      ? 'bg-gradient-to-b from-[#b82841] to-[#871b2d] border-[#e6cb8a]/80 text-[#fff6e5] hover:from-[#cc314c]'
                      : 'bg-[#2a232e]/88 border-white/15 text-white/45'
                  }`}
                  title="Dash / Cow Stampede (Shift)"
                >
                  <svg className="absolute -inset-0.5 w-[calc(100%+4px)] h-[calc(100%+4px)] -rotate-90 pointer-events-none" viewBox="0 0 60 60">
                    <circle cx="30" cy="30" r={dashRadius} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="3.5" />
                    <circle
                      cx="30"
                      cy="30"
                      r={dashRadius}
                      fill="none"
                      stroke="#e8c366"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeDasharray={dashCirc}
                      strokeDashoffset={dashOffset}
                    />
                  </svg>
                  <Zap className="w-6 h-6" />
                </button>
                <span className="text-[10px] font-semibold tracking-wider uppercase text-[#f0e6d2]/75">
                  Dash
                </span>
              </div>

              {/* Primary Jump Button */}
              <div className="flex flex-col items-center gap-1">
                <button
                  onClick={actions.triggerJump}
                  className="w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full bg-gradient-to-b from-[#23827a] to-[#165953] hover:from-[#29968d] hover:to-[#1b6962] text-[#f5fbf9] border-2 border-[#a8d8c8]/75 flex items-center justify-center shadow-[0_12px_26px_rgba(0,0,0,0.48)] cursor-pointer active:scale-92 transition"
                  title="Jump / Double Jump (Space)"
                >
                  <ArrowUp className="w-7 h-7 sm:w-8 sm:h-8 stroke-[2.5]" />
                </button>
                <span className="text-[10px] font-semibold tracking-wider uppercase text-[#f0e6d2]/75">
                  Jump
                </span>
              </div>
            </div>
          </div>

          {activePanel === 'journal' && (
            <div className="pointer-events-auto absolute inset-0 bg-[#120b1a]/72 flex items-center justify-center p-4 z-40" onClick={() => setActivePanel(null)}>
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-2xl max-h-[84vh] flex flex-col bg-[#22172f] border-2 border-[#d4a94c]/70 rounded-2xl text-[#fff6ed] shadow-2xl overflow-hidden animate-pop-in"
              >
                <div className="flex items-center justify-between px-5 py-3 bg-[#1a1125] border-b border-white/12">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-[#e6cb8a]" />
                    <h3 className="font-display font-bold text-lg text-[#e6cb8a]">Travel Journal &amp; Backpack</h3>
                  </div>
                  <button onClick={() => setActivePanel(null)} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex gap-1.5 px-5 py-2.5 border-b border-white/10 bg-[#1d1329] overflow-x-auto">
                  {[
                    { id: 'gifts', label: `Gifts (${giftsCollected.length}/${giftsTotal})` },
                    { id: 'notes', label: `Notes (${notesFound}/${notesTotal})` },
                    { id: 'album', label: `Album (${capturedPhotos.length})` },
                    { id: 'progress', label: 'Progress' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setJournalTab(tab.id)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition ${
                        journalTab === tab.id ? 'bg-[#d9a941] text-[#1f1410]' : 'bg-white/10 text-[#f5ede0] hover:bg-white/20'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <div className="p-5 overflow-y-auto jeetu-scroll flex-1">
                  {journalTab === 'gifts' && (
                    giftsCollected.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {giftsCollected.map((g, i) => (
                          <div key={i} className="bg-white/8 border border-[#f9a8d4]/35 rounded-xl p-3.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display font-bold text-sm text-[#fce7f3]">{g.dishName}</span>
                              <span className="text-[10px] font-bold text-[#e6cb8a]">{g.cityName}</span>
                            </div>
                            <p className="text-[11px] text-white/75 mt-1">{g.shopName} · {g.npcName}</p>
                            {g.quote && <p className="text-[11px] italic text-[#f9a8d4]/90 mt-1.5">“{g.quote}”</p>}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-white/70 text-center py-8">Visit shops &amp; cafés in each city to receive birthday dishes gifted by Jaiuu!</p>
                    )
                  )}
                  {journalTab === 'notes' && (
                    collectedNoteList.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {collectedNoteList.map((n) => (
                          <div key={n.id} className="bg-[#fef08a] text-[#422006] rounded-lg p-3.5 border border-[#ca8a04] shadow">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-[#92400e]">{n.tag} · {n.cityName}</div>
                            <p className="text-xs font-semibold mt-1.5 leading-snug">{n.text}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-white/70 text-center py-8">Keep an eye out for glowing crinkled yellow sticky notes left around each town.</p>
                    )
                  )}
                  {journalTab === 'album' && (
                    capturedPhotos.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {capturedPhotos.map((item) => (
                          <PolaroidCard key={item.id} item={item} showDownload />
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-white/70 text-center py-8">Open Photo Mode (P) near any monument to snap &amp; download Polaroid keepsakes.</p>
                    )
                  )}
                  {journalTab === 'progress' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                        <div className="bg-white/10 rounded-xl p-3">
                          <div className="font-display text-2xl font-bold text-[#e6cb8a]">{cupcakes}</div>
                          <div className="text-[11px] text-white/75">Cupcakes</div>
                        </div>
                        <div className="bg-white/10 rounded-xl p-3">
                          <div className="font-display text-2xl font-bold text-[#a7d6c0]">{chestsOpened}</div>
                          <div className="text-[11px] text-white/75">Chests</div>
                        </div>
                        <div className="bg-white/10 rounded-xl p-3">
                          <div className="font-display text-2xl font-bold text-[#fb923c]">{diyasReleased}</div>
                          <div className="text-[11px] text-white/75">Diyas Floated</div>
                        </div>
                        <div className="bg-white/10 rounded-xl p-3">
                          <div className="font-display text-2xl font-bold text-[#f9a8d4]">{city.act}/{totalCities}</div>
                          <div className="text-[11px] text-white/75">{city.name}</div>
                        </div>
                      </div>
                      <div className="bg-white/6 border border-white/10 rounded-xl p-3.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#e6cb8a] mb-2">Cities Along Your Route</div>
                        <div className="flex flex-wrap gap-2">
                          {STORY_CONFIG.cities.map((c, idx) => (
                            <span
                              key={c.id}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                                idx === cityIndex
                                  ? 'bg-[#d9a941] text-[#1f1410] border-[#fff2cf]'
                                  : idx < cityIndex
                                  ? 'bg-[#1e6a4a]/40 text-[#a7f3d0] border-[#34d399]/40'
                                  : 'bg-white/5 text-white/60 border-white/15'
                              }`}
                            >
                              {c.act}. {c.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activePanel === 'wardrobe' && (
            <div className="pointer-events-auto absolute inset-0 bg-[#120b1a]/72 flex items-center justify-center p-4 z-40" onClick={() => setActivePanel(null)}>
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md bg-[#22172f] border-2 border-[#d4a94c]/70 rounded-2xl text-[#fff6ed] shadow-2xl overflow-hidden animate-pop-in"
              >
                <div className="flex items-center justify-between px-5 py-3 bg-[#1a1125] border-b border-white/12">
                  <div className="flex items-center gap-2">
                    <Shirt className="w-5 h-5 text-[#e6cb8a]" />
                    <h3 className="font-display font-bold text-lg text-[#e6cb8a]">Wardrobe &amp; Style</h3>
                  </div>
                  <button onClick={() => setActivePanel(null)} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-5 space-y-4">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#e6cb8a] mb-2">Jeetu’s Jacket</div>
                    <div className="flex gap-2 flex-wrap">
                      {JACKET_SWATCHES.map((sw) => (
                        <button
                          key={sw.hex}
                          onClick={() => actions.updateWardrobe({ jacketColor: sw.hex })}
                          title={sw.label}
                          className={`w-9 h-9 rounded-full border-2 cursor-pointer transition ${
                            wardrobe.jacketColor === sw.hex ? 'border-[#fff7e0] scale-110 ring-2 ring-[#d9a941]' : 'border-white/25 hover:scale-105'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#e6cb8a] mb-2">Jeetu’s Scarf</div>
                    <div className="flex gap-2 flex-wrap">
                      {SCARF_SWATCHES.map((sw) => (
                        <button
                          key={sw.hex}
                          onClick={() => actions.updateWardrobe({ scarfColor: sw.hex })}
                          title={sw.label}
                          className={`w-9 h-9 rounded-full border-2 cursor-pointer transition ${
                            wardrobe.scarfColor === sw.hex ? 'border-[#fff7e0] scale-110 ring-2 ring-[#d9a941]' : 'border-white/25 hover:scale-105'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#e6cb8a] mb-2">Cow Squad Headband</div>
                    <div className="flex gap-2 flex-wrap">
                      {COW_BAND_SWATCHES.map((sw) => (
                        <button
                          key={sw.hex}
                          onClick={() => actions.updateWardrobe({ cowBandColor: sw.hex })}
                          title={sw.label}
                          className={`w-9 h-9 rounded-full border-2 cursor-pointer transition ${
                            wardrobe.cowBandColor === sw.hex ? 'border-[#fff7e0] scale-110 ring-2 ring-[#d9a941]' : 'border-white/25 hover:scale-105'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="pt-2 border-t border-white/10">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#a7d6c0] mb-1.5">Unlocked Wearables</div>
                    {treasures.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {treasures.map((tr, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-[#d9a941]/20 border border-[#d9a941]/40 text-[11px] text-[#f5ead0]">{tr}</span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-white/60">Open treasure chests around towns to unlock special wearables.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activePanel === 'settings' && (
            <div className="pointer-events-auto absolute inset-0 bg-[#120b1a]/72 flex items-center justify-center p-4 z-40" onClick={() => setActivePanel(null)}>
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md bg-[#22172f] border-2 border-[#d4a94c]/70 rounded-2xl text-[#fff6ed] shadow-2xl overflow-hidden animate-pop-in"
              >
                <div className="flex items-center justify-between px-5 py-3 bg-[#1a1125] border-b border-white/12">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-[#e6cb8a]" />
                    <h3 className="font-display font-bold text-lg text-[#e6cb8a]">Settings &amp; Weather</h3>
                  </div>
                  <button onClick={() => setActivePanel(null)} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-5 space-y-4 text-xs">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#e6cb8a] mb-2">Weather Mood</div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'clear', label: 'Clear', icon: Sun },
                        { id: 'golden', label: 'Golden', icon: Sunset },
                        { id: 'drizzle', label: 'Drizzle', icon: CloudRain },
                      ].map((w) => {
                        const Icon = w.icon;
                        const active = (settings.weather || 'clear') === w.id;
                        return (
                          <button
                            key={w.id}
                            onClick={() => actions.updateSettings({ weather: w.id })}
                            className={`py-2 px-2 rounded-xl border font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                              active ? 'bg-[#d9a941] text-[#1f1410] border-[#fff2cf]' : 'bg-white/8 text-[#f5ede0] border-white/15 hover:bg-white/15'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            {w.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="space-y-3">
                    {[
                      { key: 'musicVol', label: 'Music Volume', min: 0, max: 1, step: 0.05, pct: true },
                      { key: 'sfxVol', label: 'SFX Volume', min: 0, max: 1, step: 0.05, pct: true },
                      { key: 'ambienceVol', label: 'Ambience Volume', min: 0, max: 1, step: 0.05, pct: true },
                      { key: 'camFollowSens', label: 'Camera Follow Sensitivity', min: 0.3, max: 2.0, step: 0.1, pct: false },
                    ].map((row) => {
                      const val = settings[row.key] ?? (row.pct ? 0.6 : 1.0);
                      return (
                        <label key={row.key} className="block">
                          <div className="flex justify-between mb-1 font-semibold text-[#f5ede0]">
                            <span>{row.label}</span>
                            <span className="text-[#e6cb8a]">{row.pct ? `${Math.round(val * 100)}%` : `${val.toFixed(1)}×`}</span>
                          </div>
                          <input
                            type="range"
                            min={row.min}
                            max={row.max}
                            step={row.step}
                            value={val}
                            onChange={(e) => actions.updateSettings({ [row.key]: parseFloat(e.target.value) })}
                            className="w-full accent-[#d9a941] cursor-pointer"
                          />
                        </label>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <span className="font-semibold text-[#f5ede0]">Show Compass Minimap</span>
                    <button
                      onClick={() => actions.updateSettings({ showMinimap: settings.showMinimap === false })}
                      className={`px-3.5 py-1.5 rounded-lg font-bold cursor-pointer transition ${
                        settings.showMinimap !== false ? 'bg-[#1f6e66] text-white' : 'bg-white/10 text-white/60'
                      }`}
                    >
                      {settings.showMinimap !== false ? 'On' : 'Off'}
                    </button>
                  </div>
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-white/60">Auto-saved on this device</span>
                    {!confirmReset ? (
                      <button
                        onClick={() => setConfirmReset(true)}
                        className="px-3 py-1.5 rounded-lg bg-[#7f1d1d]/70 hover:bg-[#991b1b] text-[#fee2e2] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Reset Save
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => { setConfirmReset(false); setActivePanel(null); actions.resetSavedGame(); }}
                          className="px-3 py-1.5 rounded-lg bg-[#dc2626] text-white font-bold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setConfirmReset(false)}
                          className="px-2.5 py-1.5 rounded-lg bg-white/10 text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {paused && (
            <div className="pointer-events-auto absolute inset-0 bg-[#140c1d]/75 flex items-center justify-center">
              <div className="bg-[#231730] border border-[#d4a34a]/50 rounded-xl p-6 text-center text-[#fff6ed] shadow-2xl w-72">
                <h3 className="font-display text-2xl font-bold">Paused</h3>
                <p className="text-xs text-[#f7eadc]/75 mt-1">{city.name} · {cupcakes} Cupcakes</p>
                <button
                  onClick={actions.togglePause}
                  className="mt-4 w-full py-2.5 rounded-lg bg-[#d9a941] text-[#1f1410] font-bold cursor-pointer"
                >
                  Resume
                </button>
                <button
                  onClick={actions.restartGame}
                  className="mt-2 w-full py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
                >
                  Restart from Title
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* 5. CHARACTER DIALOGUE MODAL */}
      {state === GAME_STATES.DIALOGUE && dialogue && (
        <div className="pointer-events-auto absolute inset-x-0 bottom-4 px-4 flex justify-center">
          <div className="w-full max-w-2xl bg-[#1e1428]/96 border-2 border-[#d4a34a]/70 rounded-xl p-4 sm:p-5 text-[#fff6ed] shadow-2xl flex gap-4 items-center animate-pop-in">
            <NPCPortraitBadge speaker={dialogue.lines[dialogue.index]?.speaker || dialogue.npcName} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-[#e6cb8a] text-base sm:text-lg">
                  {dialogue.lines[dialogue.index]?.speaker}
                </span>
                <span className="text-[11px] text-white/50">
                  {dialogue.index + 1} / {dialogue.lines.length}
                </span>
              </div>
              <p className="text-sm sm:text-base mt-1 leading-snug text-[#fff7ec]">
                <TypewriterText
                  key={`${dialogue.npcName}_${dialogue.index}`}
                  text={dialogue.lines[dialogue.index]?.text || ''}
                  onBlip={actions.playDialogueBlip}
                  pitch={resolvePortrait(dialogue.lines[dialogue.index]?.speaker || dialogue.npcName).pitch}
                />
              </p>
            </div>
            <button
              onClick={actions.advanceDialogue}
              className="shrink-0 px-4 py-2.5 rounded-lg bg-[#d9a941] hover:bg-[#e6ba58] text-[#1f1410] font-bold text-sm cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* 5A. SHOP BIRTHDAY GIFT PRESENTATION CARD */}
      {state === GAME_STATES.DIALOGUE && activeGift && (
        <div className="pointer-events-auto absolute inset-x-0 bottom-4 px-4 flex justify-center">
          <div className="w-full max-w-lg bg-[#fff8ec] text-[#2a1912] border-2 border-[#c89638] rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.62)] overflow-hidden animate-pop-in">
            <div className="bg-gradient-to-r from-[#8f1f30] to-[#6b1b29] text-[#fff6e5] px-5 py-2.5 flex items-center justify-between border-b-2 border-[#d9aa4c]">
              <div className="flex items-center gap-2">
                <Gift className="w-5 h-5 text-[#f6cf74] shrink-0" />
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#f6d98f]">
                    {activeGift.shopName} · Gift from Jaiuu
                  </div>
                  <div className="font-display font-bold text-base leading-tight">
                    {activeGift.npcName}
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#e6be5f] text-[#23150d]">
                {giftsCollected.length}/{giftsTotal} Gifts
              </span>
            </div>

            <div className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#e8d6b8]">
                <h3 className="font-display font-bold text-lg sm:text-xl text-[#8f1f30]">
                  {activeGift.dishName}
                </h3>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#fdf0d5] text-[#7c4d12] border border-[#e5c989] shrink-0">
                  +{activeGift.bonusCupcakes} Cupcakes
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#4a3022] leading-relaxed mt-3 italic">
                “{activeGift.quote}”
              </p>
              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="text-[11px] font-semibold text-[#1e6a4a] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  {activeGift.buffLabel}
                </span>
                <button
                  onClick={actions.acceptShopGift}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-b from-[#e8bf60] to-[#c49234] hover:from-[#f0cf7b] text-[#1f140d] font-display font-bold text-sm sm:text-base shadow-lg cursor-pointer flex items-center gap-1.5 border border-[#fff2cf]/60"
                >
                  <Gift className="w-4 h-4" />
                  Accept Gift &amp; Taste
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5B. BUS / RAILWAY TICKET COUNTER MODAL */}
      {state === GAME_STATES.TICKET_COUNTER && (
        <div className="pointer-events-auto absolute inset-x-0 bottom-0 flex justify-center p-4 pb-5 bg-gradient-to-t from-[#120d17]/65 via-[#120d17]/20 to-transparent">
          <div className="w-full max-w-md bg-[#faf3e3] text-[#1f1812] rounded-xl border-2 border-[#b88b3a] shadow-[0_24px_60px_rgba(0,0,0,0.6)] overflow-hidden animate-pop-in">
            <div className="bg-[#1b2d44] text-[#f2dfb0] px-5 py-3 flex items-center justify-between border-b-2 border-[#c89a38]">
              <div className="flex items-center gap-2">
                <TransportIcon className="w-5 h-5 text-[#e6be5f]" />
                <div>
                  <div className="text-[10px] uppercase tracking-[0.2em] text-[#d6b360] font-bold">
                    {isBusCity ? 'Betma Bus Stand · AC Express' : 'Indian Railways · BDAY EXP'}
                  </div>
                  <div className="font-display font-bold text-base leading-tight">
                    {isBusCity ? 'Bus Ticket Counter' : 'Station Ticket Counter'}
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#d9b120] text-[#1a150e]">
                {isBusCity ? 'AC Deluxe' : '1st AC Window'}
              </span>
            </div>

            <div className="p-5 relative">
              <div className="border-2 border-dashed border-[#c2a46c] rounded-lg p-4 bg-[#fffaf0] relative overflow-hidden">
                {ticketStamped && (
                  <div
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 border-4 border-[#b91c1c] text-[#b91c1c] px-3 py-1 rounded font-display font-extrabold text-xl tracking-[0.18em] uppercase bg-[#fffaf0]/75 shadow-sm animate-pop-in"
                    style={{ transform: 'translateY(-50%) rotate(-14deg)' }}
                  >
                    CONFIRMED
                  </div>
                )}
                <div className="flex items-center justify-between text-xs font-semibold text-[#6e5231] uppercase tracking-wider">
                  <span>From</span>
                  <span>To</span>
                </div>
                <div className="flex items-center justify-between mt-0.5">
                  <span className="font-display font-bold text-xl text-[#1e150e]">
                    {city.name.toUpperCase()} {isBusCity ? 'STAND' : 'JN.'}
                  </span>
                  <ChevronRight className="w-5 h-5 text-[#b88b3a]" />
                  <span className="font-display font-bold text-xl text-[#8f1f2d]">
                    {(nextCityObj?.name || 'Eastwood').toUpperCase()}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 mt-4 pt-3 border-t border-[#e5d4b2] text-xs">
                  <div>
                    <div className="text-[#8a6d4b] text-[10px] uppercase font-bold">Passenger</div>
                    <div className="font-bold mt-0.5">Jeetu{cowJoined ? ' + Cow' : ''}</div>
                  </div>
                  <div>
                    <div className="text-[#8a6d4b] text-[10px] uppercase font-bold">{isBusCity ? 'Bay / Seat' : 'Coach / Seat'}</div>
                    <div className="font-bold mt-0.5">{isBusCity ? 'Bay 1 · 1A' : 'B1 · Window'}</div>
                  </div>
                  <div>
                    <div className="text-[#8a6d4b] text-[10px] uppercase font-bold">Fare</div>
                    <div className="font-bold mt-0.5 text-[#1b6e49]">1 Smile</div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <button
                  onClick={actions.closeTicketCounter}
                  className="px-4 py-2.5 rounded-lg bg-[#e6dac3] hover:bg-[#d8c9ae] text-[#3d2e1e] font-semibold text-sm cursor-pointer"
                >
                  Not Yet
                </button>
                <button
                  onClick={actions.confirmTicketPurchase}
                  className="flex-1 px-5 py-2.5 rounded-lg bg-[#9e2228] hover:bg-[#b52a31] text-[#fff8ee] font-display font-bold text-base shadow-lg cursor-pointer flex items-center justify-center gap-2"
                >
                  <Ticket className="w-4 h-4" />
                  Buy Ticket &amp; Call {isBusCity ? 'Bus' : 'Train'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5C. GURUDWARA BETMA SAHIB SQUARE SAROVAR — FEED FISH / JUST WATCH */}
      {state === GAME_STATES.SAROVAR_FISH && (
        <div className="pointer-events-auto absolute inset-x-0 bottom-5 flex justify-center px-4">
          {sarovarMode === 'choose' ? (
            <div className="w-full max-w-md bg-[#122536]/95 border-2 border-[#d4a94c]/75 rounded-2xl p-5 text-[#f7f0e2] shadow-[0_24px_55px_rgba(0,0,0,0.6)] animate-pop-in">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#e6cb8a] font-bold">
                <Fish className="w-4 h-4" />
                <span>Gurudwara Betma Sahib · Square Sarovar</span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold mt-1 text-white">
                Sit by the Sacred Pond
              </h3>
              <p className="text-xs sm:text-sm text-[#dce6f0]/85 mt-1 leading-relaxed">
                Colorful fish are swimming near the marble steps. Would you like to toss them bread crumbs or quietly watch?
              </p>
              <div className="grid grid-cols-2 gap-2.5 mt-4">
                <button
                  onClick={() => actions.setSarovarMode('feed')}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-b from-[#e8bf60] to-[#c49234] hover:from-[#f0cf7b] text-[#1f140d] font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer shadow"
                >
                  <Fish className="w-4 h-4" />
                  Feed Fish Bread
                </button>
                <button
                  onClick={() => actions.setSarovarMode('watch')}
                  className="py-2.5 px-3 rounded-xl bg-[#1e3d59] hover:bg-[#274e70] text-[#f2ece1] border border-[#a8c5dd]/40 font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  Just Watch
                </button>
              </div>
              <button
                onClick={actions.leaveSpecialScene}
                className="mt-2.5 w-full py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#e8dfd0] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Leave Sarovar (Esc)
              </button>
            </div>
          ) : (
            <div className="bg-[#122536]/94 border border-[#d4a94c]/65 rounded-2xl px-4 py-3 text-[#f7f0e2] shadow-2xl flex flex-wrap items-center justify-center gap-2.5 animate-pop-in">
              <span className="text-xs font-semibold text-[#e6cb8a] px-1 flex items-center gap-1.5">
                <Fish className="w-4 h-4" />
                {sarovarMode === 'feed' ? 'Feeding Fish' : 'Watching Sarovar'}
              </span>
              {sarovarMode === 'feed' && (
                <button
                  onClick={actions.tossSarovarBread}
                  className="px-4 py-2 rounded-xl bg-gradient-to-b from-[#e8bf60] to-[#c49234] hover:from-[#f0cf7b] text-[#1f140d] font-bold text-xs sm:text-sm cursor-pointer shadow"
                >
                  Toss Bread
                </button>
              )}
              <button
                onClick={actions.releaseSarovarDiya}
                className="px-3.5 py-2 rounded-xl bg-[#b45309] hover:bg-[#d97706] text-[#fffbeb] text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow"
              >
                <Flame className="w-3.5 h-3.5 text-[#fde047]" />
                Float Diya{diyasReleased > 0 ? ` (${diyasReleased})` : ''}
              </button>
              <button
                onClick={() => actions.setSarovarMode(sarovarMode === 'feed' ? 'watch' : 'feed')}
                className="px-3.5 py-2 rounded-xl bg-[#1e3d59] hover:bg-[#274e70] text-[#f2ece1] border border-white/20 text-xs font-semibold cursor-pointer"
              >
                {sarovarMode === 'feed' ? 'Just Watch' : 'Feed Bread'}
              </button>
              <button
                onClick={actions.leaveSpecialScene}
                className="px-3.5 py-2 rounded-xl bg-[#7f1d1d]/85 hover:bg-[#991b1b] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Leave
              </button>
              <span className="hidden sm:inline text-[10px] text-[#dce6f0]/70 pl-1 border-l border-white/15">
                Drag to adjust view · Scroll zoom
              </span>
            </div>
          )}
        </div>
      )}

      {/* 5D. WALK-IN TEMPLE PRAYER & BIRTHDAY AASHIRWAAD OVERLAY */}
      {state === GAME_STATES.TEMPLE_PRAYER && (
        <div className="pointer-events-auto absolute inset-x-0 bottom-5 flex justify-center px-4">
          <div className="w-full max-w-md bg-[#3d170b]/94 border-2 border-[#e6be5f]/80 rounded-2xl p-4 sm:p-5 text-[#fff6e5] shadow-[0_24px_55px_rgba(0,0,0,0.65)] text-center animate-pop-in">
            <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.22em] text-[#f3cf75] font-bold">
              <Sparkles className="w-4 h-4" />
              <span>{templeName || 'Sacred Mandir'} · Aashirwaad</span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold mt-1 text-white">
              Birthday Blessings for Jeetu
            </h3>
            <p className="text-xs sm:text-sm text-[#f7ead0]/90 mt-1 leading-relaxed">
              {templeName?.toLowerCase().includes('radha')
                ? '“Happy Birthday, Jeetu! May Shri Radha & Krishna bless you with boundless joy, peace, warmth, and laughter every single day.”'
                : '“Happy Birthday, Jeetu! May your path ahead always shine with peace, love, health, and beautiful adventures.”'}
            </p>
            <div className="flex items-center gap-2.5 mt-4">
              <button
                onClick={actions.ringActiveTempleBell}
                className="px-4 py-2.5 rounded-xl bg-[#7c2d12] hover:bg-[#9a3412] border border-[#f3cf75]/55 text-[#fef3c7] font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer shadow"
              >
                <Bell className="w-4 h-4 text-[#f3cf75]" />
                Ring Bell
              </button>
              <button
                onClick={actions.leaveSpecialScene}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-b from-[#e8bf60] to-[#c49234] hover:from-[#f0cf7b] text-[#1f140d] font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <LogOut className="w-4 h-4" />
                Leave Temple
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5E. HIDDEN CRINKLED YELLOW JAIUU STICKY NOTE */}
      {state === GAME_STATES.PLAYING && activeNote && (
        <div className="pointer-events-auto absolute inset-0 bg-black/45 flex items-center justify-center p-4 z-40">
          <div
            className="w-full max-w-sm bg-[#fef08a] text-[#422006] rounded-md p-6 border-2 border-[#ca8a04] shadow-[0_24px_60px_rgba(0,0,0,0.65)] animate-pop-in relative"
            style={{ transform: 'rotate(-1.6deg)' }}
          >
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#dc2626] border-2 border-[#7f1d1d] shadow" />
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#92400e]">
              {activeNote.tag} · Note {notesFound}/{notesTotal}
            </div>
            <p className="font-display font-bold text-base sm:text-lg leading-snug mt-3 text-[#291704]">
              {activeNote.text}
            </p>
            <div className="flex items-center justify-between mt-5 pt-3 border-t border-[#eab308]/55">
              <span className="text-xs font-bold text-[#854d0e]">+{activeNote.bonusCupcakes || 3} Cupcakes</span>
              <button
                onClick={actions.closeStickyNote}
                className="px-4 py-1.5 rounded-lg bg-[#92400e] hover:bg-[#78350f] text-[#fef9c3] font-bold text-xs cursor-pointer"
              >
                Tuck in Pocket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5F. PLAYABLE CHILDREN'S PARK RIDES */}
      {state === GAME_STATES.PARK_RIDE && (
        <div className="pointer-events-auto absolute inset-x-0 bottom-5 flex justify-center px-4">
          <div className="bg-[#1b2b48]/94 border border-[#e6cb8a]/65 rounded-2xl px-4 py-3 text-[#f7f0e2] shadow-2xl flex flex-wrap items-center justify-center gap-2.5 animate-pop-in">
            <span className="text-xs sm:text-sm font-semibold text-[#f3cf75] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              {parkRideType === 'swing' ? 'Swinging High!' : parkRideType === 'seesaw' ? 'See-Saw Bounce!' : 'Merry-Go-Round!'}
            </span>
            <div className="flex items-center gap-1 border-l border-white/15 pl-2">
              {[
                { id: 'merry', label: 'Merry' },
                { id: 'swing', label: 'Swing' },
                { id: 'seesaw', label: 'See-Saw' },
              ].map((r) => (
                <button
                  key={r.id}
                  onClick={() => actions.setParkRideType(r.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                    parkRideType === r.id ? 'bg-[#e6cb8a] text-[#1b2b48]' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <button
              onClick={actions.leaveSpecialScene}
              className="px-4 py-2 rounded-xl bg-[#9e2228] hover:bg-[#b52a31] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Step Off (Esc)
            </button>
          </div>
        </div>
      )}

      {/* 5G. LANDMARK PHOTO / SELFIE MODE VIEWFINDER */}
      {state === GAME_STATES.PHOTO_MODE && (
        <div className="pointer-events-none absolute inset-0">
          {/* Brief white shutter flash */}
          {photoFlash > 0.02 && (
            <div className="absolute inset-0 bg-white" style={{ opacity: Math.min(0.85, photoFlash) }} />
          )}
          {/* Minimal camera viewfinder corner brackets */}
          <div className="absolute top-6 left-6 w-10 h-10 border-t-2 border-l-2 border-[#f5d89a]/85" />
          <div className="absolute top-6 right-6 w-10 h-10 border-t-2 border-r-2 border-[#f5d89a]/85" />
          <div className="absolute bottom-24 left-6 w-10 h-10 border-b-2 border-l-2 border-[#f5d89a]/85" />
          <div className="absolute bottom-24 right-6 w-10 h-10 border-b-2 border-r-2 border-[#f5d89a]/85" />
          <div className="absolute top-5 left-1/2 -translate-x-1/2 bg-[#16141e]/82 border border-[#d4a94c]/45 px-3.5 py-1 rounded-lg text-[11px] font-semibold text-[#f3cf75]">
            {city.name} Photo Mode · Drag to frame · Scroll zoom
          </div>
          <div className="pointer-events-auto absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-[#16141e]/92 border border-[#d4a94c]/55 rounded-2xl px-4 py-2.5 shadow-2xl">
            <button
              onClick={actions.closePhotoMode}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#f5ede0] text-xs font-semibold cursor-pointer"
            >
              Done
            </button>
            <button
              onClick={actions.captureLandmarkPhoto}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-b from-[#e8bf60] to-[#c49234] hover:from-[#f0cf7b] text-[#1f140d] font-display font-bold text-sm flex items-center gap-2 cursor-pointer shadow-lg"
            >
              <Camera className="w-4 h-4" />
              Snap Photo
            </button>
            <span className="text-[11px] font-semibold text-[#e6cb8a] px-1">
              {capturedPhotos.length} Saved
            </span>
          </div>
        </div>
      )}

      {/* 6. COW RAGE CUTSCENE + PiP SHIVERING JAIUU CUTAWAY */}
      {state === GAME_STATES.COW_RAGE_CUTSCENE && (
        <div className="absolute inset-0">
          <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-[#9e2228] border-2 border-[#e6cb8a] text-white px-5 py-2 rounded-lg font-display font-bold text-lg sm:text-2xl shadow-2xl">
            “JAIUU NAMED A COW JEETU?!”
          </div>
          <div className="absolute bottom-6 right-6 w-48 sm:w-56 bg-[#131d2c] border-4 border-[#d9a941] rounded-xl p-3 text-center shadow-2xl">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#90c3e8]">
              Meanwhile... Jaiuu
            </div>
            <div className="text-5xl my-2 select-none" style={{ animation: 'floatGentle 0.14s ease-in-out infinite' }}>
              🥶
            </div>
            <div className="font-display font-bold text-sm text-[#e6cb8a]">
              *chatter chatter chatter*
            </div>
            <div className="text-[10px] text-white/75 mt-0.5">
              “Why do I suddenly hear a kettle whistling?!”
            </div>
          </div>
        </div>
      )}

      {/* 7. BUS / TRAIN BOARDING CINEMATIC CAPTION */}
      {state === GAME_STATES.TRAIN_BOARDING && (
        <div className="pointer-events-auto absolute bottom-8 left-1/2 -translate-x-1/2 bg-[#1a2838]/96 border border-[#c89a38] text-[#f0dca2] px-5 py-2.5 rounded-xl font-display font-bold text-sm sm:text-base shadow-2xl flex items-center gap-3 flex-wrap justify-center">
          <TransportIcon className="w-5 h-5 text-[#e6be5f]" />
          <span>
            {boardingStage === 'arriving'
              ? isBusCity
                ? 'AC Express Bus pulling into Betma Bus Stand Bay 1...'
                : `BDAY EXP pulling into ${city.name} Jn. Platform 1...`
              : boardingStage === 'door_open'
              ? isBusCity
                ? 'Bus front door sliding open...'
                : 'Coach B1 door sliding open...'
              : boardingStage === 'walk_in'
              ? isBusCity
                ? 'Jeetu is boarding the AC Express Bus...'
                : 'Jeetu is stepping into Coach B1...'
              : boardingStage === 'sit_window'
              ? isBusCity
                ? 'Inside the AC Coach — taking window seat 1A...'
                : 'Inside Coach B1 — taking her window seat...'
              : boardingStage === 'platform_wave'
              ? 'Jeetu is waving bye from the window!'
              : boardingStage === 'window_ride'
              ? rideWaveActive
                ? 'HONK HONK! Jeetu waves out the window!'
                : isBusCity
                ? `Cruising past Malwa hills toward ${nextCityObj?.name || 'Indore'}...`
                : `Scenic ride on BDAY EXP → ${nextCityObj?.name || 'Eastwood Village'}...`
              : `Bye ${city.name}! Next Stop: ${nextCityObj?.name || 'Eastwood Village'}`}
          </span>
          {boardingStage === 'window_ride' && (
            <button
              onClick={actions.honkRideHorn}
              className="px-3 py-1.5 rounded-lg bg-[#d9a941] hover:bg-[#e6ba58] text-[#1f1410] text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow"
            >
              <Megaphone className="w-3.5 h-3.5" />
              Honk &amp; Wave
            </button>
          )}
        </div>
      )}

      {/* 8. EASTWOOD FINALE — EXCUSE BUBBLES */}
      {state === GAME_STATES.FINALE_EXCUSES && (
        <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-between p-5">
          <div className="bg-[#1b1424]/90 border border-[#d4a34a]/60 text-[#fff6ed] px-5 py-2.5 rounded-xl text-center shadow-xl">
            <div className="text-[11px] uppercase tracking-wider text-[#e6cb8a] font-semibold">
              Eastwood Village · Zero Traps Finale
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold">
              Pop Jaiuu’s 5 Excuse Bubbles! ({excusesPopped.length}/5)
            </h2>
            {excuseReply && (
              <p className="text-xs text-[#a7d6c0] mt-0.5 italic">Jaiuu: “{excuseReply}”</p>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-3 max-w-2xl mb-6">
            {STORY_CONFIG.excuseBubbles.map((b) => {
              if (excusesPopped.includes(b.id)) return null;
              return (
                <button
                  key={b.id}
                  onClick={() => actions.popExcuseBubble(b.id)}
                  className="px-4 py-2.5 rounded-full bg-[#387ea1] hover:bg-[#4993b8] text-white font-bold text-xs sm:text-sm border-2 border-[#e6e0d5] shadow-xl cursor-pointer transition hover:scale-105"
                >
                  {b.text}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 9. HUG CUTSCENE */}
      {state === GAME_STATES.FINALE_HUG && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-[#2a152c]/95 border-2 border-[#e08ca6] text-[#fff6ed] px-6 py-3 rounded-xl text-center shadow-2xl max-w-md">
          <h3 className="font-display text-xl font-bold text-[#f7d2de]">Happy Birthday, Jeetu!</h3>
          <p className="text-xs sm:text-sm mt-1">
            “Thank you for chasing me across India. Now let’s cut your Miraculous cake!”
          </p>
        </div>
      )}

      {/* 10. BLOW OUT CANDLES */}
      {state === GAME_STATES.FINALE_CAKE_BLOW && (
        <div className="pointer-events-auto absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
          <div className="w-56 h-2.5 bg-white/20 rounded-full overflow-hidden border border-white/30">
            <div className="h-full bg-[#d9a941] transition-all duration-150" style={{ width: `${Math.round(blowProgress * 100)}%` }} />
          </div>
          <button
            onPointerDown={startBlowHold}
            onPointerUp={stopBlowHold}
            onPointerLeave={stopBlowHold}
            onClick={() => actions.advanceBlowCandles(0.35)}
            className="px-7 py-3.5 rounded-xl bg-[#a81f32] hover:bg-[#c0263b] text-white font-display font-bold text-lg border-2 border-[#e6cb8a] shadow-2xl cursor-pointer flex items-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            {STORY_CONFIG.cake.hintBlow}
          </button>
        </div>
      )}

      {/* 11. CUT CAKE */}
      {state === GAME_STATES.FINALE_CAKE_CUT && !cutComplete && (
        <div
          onPointerDown={(e) => {
            swipeStartY.current = e.clientY;
          }}
          onPointerUp={() => {
            swipeStartY.current = null;
            actions.sliceBirthdayCake();
          }}
          className="pointer-events-auto absolute bottom-6 left-1/2 -translate-x-1/2"
        >
          <button
            onClick={actions.sliceBirthdayCake}
            className="px-7 py-3.5 rounded-xl bg-[#1e7a46] hover:bg-[#259657] text-white font-display font-bold text-lg border-2 border-[#e6cb8a] shadow-2xl cursor-pointer"
          >
            {STORY_CONFIG.cake.hintCut}
          </button>
        </div>
      )}

      {/* 12. SCRAPBOOK, LETTER & SCORECARD */}
      {state === GAME_STATES.FINALE_SCRAPBOOK && (
        <div className="pointer-events-auto absolute inset-0 bg-[#140d1d]/82 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#22152e] border-2 border-[#d4a34a]/70 rounded-2xl text-[#fff6ed] shadow-2xl overflow-hidden animate-pop-in">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-white/15 bg-[#1b1126]">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#e6cb8a]">
                  {STORY_CONFIG.birthdayLetter.title}
                </h2>
                <p className="text-xs text-[#f7eadc]/75">{STORY_CONFIG.birthdayLetter.subtitle}</p>
              </div>
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'letter', label: 'Letter', icon: Gift },
                  { id: 'scrapbook', label: 'Scrapbook', icon: Camera },
                  { id: 'scorecard', label: 'Scorecard', icon: Award },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = scrapTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setScrapTab(tab.id)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                        active ? 'bg-[#d9a941] text-[#1f1410]' : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-5 overflow-y-auto jeetu-scroll flex-1">
              {scrapTab === 'letter' && (
                <div className="max-w-2xl mx-auto bg-[#fff7ec] text-[#2c1a16] rounded-xl p-6 sm:p-8 border border-[#b88b3a] shadow-inner">
                  <div className="space-y-3.5 text-sm sm:text-base leading-relaxed">
                    {STORY_CONFIG.birthdayLetter.paragraphs.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                  <p className="font-display font-bold text-lg text-[#9e2228] mt-6">
                    {STORY_CONFIG.birthdayLetter.signature}
                  </p>
                </div>
              )}

              {scrapTab === 'scrapbook' && (
                <div className="space-y-4 p-2">
                  {capturedPhotos.length > 0 && (
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-[#e6cb8a] mb-2.5">
                        Your Captured Landmarks ({capturedPhotos.length})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {capturedPhotos.map((item) => (
                          <PolaroidCard key={item.id} item={item} showDownload />
                        ))}
                      </div>
                    </div>
                  )}
                  <div>
                    {capturedPhotos.length > 0 && (
                      <div className="text-xs font-bold uppercase tracking-wider text-[#a7d6c0] mb-2.5">
                        Birthday Memories
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {STORY_CONFIG.polaroids.map((item) => (
                        <PolaroidCard key={item.id} item={item} />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {scrapTab === 'scorecard' && (
                <div className="max-w-xl mx-auto space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    <div className="bg-white/10 rounded-xl p-4">
                      <div className="font-display text-3xl font-bold text-[#e6cb8a]">{cupcakes}</div>
                      <div className="text-xs text-white/80 mt-1">Cupcakes</div>
                    </div>
                    <div className="bg-white/10 rounded-xl p-4">
                      <div className="font-display text-3xl font-bold text-[#a7d6c0]">{chestsOpened}</div>
                      <div className="text-xs text-white/80 mt-1">Chests</div>
                    </div>
                    <div className="bg-white/10 rounded-xl p-4">
                      <div className="font-display text-3xl font-bold text-[#fef08a]">{notesFound}/{notesTotal}</div>
                      <div className="text-xs text-white/80 mt-1">Sticky Notes</div>
                    </div>
                    <div className="bg-white/10 rounded-xl p-4">
                      <div className="font-display text-3xl font-bold text-[#e88a9d]">{hearts}/{maxHearts}</div>
                      <div className="text-xs text-white/80 mt-1">Hearts Left</div>
                    </div>
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#f9a8d4] mb-2">
                      Birthday Shop Gifts from Jaiuu ({giftsCollected.length}/{giftsTotal})
                    </div>
                    {giftsCollected.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {giftsCollected.map((g, i) => (
                          <span key={i} className="px-2.5 py-1 rounded bg-[#be185d]/25 border border-[#f9a8d4]/40 text-xs text-[#fce7f3]">
                            {g.dishName} · {g.cityName}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-white/65">Visit the shops &amp; cafés in each city to receive special dishes gifted by Jaiuu!</p>
                    )}
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#e6cb8a] mb-2">
                      Treasures &amp; Wearables Equipped
                    </div>
                    {treasures.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {treasures.map((tr, i) => (
                          <span key={i} className="px-2.5 py-1 rounded bg-[#d9a941]/20 border border-[#d9a941]/40 text-xs text-[#f5ead0]">
                            {tr}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-white/65">Replay and dash into chests with Jeetu the Cow to collect all wearables!</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3 border-t border-white/15 bg-[#1b1126] flex items-center justify-between">
              <span className="text-xs text-white/65">Operation: Find Jaiuu! · Complete</span>
              <button
                onClick={actions.restartGame}
                className="px-5 py-2 rounded-lg bg-[#d9a941] hover:bg-[#e6ba58] text-[#1f1410] font-bold text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
