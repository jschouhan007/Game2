import { useEffect, useRef, useState } from 'react';
import { Flower2, Sparkles } from 'lucide-react';
import {
  M_STATES,
  ZONES,
  CLUES,
  NPC_DIALOGUES,
  DEDUCTION_CARDS,
  DEDUCTION_PAIRS,
  PHOTO_CAPTIONS,
  BIRTHDAY_CARD,
  GOLDEN_STAMPS,
  WARDROBE_PALETTES,
  WARDROBE_HATS,
} from './storyData.js';
import {
  RANGE_MILESTONES,
  generateRangeStoryCardPng,
  downloadDataUrl,
} from './rangeCard.js';

const RANGE_CARD_WEAPONS = [
  { id: 'machine_gun', shortName: 'M249 LMG', name: 'Marigold M249 Range LMG' },
  { id: 'bolt_rifle', shortName: 'Scoped Rifle', name: 'Precision .308 Bolt Rifle' },
  { id: 'lever_rifle', shortName: 'Lever Rifle', name: 'Marigold .30-30 Lever Rifle' },
  { id: 'revolver', shortName: 'Peacemaker .45', name: 'Peacemaker .45 Revolver' },
  { id: 'semi_pistol', shortName: 'Compact .380', name: 'Marigold Compact .380' },
  { id: 'snub_revolver', shortName: 'Snub .38', name: 'Detective .38 Snub-Nose' },
  { id: 'target_revolver', shortName: 'Target .22', name: 'Gold Cup .22 Target Revolver' },
  { id: 'derringer', shortName: 'Derringer', name: 'Brass Pocket Derringer' },
];

const ALL_CLUES = Object.values(CLUES);
const ALL_ZONES = Object.values(ZONES);
const KITCHEN_CLUE_IDS = ['frosting_smear', 'broken_seal', 'fridge_alarm_log'];

const SUBTITLE_SIZE_CLASS = {
  sm: 'text-sm leading-relaxed',
  md: 'text-base leading-relaxed',
  lg: 'text-lg leading-relaxed',
};

const ZONE_FLOOR_LABEL = {
  street: 'Village Lane',
  bookshop: 'Lane · South Shop',
  florist: 'Lane · South Shop',
  cafe: 'Lane · South Shop',
  tailor: 'Lane · South Shop',
  curiosity_shop: 'Lane · North Shop',
  guildhall: 'Lane · Town Square',
  bakery_alley: 'Exterior · West',
  lobby: 'Ground Floor',
  kitchen: 'Ground Floor',
  corridor: 'Ground Floor',
  garden: 'Exterior · North',
  courtyard: 'Exterior · East',
  prep_room: 'Upper Landing · 2F',
  rooftop: 'Rooftop Conservatory',
  artisan_quarter: 'West Sector · Windmill',
  toy_shop: 'West Sector · Shop',
  music_shop: 'West Sector · Shop',
  canal_district: 'East Sector · Canal',
  gelato_shop: 'East Sector · Shop',
  vineyard_park: 'Northeast · Park',
  grand_square: 'South Sector · Festival',
  grand_prix: 'Outer Perimeter · Racing',
  armory: 'NW Courtyard · Shooting Range',
};

const QUESTIONS_LIST = [
  {
    id: 'q_cake',
    q: 'Why was the birthday cake delivery rescheduled and kept out of the lobby?',
    answerCheck: (inspected, flags, puzzles) =>
      Boolean(flags.prepSolved || puzzles?.receiptAssembled || inspected.includes('delivery_receipt')),
    hint: 'Assemble the torn receipt from Reception and Bakery Alley.',
    answer:
      'Bhatia Bakery was asked to bring the 3-tier cake privately through Bakery Alley so Jeetu wouldn’t spot it early.',
  },
  {
    id: 'q_rohan',
    q: 'Did a cake really pass through Chef Rohan’s kitchen?',
    answerCheck: (_inspected, flags) => Boolean(flags.kitchenContradictionSolved),
    hint: 'Unlock the chiller keypad (PIN 1912) and present proof to Chef Rohan or link the board.',
    answer:
      'Yes. The walk-in chiller alarm sounded at 19:12 and Jaiuu rolled the cake straight into the Service Corridor.',
  },
  {
    id: 'q_cctv',
    q: 'Why are fourteen minutes missing from Corridor Camera 03?',
    answerCheck: (inspected, _flags, puzzles) =>
      Boolean(puzzles?.cctvScrubbed || inspected.includes('cctv_log')),
    hint: 'Scrub Camera 03 in the Service Corridor and talk to Vikram.',
    answer:
      'Vikram paused the feed between 19:12 and 19:26 so Jeetu wouldn’t glimpse the cake trolley heading toward the garden.',
  },
  {
    id: 'q_cow',
    q: 'Why does the cow in the garden know Jeetu’s name?',
    answerCheck: (_inspected, flags) => Boolean(flags.cowMet),
    hint: 'Step out into the sunlit garden and speak with the cow by the greenhouse.',
    answer:
      'Jaiuu named her “Jeetu” after his best friend, promised her an orchard apple, and dropped the Event-Prep key nearby.',
  },
  {
    id: 'q_prep',
    q: 'Where was Jaiuu actually hiding all morning?',
    answerCheck: (_inspected, flags) => Boolean(flags.prepSolved || flags.finaleComplete),
    hint: 'Unlock the Upper Landing Event-Prep Room with the silver key.',
    answer:
      'Up on the sunlit Rooftop Conservatory, waiting with friends behind the planters.',
  },
];

function IconBook() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );
}

function IconMap() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
      <line x1="9" y1="3" x2="9" y2="18" />
      <line x1="15" y1="6" x2="15" y2="21" />
    </svg>
  );
}

function IconVolume({ muted }) {
  return muted ? (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <line x1="23" y1="9" x2="17" y2="15" />
      <line x1="17" y1="9" x2="23" y2="15" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );
}

function IconSettings() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

function IconClose() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function IconCamera() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  );
}

function IconDownload() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function IconShirt() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z" />
    </svg>
  );
}

function IconCompass() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9.5" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function Joystick360({ onChange }) {
  const padRef = useRef(null);
  const activeIdRef = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxR = 34;

  const updateFromPointer = (clientX, clientY) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx / maxR, -dy / maxR);
  };

  const reset = () => {
    activeIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={padRef}
      onPointerDown={(e) => {
        activeIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activeIdRef.current !== e.pointerId) return;
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerUp={reset}
      onPointerCancel={reset}
      className="relative flex h-24 w-24 touch-none select-none items-center justify-center rounded-full border border-[#b8893a]/55 bg-[#faf6ee]/90 shadow-md"
      aria-label="Movement Joystick"
    >
      <div
        className="h-10 w-10 rounded-full border border-[#faf6ee] bg-[#a8323e] shadow"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
}

// ---------------- TACTILE PUZZLE: TORN RECEIPT ----------------
function ReceiptPuzzleModal({ onSolve, onClose }) {
  const [gap, setGap] = useState(56);
  const snapped = gap <= 6;

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#1e242b]/45 p-4">
      <article className="w-full max-w-xl animate-pop-in border border-[#b8893a]/60 bg-[#faf6ee] p-6 text-[#1e242b] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#b8893a]/30 pb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a8323e]">
              Evidence Assembly
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-bold">Fit the Torn Bakery Receipt</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer border border-[#1e242b]/18 p-1.5 text-[#5d646b] hover:border-[#a8323e] hover:text-[#1e242b]"
            aria-label="Close receipt puzzle"
          >
            <IconClose />
          </button>
        </div>

        <p className="mt-3 text-xs text-[#5d646b]">
          Slide the torn halves together until the Bhatia Bakery delivery note lines up cleanly.
        </p>

        <div className="mt-5 flex items-center justify-center overflow-hidden border border-[#b8893a]/35 bg-[#ece4d5] px-4 py-8">
          <div
            className="flex items-stretch transition-transform duration-150"
            style={{ gap: `${gap}px` }}
          >
            <div className="w-40 border border-r-0 border-[#b8893a]/55 bg-[#fffdf9] p-4 shadow-sm sm:w-48">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a8323e]">
                Bhatia Bakery
              </p>
              <p className="mt-2 text-xs font-semibold text-[#1e242b]">ITEM: 3-Tier</p>
              <p className="mt-1 text-xs text-[#5d646b] tabular-nums">SLOT: 18:45</p>
              <p className="mt-2 text-[11px] italic text-[#5d646b]">“Hold via</p>
            </div>
            <div className="w-40 border border-l-0 border-[#b8893a]/55 bg-[#fffdf9] p-4 shadow-sm sm:w-48">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#b8893a]">
                Private Hold
              </p>
              <p className="mt-2 text-xs font-semibold text-[#1e242b]">Custom Cake</p>
              <p className="mt-1 text-xs font-semibold text-[#a8323e] tabular-nums">→ 19:05</p>
              <p className="mt-2 text-[11px] italic text-[#5d646b]">Bakery Alley!”</p>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-[#5d646b]">
            <span>Seam Alignment</span>
            <span className="font-semibold text-[#1e242b] tabular-nums">
              {snapped ? 'Aligned' : `${gap} px apart`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={64}
            value={gap}
            onChange={(e) => setGap(Number(e.target.value))}
            className="mt-2 w-full accent-[#a8323e]"
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          {!snapped ? (
            <button
              type="button"
              onClick={() => setGap(0)}
              className="cursor-pointer border border-[#b8893a]/55 bg-[#f3ece0] px-4 py-2 text-xs font-semibold text-[#1e242b] hover:border-[#a8323e]"
            >
              Snap Together
            </button>
          ) : (
            <span className="text-xs font-semibold text-[#2d6a4f]">
              Full handoff note restored — initialed “J”.
            </span>
          )}
          <button
            type="button"
            disabled={!snapped}
            onClick={onSolve}
            className={`px-5 py-2.5 text-sm font-semibold transition ${
              snapped
                ? 'cursor-pointer bg-[#a8323e] text-[#faf6ee] hover:bg-[#8d2833]'
                : 'cursor-not-allowed bg-[#d8d0c2] text-[#7a756b]'
            }`}
          >
            Save Assembled Receipt
          </button>
        </div>
      </article>
    </div>
  );
}

// ---------------- TACTILE PUZZLE: CHILLER KEYPAD ----------------
function KeypadPuzzleModal({ onSolve, onClose }) {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState('idle'); // 'idle' | 'wrong' | 'ok'
  const [showHint, setShowHint] = useState(false);

  const pressDigit = (d) => {
    if (status === 'ok' || code.length >= 4) return;
    setStatus('idle');
    setCode((prev) => prev + d);
  };

  const submit = () => {
    if (code === '1912') {
      setStatus('ok');
      setTimeout(onSolve, 280);
    } else {
      setStatus('wrong');
      setCode('');
    }
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#1e242b]/45 p-4">
      <article className="w-full max-w-sm animate-pop-in border border-[#b8893a]/60 bg-[#faf6ee] p-6 text-[#1e242b] shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#b8893a]/30 pb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a8323e]">
              Walk-In Chiller 2
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-bold">Enter 4-Digit PIN</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer border border-[#1e242b]/18 p-1.5 text-[#5d646b] hover:border-[#a8323e]"
            aria-label="Close keypad"
          >
            <IconClose />
          </button>
        </div>

        <div className="mt-4 flex justify-center gap-2 border border-[#b8893a]/40 bg-[#f3ece0] py-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`flex h-12 w-11 items-center justify-center border text-xl font-bold tabular-nums ${
                status === 'wrong'
                  ? 'border-[#a8323e] bg-[#fae8ea] text-[#a8323e]'
                  : status === 'ok'
                  ? 'border-[#2d6a4f] bg-[#e6f3ec] text-[#2d6a4f]'
                  : 'border-[#b8893a]/55 bg-[#fffdf9] text-[#1e242b]'
              }`}
            >
              {code[i] || '·'}
            </div>
          ))}
        </div>

        {status === 'wrong' && (
          <p className="mt-2 text-center text-xs font-medium text-[#a8323e]">
            Incorrect passcode — check the scribble beside the frosting smear.
          </p>
        )}
        {showHint && (
          <p className="mt-2 text-center text-xs text-[#5d646b]">
            Hint: The alarm triggered at <span className="font-semibold text-[#1e242b] tabular-nums">19:12</span>.
          </p>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => pressDigit(d)}
              className="cursor-pointer border border-[#b8893a]/40 bg-[#fffdf9] py-3 text-base font-semibold text-[#1e242b] tabular-nums transition hover:border-[#a8323e] hover:bg-[#f3ece0]"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => { setCode(''); setStatus('idle'); }}
            className="cursor-pointer border border-[#1e242b]/18 bg-[#ede5d8] py-3 text-xs font-semibold uppercase tracking-wide text-[#5d646b] hover:text-[#1e242b]"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => pressDigit('0')}
            className="cursor-pointer border border-[#b8893a]/40 bg-[#fffdf9] py-3 text-base font-semibold text-[#1e242b] tabular-nums hover:border-[#a8323e] hover:bg-[#f3ece0]"
          >
            0
          </button>
          <button
            type="button"
            onClick={submit}
            className="cursor-pointer bg-[#a8323e] py-3 text-xs font-semibold uppercase tracking-wide text-[#faf6ee] hover:bg-[#8d2833]"
          >
            Unlock
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowHint((v) => !v)}
          className="mt-4 w-full cursor-pointer text-center text-xs font-medium text-[#5d646b] underline decoration-[#b8893a]/60 underline-offset-4 hover:text-[#1e242b]"
        >
          {showHint ? 'Hide hint' : 'Need a hint?'}
        </button>
      </article>
    </div>
  );
}

// ---------------- TACTILE PUZZLE: CCTV SCRUBBER ----------------
function CCTVPuzzleModal({ onSolve, onClose }) {
  const [minute, setMinute] = useState(10); // 10..28 => 19:10..19:28
  const inGap = minute >= 12 && minute <= 25;

  const readout =
    minute < 12
      ? 'Empty hallway — Service Lift doors closed.'
      : inGap
      ? 'SIGNAL PAUSED — 14-minute manual tape cut detected.'
      : 'Feed resumed — damp cake-trolley wheel tracks lead north to Garden.';

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#1e242b]/45 p-4">
      <article className="w-full max-w-lg animate-pop-in border border-[#b8893a]/60 bg-[#faf6ee] p-6 text-[#1e242b] shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#b8893a]/30 pb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a8323e]">
              Camera 03 · Service Corridor
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-bold">Isolate the Missing Tape Cut</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer border border-[#1e242b]/18 p-1.5 text-[#5d646b] hover:border-[#a8323e]"
            aria-label="Close CCTV scrubber"
          >
            <IconClose />
          </button>
        </div>

        <div
          className={`mt-5 border px-5 py-7 text-center transition ${
            inGap
              ? 'border-[#a8323e]/65 bg-[#f7e7e8] text-[#7a2029]'
              : 'border-[#b8893a]/35 bg-[#e8edf0] text-[#1e242b]'
          }`}
        >
          <p className="font-mono text-2xl font-bold tracking-widest tabular-nums">
            19:{String(minute).padStart(2, '0')}
          </p>
          <p className="mt-2 text-xs font-medium">{readout}</p>
        </div>

        <div className="mt-5">
          <input
            type="range"
            min={10}
            max={28}
            step={1}
            value={minute}
            onChange={(e) => setMinute(Number(e.target.value))}
            className="w-full accent-[#a8323e]"
          />
          <div className="mt-1 flex justify-between text-[11px] text-[#5d646b] tabular-nums">
            <span>19:10</span>
            <span>19:12</span>
            <span>19:19</span>
            <span>19:26</span>
            <span>19:28</span>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="text-xs text-[#5d646b]">
            {inGap ? 'Exact paused window found.' : 'Scrub inside the missing 19:12–19:26 gap.'}
          </span>
          <button
            type="button"
            disabled={!inGap}
            onClick={onSolve}
            className={`px-5 py-2.5 text-sm font-semibold transition ${
              inGap
                ? 'cursor-pointer bg-[#a8323e] text-[#faf6ee] hover:bg-[#8d2833]'
                : 'cursor-not-allowed bg-[#d8d0c2] text-[#7a756b]'
            }`}
          >
            Log Missing Gap
          </button>
        </div>
      </article>
    </div>
  );
}

// ---------------- INTERACTIVE RED-STRING DEDUCTION BOARD ----------------
function DeductionBoard({ inspectedSet, puzzles, flags, deductionLinks, onConnect }) {
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState('');

  const handleCardClick = (card, unlocked) => {
    if (!unlocked) return;
    if (!selected) {
      setSelected(card.id);
      setFeedback(`Selected “${card.title}” — pick its matching card to tie a string.`);
      return;
    }
    if (selected === card.id) {
      setSelected(null);
      setFeedback('');
      return;
    }
    const res = onConnect(selected, card.id);
    setFeedback(res?.message || '');
    setSelected(null);
  };

  // Row center Y percentages across 4 stacked rows inside SVG viewBox 0..100
  const rowY = (r) => 12.5 + r * 25;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5d646b]">
        <span>Tap two matching cards to stretch a crimson evidence string.</span>
        <span className="font-semibold text-[#a8323e] tabular-nums">
          {deductionLinks.length} / {DEDUCTION_PAIRS.length} links tied
        </span>
      </div>

      {feedback && (
        <div className="border border-[#b8893a]/40 bg-[#f3ece0] px-3.5 py-2 text-xs font-medium text-[#1e242b]">
          {feedback}
        </div>
      )}

      <div className="relative border border-[#b8893a]/45 bg-[#ede4d4] p-4 sm:p-5">
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {DEDUCTION_PAIRS.filter((p) => deductionLinks.includes(p.id)).map((p) => {
            const ca = DEDUCTION_CARDS.find((c) => c.id === p.a);
            const cb = DEDUCTION_CARDS.find((c) => c.id === p.b);
            if (!ca || !cb) return null;
            return (
              <line
                key={p.id}
                x1={ca.col === 0 ? 44 : 56}
                y1={rowY(ca.row)}
                x2={cb.col === 0 ? 44 : 56}
                y2={rowY(cb.row)}
                stroke="#a8323e"
                strokeWidth="0.9"
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        <div className="relative z-10 grid grid-cols-2 gap-x-8 gap-y-4 sm:gap-x-14">
          {DEDUCTION_CARDS.map((card) => {
            const unlocked = card.needs(inspectedSet, puzzles, flags);
            const isSelected = selected === card.id;
            const isLinked = DEDUCTION_PAIRS.some(
              (p) => deductionLinks.includes(p.id) && (p.a === card.id || p.b === card.id)
            );
            return (
              <button
                key={card.id}
                type="button"
                disabled={!unlocked}
                onClick={() => handleCardClick(card, unlocked)}
                className={`relative border p-3 text-left transition ${
                  !unlocked
                    ? 'cursor-not-allowed border-[#1e242b]/12 bg-[#e2d9c8]/70 opacity-60'
                    : isSelected
                    ? 'cursor-pointer border-[#a8323e] bg-[#fffaf3] ring-1 ring-[#a8323e]'
                    : isLinked
                    ? 'cursor-pointer border-[#a8323e]/65 bg-[#faf6ee]'
                    : 'cursor-pointer border-[#b8893a]/50 bg-[#fffdf9] hover:border-[#a8323e]'
                }`}
              >
                <p className="font-display text-sm font-bold text-[#1e242b]">
                  {unlocked ? card.title : 'Unfound Lead'}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-[#5d646b]">
                  {unlocked ? card.sub : 'Keep exploring the hotel to pin this card.'}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const MAP_LANDMARKS = [
  { id: 'artisan_quarter', label: 'Windmill', x: -60, z: 19.5, w: 12, h: 12, fill: '#d6a47e', rx: 6 },
  { id: 'toy_shop', label: 'Toy', x: -48.5, z: 46.5, w: 11, h: 8, fill: '#c4455a', rx: 0.8 },
  { id: 'music_shop', label: 'Music', x: -62.5, z: 46.5, w: 11, h: 8, fill: '#4e6f8f', rx: 0.8 },
  { id: 'lobby', label: 'Hotel', x: 0, z: 1, w: 28, h: 34, fill: '#d9c5a0', rx: 1 },
  { id: 'garden', label: 'Garden', x: -10, z: -29, w: 40, h: 26, fill: '#88b36d', rx: 1 },
  { id: 'courtyard', label: 'Photo Yard', x: 21, z: -29, w: 22, h: 26, fill: '#cbb997', rx: 1 },
  { id: 'bakery_alley', label: 'Bakery', x: -24, z: 1, w: 16, h: 22, fill: '#b8946e', rx: 1 },
  { id: 'bookshop', label: 'Books', x: -19, z: 49, w: 10, h: 8, fill: '#5f7e6c', rx: 0.8 },
  { id: 'florist', label: 'Florist', x: -6.5, z: 49, w: 10, h: 8, fill: '#c46c7b', rx: 0.8 },
  { id: 'cafe', label: 'Café', x: 6.5, z: 49, w: 11, h: 8, fill: '#c98845', rx: 0.8 },
  { id: 'tailor', label: 'Tailor', x: 20, z: 49, w: 10, h: 8, fill: '#6c5a8a', rx: 0.8 },
  { id: 'curiosity_shop', label: 'Curios', x: 20.5, z: 14, w: 10, h: 7.5, fill: '#3f7673', rx: 0.8 },
  { id: 'guildhall', label: 'Guild', x: 32, z: 14, w: 10, h: 7.5, fill: '#a45746', rx: 0.8 },
  { id: 'gelato_shop', label: 'Gelato', x: 47, z: 46, w: 10.5, h: 8.5, fill: '#e0899f', rx: 0.8 },
  { id: 'vineyard_park', label: 'Gazebo', x: 45.2, z: -5, w: 16, h: 30, fill: '#7ca965', rx: 1.5 },
  { id: 'armory', label: 'Armory', x: -59, z: -9, w: 14, h: 16, fill: '#2c3d52', rx: 0.8 },
  { id: 'grand_square', label: 'Carousel', x: -4, z: 66.5, w: 22, h: 22, fill: '#e3b25a', rx: 11 },
];

const QUICK_JUMP_SECTORS = [
  { id: 'street', label: "Jeetu's World" },
  { id: 'lobby', label: 'Hotel Lobby' },
  { id: 'artisan_quarter', label: 'Windmill Quarter' },
  { id: 'armory', label: 'Armory & Range' },
  { id: 'toy_shop', label: 'Toy Shop' },
  { id: 'music_shop', label: 'Music Shop' },
  { id: 'canal_district', label: 'Canal Bridge' },
  { id: 'gelato_shop', label: 'Harbor Gelato' },
  { id: 'vineyard_park', label: 'Rose Park' },
  { id: 'grand_square', label: 'Carousel Square' },
  { id: 'grand_prix', label: 'Grand Prix Circuit' },
];

function formatLapMs(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '--:--.--';
  const totalCs = Math.floor(ms / 10);
  const cs = totalCs % 100;
  const totalSec = Math.floor(totalCs / 100);
  const sec = totalSec % 60;
  const min = Math.floor(totalSec / 60);
  return `${min}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function getLapMedal(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return null;
  if (ms <= 42000) return { label: 'GOLD', color: 'text-[#8c6112] bg-[#f8e7b6] border-[#b8893a]' };
  if (ms <= 52000) return { label: 'SILVER', color: 'text-[#434a54] bg-[#e9edf2] border-[#8b949e]' };
  if (ms <= 66000) return { label: 'BRONZE', color: 'text-[#7c4120] bg-[#f2dfd2] border-[#a5633d]' };
  return null;
}

function VillageMapModal({
  zone,
  playerPos,
  collectedStamps,
  vehiclesList = [],
  racing = null,
  tram = null,
  onJump,
  onRaceNow,
  onClose,
}) {
  const [mapFocus, setMapFocus] = useState('all'); // 'all' | 'marigold' | 'nusantara' | 'tokyo'
  const stampSet = new Set(collectedStamps);
  const px = Number.isFinite(playerPos?.x) ? playerPos.x : 0;
  const pz = Number.isFinite(playerPos?.z) ? playerPos.z : 33.5;
  const yaw = Number.isFinite(playerPos?.yaw) ? playerPos.yaw : Math.PI;
  const arrowDeg = (-yaw * 180) / Math.PI;
  const gpPointsStr =
    Array.isArray(racing?.gpLoopPoints) && racing.gpLoopPoints.length > 2
      ? racing.gpLoopPoints.map(([gx, gz]) => `${gx.toFixed(1)},${gz.toFixed(1)}`).join(' ')
      : '';
  const tramPointsStr =
    Array.isArray(tram?.loopPoints) && tram.loopPoints.length > 2
      ? tram.loopPoints.map(([tx, tz]) => `${tx.toFixed(1)},${tz.toFixed(1)}`).join(' ')
      : '';
  const gpStars = Array.isArray(racing?.gpStars) ? racing.gpStars : [];
  const starsGot = racing?.starsCollected ?? 0;
  const starsTotal = racing?.starsTotal ?? 8;

  const viewBoxes = {
    all: '-302 -266 476 404',
    marigold: '-122 -72 286 198',
    nusantara: '-128 -258 260 176',
    tokyo: '-292 -144 170 218',
  };
  const activeViewBox = viewBoxes[mapFocus] || viewBoxes.all;

  const extraJumpSectors = [
    { id: 'nusantara', label: "Jaiuu's Split Gate", city: "Jaiuu's World" },
    { id: 'nusantara_alun', label: 'Royal Alun-Alun', city: "Jaiuu's World" },
    { id: 'nusantara_market', label: 'Pasar & Gamelan', city: "Jaiuu's World" },
    { id: 'nusantara_transit', label: 'Transit & Towers', city: "Jaiuu's World" },
    { id: 'little_tokyo', label: 'Sakura Dori', city: 'Little Tokyo' },
    { id: 'tokyo_shrine', label: 'Shinto Shrine', city: 'Little Tokyo' },
    { id: 'tokyo_yatai', label: 'Yatai Alley', city: 'Little Tokyo' },
    { id: 'tokyo_sento', label: 'Sento & Flats', city: 'Little Tokyo' },
    { id: 'station', label: 'Grand Station', city: 'Transit' },
  ];

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#1e242b]/45 p-4">
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col border border-[#b8893a]/70 bg-[#faf6ee] text-[#1e242b] shadow-2xl">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#b8893a]/35 px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-[#a8323e] tabular-nums">
              Three-City Atlas · {collectedStamps.length}/{GOLDEN_STAMPS.length} Stamps · {starsGot}/{starsTotal} Stars
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-bold">
              Jeetu&apos;s World · Jaiuu&apos;s World · Little Tokyo
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 border border-[#b8893a]/40 bg-[#f4ead4] p-0.5">
              {[
                { id: 'all', label: 'All Cities' },
                { id: 'marigold', label: "Jeetu's World" },
                { id: 'nusantara', label: "Jaiuu's World" },
                { id: 'tokyo', label: 'Little Tokyo' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMapFocus(tab.id)}
                  className={`cursor-pointer px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition ${
                    mapFocus === tab.id
                      ? 'bg-[#a8323e] text-[#faf6ee]'
                      : 'text-[#1e242b] hover:bg-[#e9dcc0]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer border border-[#1e242b]/18 p-2 text-[#5d646b] hover:border-[#a8323e] hover:text-[#1e242b]"
              aria-label="Close World Map"
            >
              <IconClose />
            </button>
          </div>
        </div>

        <div className="jeetu-scroll overflow-y-auto p-5 sm:p-6">
          <div className="relative overflow-hidden border border-[#b8893a]/60 bg-[#dfe9d4]">
            <svg viewBox={activeViewBox} className="block h-auto w-full select-none">
              <defs>
                <pattern id="mapGrid" width="16" height="16" patternUnits="userSpaceOnUse">
                  <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#809270" strokeWidth="0.22" opacity="0.32" />
                </pattern>
              </defs>
              <rect x="-320" y="-280" width="520" height="440" fill="#d9e4cc" />
              <rect x="-320" y="-280" width="520" height="440" fill="url(#mapGrid)" />

              {/* ==================== CONNECTING HIGHWAYS & OVERPASS BRIDGES ==================== */}
              {/* Route C: Sakura–Nusantara Connector Highway */}
              <rect x="-140" y="-118" width="38" height="12" fill="#4e545c" stroke="#d9a441" strokeWidth="0.55" />
              <line x1="-138" y1="-112" x2="-104" y2="-112" stroke="#faf6ee" strokeWidth="0.6" strokeDasharray="3 3" />
              <text x="-121" y="-121" textAnchor="middle" fontSize="3.4" fontWeight="700" fill="#243c2f">
                FRIENDSHIP HWY
              </text>

              {/* ==================== CITY 2: NUSANTARA HERITAGE CITY (NORTH) ==================== */}
              <g onClick={() => onJump('nusantara')} style={{ cursor: 'pointer' }}>
                <rect x="-110" y="-245" width="220" height="150" rx="3" fill="#c7d6b3" stroke="#7d6237" strokeWidth="1.0" />
                {/* 3 E-W Avenues + 5 N-S Streets */}
                {[-102, -152, -202].map((az) => (
                  <rect key={az} x="-110" y={az - 5} width="220" height="10" fill="#434850" />
                ))}
                {[-82, -34, 8, 54, 94].map((sx) => (
                  <rect key={sx} x={sx - 4.8} y="-208" width="9.6" height="112" fill="#434850" />
                ))}
                {/* 6 Themed City Blocks */}
                <rect x="-74" y="-144" width="34" height="34" rx="1.5" fill="#d9a47f" stroke="#3b352c" strokeWidth="0.6" />
                <text x="-57" y="-125" textAnchor="middle" fontSize="3.6" fontWeight="700" fill="#2b2016">Shophouse</text>
                <rect x="-26" y="-144" width="72" height="34" rx="1.5" fill="#e5d7b8" stroke="#3b352c" strokeWidth="0.6" />
                <text x="10" y="-125" textAnchor="middle" fontSize="4.2" fontWeight="700" fill="#3a2c18">Split Gate Plaza</text>
                <rect x="61" y="-144" width="26" height="34" rx="1.5" fill="#b4bac0" stroke="#3b352c" strokeWidth="0.6" />
                <text x="74" y="-125" textAnchor="middle" fontSize="3.4" fontWeight="700" fill="#1f252b">Transit</text>
                <rect x="-74" y="-194" width="34" height="34" rx="1.5" fill="#c7d0c0" stroke="#3b352c" strokeWidth="0.6" />
                <text x="-57" y="-175" textAnchor="middle" fontSize="3.6" fontWeight="700" fill="#233022">Civic Block</text>
                <rect x="-26" y="-194" width="72" height="34" rx="1.5" fill="#dfcfad" stroke="#7a5d29" strokeWidth="0.8" />
                <rect x="-22" y="-184" width="16" height="14" fill="#3b8da5" />
                <circle cx="8" cy="-177" r="4.5" fill="#c2933f" stroke="#2b241c" strokeWidth="0.6" />
                <text x="19" y="-175" textAnchor="start" fontSize="3.8" fontWeight="700" fill="#2e2414">Monas · Borobudur</text>
                <rect x="61" y="-194" width="26" height="34" rx="1.5" fill="#e0a972" stroke="#3b352c" strokeWidth="0.6" />
                <text x="74" y="-175" textAnchor="middle" fontSize="3.4" fontWeight="700" fill="#3a2410">Pasar</text>
                <text x="0" y="-228" textAnchor="middle" fontSize="6.5" fontWeight="700" letterSpacing="0.8" fill="#4f3b1f">
                  CITY 2 · NUSANTARA HERITAGE CITY
                </text>
                <text x="0" y="-216" textAnchor="middle" fontSize="3.5" fontWeight="600" fill="#3d5a35">
                  Rice Terraces & Volcano Backdrop
                </text>
              </g>

              {/* ==================== CITY 3: LITTLE TOKYO (WEST) ==================== */}
              <g onClick={() => onJump('little_tokyo')} style={{ cursor: 'pointer' }}>
                <rect x="-280" y="-135" width="144" height="200" rx="3" fill="#cfe0c4" stroke="#b93226" strokeWidth="1.0" />
                {/* E-W Avenues + N-S Streets */}
                {[30, -54, -112].map((az) => (
                  <rect key={az} x="-280" y={az - 5.5} width="144" height="11" fill="#4e545c" />
                ))}
                {[-256, -208, -164].map((sx) => (
                  <rect key={sx} x={sx - 5} y="-122" width="10" height="176" fill="#4e545c" />
                ))}
                {/* Shrine Precinct */}
                <rect x="-235" y="-102" width="54" height="36" rx="2" fill="#e4ddd0" stroke="#b93226" strokeWidth="0.8" />
                <text x="-208" y="-83" textAnchor="middle" fontSize="4.1" fontWeight="700" fill="#9c261c">Shinto Shrine</text>
                <circle cx="-246" cy="-84" r="6.8" fill="#3b8ea5" stroke="#858c85" strokeWidth="0.7" />
                {/* Sento & Apartments */}
                <rect x="-249" y="-44" width="35" height="38" rx="1.5" fill="#d0d4d8" stroke="#3c434a" strokeWidth="0.6" />
                <text x="-231" y="-23" textAnchor="middle" fontSize="3.4" fontWeight="700" fill="#242b33">Apartments</text>
                <rect x="-198" y="-44" width="26" height="38" rx="1.5" fill="#d9cbb8" stroke="#3c434a" strokeWidth="0.6" />
                <text x="-185" y="-23" textAnchor="middle" fontSize="3.4" fontWeight="700" fill="#2d261e">Sento</text>
                {/* Sakura Dori Shops + Yatai Alley */}
                <rect x="-250" y="13" width="80" height="9" rx="1" fill="#e8c8c0" stroke="#3c352f" strokeWidth="0.5" />
                <rect x="-250" y="42" width="80" height="14" rx="1" fill="#e4b0a2" stroke="#3c352f" strokeWidth="0.5" />
                <text x="-210" y="51" textAnchor="middle" fontSize="3.8" fontWeight="700" fill="#4f1c16">Yatai Alley</text>
                {/* Sakura blossom accent dots */}
                {[[-220, -68], [-196, -68], [-224, -98], [-192, -98], [-248, 2], [-170, 2]].map(([sx, sz], i) => (
                  <circle key={i} cx={sx} cy={sz} r="3.4" fill="#f5a9bc" opacity="0.88" />
                ))}
                <text x="-208" y="-122" textAnchor="middle" fontSize="6.0" fontWeight="700" letterSpacing="0.6" fill="#9c261c">
                  CITY 3 · LITTLE TOKYO
                </text>
              </g>

              {/* East Grand Railway Station */}
              <g onClick={() => onJump('station')} style={{ cursor: 'pointer' }}>
                <rect x="130" y="-26" width="22" height="52" rx="1.8" fill="#8b6232" stroke="#faf6ee" strokeWidth="0.8" />
                <line x1="143.2" y1="-60" x2="143.2" y2="55" stroke="#3a4046" strokeWidth="2.4" strokeDasharray="3 2" />
                <text x="141" y="3" textAnchor="middle" fontSize="3.2" fontWeight="700" fill="#faf6ee" transform="rotate(-90 141 3)">
                  SPACE STATION
                </text>
              </g>

              {/* Outer Monaco-Style Grand Prix Circuit */}
              {gpPointsStr && (
                <g onClick={() => onJump('grand_prix')} style={{ cursor: 'pointer' }}>
                  {/* Paved village-to-circuit access ramps */}
                  <rect x="-8.8" y="72" width="9.6" height="24" fill="#5e6167" stroke="#f5be2c" strokeWidth="0.45" />
                  <rect x="-101" y="26.2" width="47" height="9.6" fill="#5e6167" stroke="#f5be2c" strokeWidth="0.45" />
                  {/* Circuit asphalt outer curb + surface + center line */}
                  <polygon
                    points={gpPointsStr}
                    fill="none"
                    stroke="#a8323e"
                    strokeWidth="11.2"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={gpPointsStr}
                    fill="none"
                    stroke="#34383f"
                    strokeWidth="8.2"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={gpPointsStr}
                    fill="none"
                    stroke="#faf6ee"
                    strokeWidth="0.55"
                    strokeDasharray="3.2 3.2"
                    strokeLinejoin="round"
                    opacity="0.82"
                  />
                  {/* Start/Finish gantry tick at (0, 96) */}
                  <rect x="-1.2" y="90.8" width="2.4" height="10.4" fill="#faf6ee" stroke="#1e242b" strokeWidth="0.4" />
                  <line x1="0" y1="91" x2="0" y2="101" stroke="#a8323e" strokeWidth="0.9" strokeDasharray="1.3 1.3" />
                  {/* Grandstand silhouette */}
                  <rect x="-18" y="106" width="36" height="7" rx="1" fill="#8f2934" stroke="#faf6ee" strokeWidth="0.5" />
                  <text x="0" y="110.5" textAnchor="middle" fontSize="2.7" fontWeight="700" fill="#faf6ee" letterSpacing="0.4">
                    GRANDSTAND
                  </text>
                  <text x="0" y="119" textAnchor="middle" fontSize="3.4" fontWeight="700" letterSpacing="0.5" fill="#6b252d">
                    MARIGOLD GRAND PRIX CIRCUIT
                  </text>
                </g>
              )}

              {/* Outer cobble plazas & roads */}
              <rect x="-74" y="12" width="37" height="40" fill="#e1d3b4" stroke="#b8893a" strokeWidth="0.35" opacity="0.85" />
              <rect x="-36" y="24" width="74" height="12" fill="#d8cbb2" stroke="#8e7a5d" strokeWidth="0.4" />
              <rect x="38" y="12" width="39" height="40" fill="#e1d3b4" stroke="#b8893a" strokeWidth="0.35" opacity="0.85" />
              <rect x="-36" y="54" width="66" height="25" fill="#e7dbc0" stroke="#b8893a" strokeWidth="0.35" opacity="0.9" />

              {/* Turquoise Canal & Limestone Bridge */}
              <rect x="54" y="11" width="12" height="42" fill="#4aa3b5" stroke="#2c6f7e" strokeWidth="0.45" />
              <line x1="60" y1="14" x2="60" y2="50" stroke="#9be0ec" strokeWidth="0.35" strokeDasharray="2 3" opacity="0.7" />
              <rect x="52" y="26" width="16" height="8" rx="0.8" fill="#dfd5c2" stroke="#7a6d59" strokeWidth="0.5" />
              <text x="60" y="30.8" textAnchor="middle" fontSize="2.2" fontWeight="700" fill="#3a332b">Bridge</text>

              {/* Canal East Rowhouses */}
              {[18, 25, 32, 39, 46].map((hz, i) => (
                <rect
                  key={hz}
                  x="69.5"
                  y={hz - 3}
                  width="6.5"
                  height="5.8"
                  fill={['#d88278', '#7ba99c', '#dfb669', '#88a1be', '#c998b2'][i]}
                  stroke="#3b352c"
                  strokeWidth="0.35"
                />
              ))}

              {/* Sector Watermark Labels */}
              <text x="-56" y="9.5" textAnchor="middle" fontSize="2.6" fontWeight="700" letterSpacing="0.3" fill="#6b563c">WEST WINDMILL QUARTER</text>
              <text x="58" y="9.5" textAnchor="middle" fontSize="2.6" fontWeight="700" letterSpacing="0.3" fill="#2c6f7e">EAST CANAL PROMENADE</text>
              <text x="45.2" y="-23" textAnchor="middle" fontSize="2.5" fontWeight="700" letterSpacing="0.3" fill="#3f6b36">VINEYARD PARK</text>
              <text x="-3" y="81.6" textAnchor="middle" fontSize="2.6" fontWeight="700" letterSpacing="0.3" fill="#8d3048">FESTIVAL CAROUSEL SQUARE</text>
              <text x="2" y="31" textAnchor="middle" fontSize="2.6" fontWeight="700" letterSpacing="0.4" fill="#4f4335">MARIGOLD LANE</text>

              {/* Clickable Buildings & Sectors */}
              {MAP_LANDMARKS.map((lm) => {
                const isHere = zone?.id === lm.id;
                return (
                  <g
                    key={lm.id}
                    onClick={() => onJump(lm.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      x={lm.x - lm.w / 2}
                      y={lm.z - lm.h / 2}
                      width={lm.w}
                      height={lm.h}
                      rx={lm.rx}
                      fill={lm.fill}
                      stroke={isHere ? '#a8323e' : '#3d352d'}
                      strokeWidth={isHere ? 1.1 : 0.45}
                    />
                    <text
                      x={lm.x}
                      y={lm.z + 0.9}
                      textAnchor="middle"
                      fontSize={lm.w >= 20 ? '3.0' : '2.1'}
                      fontWeight="700"
                      fill={lm.id === 'lobby' || lm.id === 'courtyard' || lm.id === 'grand_square' ? '#251e18' : '#faf6ee'}
                    >
                      {lm.label}
                    </text>
                  </g>
                );
              })}

              {/* Golden Stamp Markers */}
              {GOLDEN_STAMPS.map((s) => {
                const got = stampSet.has(s.id);
                return (
                  <g
                    key={s.id}
                    transform={`translate(${s.x}, ${s.z})`}
                    onClick={() => onJump(s.zoneId)}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle r="3.1" fill={got ? '#2d6a4f' : '#a8323e'} stroke="#faf6ee" strokeWidth="0.7" />
                    {got ? (
                      <path d="M -1.3 0 L -0.4 1.0 L 1.4 -1.1" fill="none" stroke="#faf6ee" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" />
                    ) : (
                      <circle r="1.0" fill="#f5be38" />
                    )}
                  </g>
                );
              })}

              {/* Grand Prix Trophy Star Markers */}
              {gpStars.map((st) => (
                <g
                  key={st.id}
                  transform={`translate(${st.x}, ${st.z})`}
                  onClick={() => onJump('grand_prix')}
                  style={{ cursor: 'pointer' }}
                >
                  {st.collected ? (
                    <>
                      <circle r="3.4" fill="#2d6a4f" stroke="#faf6ee" strokeWidth="0.7" />
                      <path d="M -1.4 0 L -0.4 1.1 L 1.6 -1.2" fill="none" stroke="#faf6ee" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />
                    </>
                  ) : (
                    <polygon
                      points="0,-4.4 1.25,-1.45 4.4,-1.25 1.95,0.85 2.75,3.95 0,2.2 -2.75,3.95 -1.95,0.85 -4.4,-1.25 -1.25,-1.45"
                      fill="#f5be38"
                      stroke="#1e242b"
                      strokeWidth="0.55"
                    />
                  )}
                </g>
              ))}

              {/* Compass Rose */}
              <g transform="translate(-108, -56)">
                <circle r="6.2" fill="#faf6ee" stroke="#b8893a" strokeWidth="0.55" opacity="0.92" />
                <polygon points="0,-4.4 1.4,0 0,4.4 -1.4,0" fill="#a8323e" />
                <polygon points="-4.4,0 0,-1.2 4.4,0 0,1.2" fill="#b8893a" />
                <text x="0" y="-7.2" textAnchor="middle" fontSize="2.6" fontWeight="700" fill="#1e242b">N</text>
                <text x="0" y="9.2" textAnchor="middle" fontSize="2.2" fill="#5d646b">S</text>
                <text x="8.2" y="0.8" textAnchor="middle" fontSize="2.2" fill="#5d646b">E</text>
                <text x="-8.2" y="0.8" textAnchor="middle" fontSize="2.2" fill="#5d646b">W</text>
              </g>

              {/* Live Parked / Driven Supercars & Scooters */}
              {vehiclesList.map((veh) => {
                const vDeg = (-veh.yaw * 180) / Math.PI;
                const isCar = veh.kind === 'supercar';
                return (
                  <g key={veh.id} transform={`translate(${veh.x}, ${veh.z}) rotate(${vDeg})`}>
                    <rect
                      x={isCar ? -1.4 : -0.75}
                      y={isCar ? -2.4 : -1.3}
                      width={isCar ? 2.8 : 1.5}
                      height={isCar ? 4.8 : 2.6}
                      rx={isCar ? 0.6 : 0.7}
                      fill={veh.bodyColor}
                      stroke="#1e242b"
                      strokeWidth="0.45"
                    />
                    <rect
                      x={isCar ? -0.9 : -0.4}
                      y={isCar ? 0.2 : 0.2}
                      width={isCar ? 1.8 : 0.8}
                      height={isCar ? 0.9 : 0.55}
                      fill="#dbeafe"
                      opacity="0.85"
                    />
                  </g>
                );
              })}

              {/* Elevated Overpass Bridges drawn ON TOP of Grand Prix & Outer Tram Loop */}
              <rect x="39.5" y="-102" width="11" height="86" fill="#464a52" stroke="#d9a441" strokeWidth="0.8" />
              <rect x="-152" y="24.5" width="84" height="11" fill="#4e545c" stroke="#c8372b" strokeWidth="0.8" />

              {/* Open Crossing Gates on ALL 4 sides of the Grand Prix Circuit */}
              {(racing?.gpGates || []).map((gt) => {
                const horiz = gt.side === 'east' || gt.side === 'west';
                return (
                  <g key={gt.id} transform={`translate(${gt.x}, ${gt.z})`}>
                    <rect
                      x={horiz ? -6.5 : -4.2}
                      y={horiz ? -4.2 : -6.5}
                      width={horiz ? 13.0 : 8.4}
                      height={horiz ? 8.4 : 13.0}
                      fill="#f5be38"
                      stroke="#1e242b"
                      strokeWidth="0.55"
                      opacity="0.95"
                    />
                    <line
                      x1={horiz ? -5.0 : 0}
                      y1={horiz ? 0 : -5.0}
                      x2={horiz ? 5.0 : 0}
                      y2={horiz ? 0 : 5.0}
                      stroke="#faf6ee"
                      strokeWidth="1.2"
                      strokeDasharray="1.8 1.5"
                    />
                  </g>
                );
              })}

              {/* Dedicated Outer Perimeter Commuter Tram Loop */}
              {tramPointsStr && (
                <polygon
                  points={tramPointsStr}
                  fill="none"
                  stroke="#2d6a4f"
                  strokeWidth="2.0"
                  strokeDasharray="5.0 2.8"
                  strokeLinejoin="round"
                  opacity="0.95"
                />
              )}
              {(tram?.stops || []).map((st) => (
                <g key={st.id} transform={`translate(${st.x}, ${st.z})`}>
                  <rect x="-3.4" y="-3.4" width="6.8" height="6.8" rx="1.2" fill="#2d6a4f" stroke="#faf6ee" strokeWidth="0.8" />
                  <text y="1.1" textAnchor="middle" fontSize="3.2" fontWeight="700" fill="#faf6ee">T</text>
                </g>
              ))}
              {tram && Number.isFinite(tram.tramX) && (
                <circle cx={tram.tramX} cy={tram.tramZ} r="3.6" fill="#f5be38" stroke="#1e242b" strokeWidth="0.8" />
              )}

              {/* Live Moving Jeetu Pin + Direction Arrow */}
              <g transform={`translate(${px}, ${pz}) rotate(${arrowDeg})`}>
                <circle r="3.4" fill="#faf6ee" stroke="#1e242b" strokeWidth="0.8" />
                <polygon points="0,4.8 -2.1,-1.8 0,-0.5 2.1,-1.8" fill="#a8323e" stroke="#faf6ee" strokeWidth="0.4" />
              </g>
            </svg>
          </div>

          {/* Stamp Legend + Quick Travel */}
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="border border-[#b8893a]/40 bg-[#fffdf9] p-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a8323e]">
                  Golden Stamp Passport
                </p>
                <span className="text-xs font-semibold text-[#2d6a4f] tabular-nums">
                  {collectedStamps.length}/{GOLDEN_STAMPS.length}
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {GOLDEN_STAMPS.map((s) => {
                  const got = stampSet.has(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onJump(s.zoneId)}
                      className={`flex cursor-pointer items-center gap-2 border px-2.5 py-2 text-left text-xs transition ${
                        got
                          ? 'border-[#2d6a4f]/50 bg-[#eef6f1] text-[#1e3f30]'
                          : 'border-[#b8893a]/40 bg-[#faf6ee] text-[#1e242b] hover:border-[#a8323e]'
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[#faf6ee] ${
                          got ? 'bg-[#2d6a4f]' : 'bg-[#a8323e]'
                        }`}
                      >
                        {got ? <IconCheck /> : <span className="h-1.5 w-1.5 rounded-full bg-[#f5be38]" />}
                      </span>
                      <span className="truncate font-semibold">{s.title}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 text-[11px] text-[#5d646b]">
                {collectedStamps.length >= GOLDEN_STAMPS.length
                  ? 'All stamps collected — Birthday Tiara unlocked in Wardrobe!'
                  : 'Click any landmark or stamp on the map to visit it. Collect all 4 to unlock the Birthday Tiara.'}
              </p>
            </div>

            <div className="border border-[#b8893a]/40 bg-[#fffdf9] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a8323e]">
                Quick Visit Sectors
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[...QUICK_JUMP_SECTORS, ...extraJumpSectors].map((q) => {
                  const isHere = zone?.id === q.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => onJump(q.id)}
                      className={`cursor-pointer border px-2.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                        isHere
                          ? 'border-[#a8323e] bg-[#f7e7e8] text-[#a8323e]'
                          : 'border-[#b8893a]/40 bg-[#faf6ee] text-[#1e242b] hover:border-[#a8323e]'
                      }`}
                    >
                      {q.label}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5d646b]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full border border-[#1e242b] bg-[#a8323e]" />
                    Jeetu
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#2d6a4f]" />
                    Collected
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rotate-45 border border-[#1e242b] bg-[#f5be38]" />
                    Trophy Star
                  </span>
                </div>
                {onRaceNow && (
                  <button
                    type="button"
                    onClick={() => {
                      onRaceNow();
                      onClose();
                    }}
                    className="cursor-pointer border border-[#a8323e] bg-[#a8323e] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#faf6ee] shadow-sm transition hover:bg-[#8d2832]"
                  >
                    Race Supercars on Track
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function WardrobeModal({
  wardrobe,
  collectedStamps,
  racing = null,
  onToggleLivery,
  onChange,
  onClose,
}) {
  const gpQuestDone = Boolean(racing?.questComplete);
  const tiaraUnlocked = collectedStamps.length >= GOLDEN_STAMPS.length || gpQuestDone;
  const activePalette = wardrobe?.paletteId || 'berry';
  const activeHat = wardrobe?.hat || 'bow';
  const holdingGelato = Boolean(wardrobe?.holdingGelato);
  const liveryOn = Boolean(racing?.trackLiveryOn);

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#1e242b]/45 p-4">
      <div className="flex max-h-[88vh] w-full max-w-md flex-col border border-[#b8893a]/70 bg-[#faf6ee] text-[#1e242b] shadow-2xl">
        <div className="flex items-start justify-between border-b border-[#b8893a]/35 px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a8323e]">
              Jeetu’s Styling Drawer
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-bold">Wardrobe</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer border border-[#1e242b]/18 p-2 text-[#5d646b] hover:border-[#a8323e] hover:text-[#1e242b]"
            aria-label="Close Wardrobe"
          >
            <IconClose />
          </button>
        </div>

        <div className="jeetu-scroll space-y-5 overflow-y-auto p-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a8323e]">
              Coat & Scarf Colors
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2">
              {WARDROBE_PALETTES.map((p) => {
                const selected = activePalette === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onChange({ paletteId: p.id })}
                    className={`flex cursor-pointer items-center justify-between border px-3.5 py-2.5 text-left transition ${
                      selected
                        ? 'border-[#a8323e] bg-[#f7e7e8]'
                        : 'border-[#b8893a]/40 bg-[#fffdf9] hover:border-[#a8323e]'
                    }`}
                  >
                    <span className="text-xs font-semibold text-[#1e242b]">{p.label}</span>
                    <span className="flex items-center gap-1.5">
                      <span
                        className="inline-block h-4 w-6 border border-[#1e242b]/25"
                        style={{ backgroundColor: p.jacketColor }}
                      />
                      <span
                        className="inline-block h-4 w-4 border border-[#1e242b]/25"
                        style={{ backgroundColor: p.scarfColor }}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a8323e]">
              Headgear
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {WARDROBE_HATS.map((h) => {
                const locked = h.id === 'tiara' && !tiaraUnlocked;
                const selected = activeHat === h.id;
                return (
                  <button
                    key={h.id}
                    type="button"
                    disabled={locked}
                    onClick={() => onChange({ hat: h.id })}
                    className={`border px-3 py-2.5 text-left transition ${
                      locked
                        ? 'cursor-not-allowed border-[#1e242b]/15 bg-[#ece4d3] opacity-65'
                        : selected
                        ? 'cursor-pointer border-[#a8323e] bg-[#f7e7e8]'
                        : 'cursor-pointer border-[#b8893a]/40 bg-[#fffdf9] hover:border-[#a8323e]'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#1e242b]">{h.label}</p>
                    {h.id === 'tiara' && (
                      <p className="mt-0.5 text-[10px] text-[#5d646b]">
                        {tiaraUnlocked
                          ? gpQuestDone
                            ? 'Champion Crown Unlocked!'
                            : 'Unlocked!'
                          : `${collectedStamps.length}/4 stamps or GP Trophy`}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#b8893a]/30 pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a8323e]">
              Grand Prix Trophy & Track Livery
            </p>
            <button
              type="button"
              disabled={!gpQuestDone}
              onClick={() => onToggleLivery?.(!liveryOn)}
              className={`mt-2 flex w-full items-center justify-between border px-4 py-3 text-left transition ${
                !gpQuestDone
                  ? 'cursor-not-allowed border-[#1e242b]/15 bg-[#ece4d3] opacity-75'
                  : liveryOn
                  ? 'cursor-pointer border-[#b8893a] bg-[#f8eecf]'
                  : 'cursor-pointer border-[#b8893a]/45 bg-[#fffdf9] hover:border-[#a8323e]'
              }`}
            >
              <div>
                <p className="text-xs font-semibold text-[#1e242b]">
                  Gold-Stripe Champion Supercar Livery
                </p>
                <p className="mt-0.5 text-[11px] text-[#5d646b]">
                  {gpQuestDone
                    ? 'Trophy earned! Dress all 3 supercars in champion track finishes.'
                    : `${racing?.starsCollected ?? 0}/${racing?.starsTotal ?? 8} Trophy Stars · ${
                        racing?.bestLapMs ? 'Lap Complete' : 'Complete 1 timed lap'
                      }`}
                </p>
              </div>
              <span className="shrink-0 text-xs font-bold uppercase tracking-wider text-[#a8323e]">
                {!gpQuestDone ? 'Locked' : liveryOn ? 'Active' : 'Equip'}
              </span>
            </button>
          </div>

          <div className="border-t border-[#b8893a]/30 pt-4">
            <button
              type="button"
              onClick={() => onChange({ holdingGelato: !holdingGelato })}
              className={`flex w-full cursor-pointer items-center justify-between border px-4 py-3 text-left transition ${
                holdingGelato
                  ? 'border-[#a8323e] bg-[#f7e7e8]'
                  : 'border-[#b8893a]/40 bg-[#fffdf9] hover:border-[#a8323e]'
              }`}
            >
              <div>
                <p className="text-xs font-semibold text-[#1e242b]">
                  Strawberry-Pistachio Gelato Cone
                </p>
                <p className="mt-0.5 text-[11px] text-[#5d646b]">
                  Also served fresh at Harbor Gelato near the canal.
                </p>
              </div>
              <span className="shrink-0 text-xs font-bold uppercase tracking-wider text-[#a8323e]">
                {holdingGelato ? 'Holding' : 'Pick Up'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CarControllerOverlay({ vehicle, actions }) {
  const steerRef = useRef({ left: false, right: false });
  const [leftHeld, setLeftHeld] = useState(false);
  const [rightHeld, setRightHeld] = useState(false);
  const [gasHeld, setGasHeld] = useState(false);
  const [brakeHeld, setBrakeHeld] = useState(false);
  const [hbHeld, setHbHeld] = useState(false);
  const [boostHeld, setBoostHeld] = useState(false);

  useEffect(() => {
    return () => {
      actions.setDriveInput({ throttle: 0, brake: 0, steer: 0, handbrake: false });
      actions.setBoostHeld?.(false);
    };
  }, [actions]);

  const syncSteer = () => {
    const val = (steerRef.current.left ? 1 : 0) - (steerRef.current.right ? 1 : 0);
    actions.setDriveInput({ steer: val });
  };

  const bindBtn = (onDown, onUp) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch {}
      onDown();
    },
    onPointerUp: (e) => {
      e.preventDefault();
      onUp();
    },
    onPointerCancel: () => onUp(),
    onLostPointerCapture: () => onUp(),
  });

  const isCar = vehicle.kind === 'supercar';
  const r = 44;
  const startAng = Math.PI * 0.78;
  const sweep = Math.PI * 1.44;
  const pct = Math.min(1, Math.max(0, vehicle.rpmRatio || 0));
  const needleAng = startAng + sweep * pct;
  const nx = 56 + Math.cos(needleAng) * 34;
  const ny = 54 + Math.sin(needleAng) * 34;
  const arcPath = (fracA, fracB) => {
    const a1 = startAng + sweep * fracA;
    const a2 = startAng + sweep * fracB;
    const x1 = 56 + Math.cos(a1) * r;
    const y1 = 54 + Math.sin(a1) * r;
    const x2 = 56 + Math.cos(a2) * r;
    const y2 = 54 + Math.sin(a2) * r;
    const large = a2 - a1 > Math.PI ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
  };
  const wheelTurn = (leftHeld ? -38 : 0) + (rightHeld ? 38 : 0);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col gap-2 px-3 pb-3 sm:px-5 sm:pb-5">
      {/* Compact Top Control Strip (Horn · Cam · Vehicle Name · Exit) */}
      <div className="pointer-events-auto mx-auto flex flex-wrap items-center justify-center gap-1.5 border border-[#b8893a]/55 bg-[#1b1f25]/92 px-3 py-1.5 text-[#faf6ee] shadow-xl">
        <span
          className="inline-block h-3 w-3 shrink-0 border border-[#faf6ee]/40"
          style={{ backgroundColor: vehicle.bodyColor }}
        />
        <span className="font-display text-xs font-bold tracking-wide sm:text-sm">
          {vehicle.name}
        </span>
        <span className="hidden border border-[#faf6ee]/25 bg-[#f2f0e8] px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#17191c] sm:inline">
          {vehicle.plate}
        </span>
        <span className="mx-1 h-4 w-px bg-[#faf6ee]/20" />
        <button
          type="button"
          onClick={actions.honkVehicle}
          className="cursor-pointer whitespace-nowrap shrink-0 border border-[#faf6ee]/25 bg-[#2a3038] px-2.5 py-1 text-[11px] font-semibold tracking-wide text-[#faf6ee] transition hover:border-[#f2c12e] hover:text-[#f2c12e]"
        >
          Horn
        </button>
        <button
          type="button"
          onClick={actions.toggleVehicleCamera}
          className="cursor-pointer whitespace-nowrap shrink-0 border border-[#faf6ee]/25 bg-[#2a3038] px-2.5 py-1 text-[11px] font-semibold tracking-wide text-[#faf6ee] transition hover:border-[#f2c12e] hover:text-[#f2c12e]"
        >
          {vehicle.camMode === 'cockpit' ? 'Chase Cam' : 'Cockpit'}
        </button>
        <button
          type="button"
          onClick={actions.resetVehicleOnTrack}
          className="cursor-pointer whitespace-nowrap shrink-0 border border-[#faf6ee]/25 bg-[#2a3038] px-2.5 py-1 text-[11px] font-semibold tracking-wide text-[#faf6ee] transition hover:border-[#f2c12e] hover:text-[#f2c12e]"
          title="Reset car to nearest track center (R)"
        >
          Reset
        </button>
        <button
          type="button"
          onClick={actions.exitVehicle}
          className="cursor-pointer whitespace-nowrap shrink-0 border border-[#c9343e] bg-[#a8323e] px-2.5 py-1 text-[11px] font-semibold tracking-wide text-[#faf6ee] transition hover:bg-[#8d2833]"
        >
          Exit
        </button>
      </div>

      {/* Main Car / Scooter Touch Deck */}
      <div className="flex items-end justify-between gap-2">
        {/* LEFT: Tactile Steering Paddles + Live Rotating Mini Wheel */}
        <div className="pointer-events-auto flex items-center gap-2 touch-none select-none">
          <button
            type="button"
            aria-label="Steer Left"
            className={`flex h-16 w-16 cursor-pointer flex-col items-center justify-center border-2 transition sm:h-20 sm:w-20 ${
              leftHeld
                ? 'border-[#f2c12e] bg-[#2f3640] text-[#f2c12e]'
                : 'border-[#5a6270] bg-[#1a1e24]/92 text-[#f0ede4] hover:border-[#b8893a]'
            }`}
            {...bindBtn(
              () => {
                steerRef.current.left = true;
                setLeftHeld(true);
                syncSteer();
              },
              () => {
                steerRef.current.left = false;
                setLeftHeld(false);
                syncSteer();
              }
            )}
          >
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            <span className="text-[9px] font-bold uppercase tracking-widest opacity-75">Left</span>
          </button>

          <div
            className="hidden h-14 w-14 items-center justify-center rounded-full border-2 border-[#6a7280] bg-[#181c22]/90 sm:flex"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 48 48"
              className="h-11 w-11 transition-transform duration-75"
              style={{ transform: `rotate(${wheelTurn}deg)` }}
            >
              <circle cx="24" cy="24" r="18" fill="none" stroke="#cfd4dc" strokeWidth="3.5" />
              <rect x="21.5" y="4.5" width="5" height="4" fill={vehicle.bodyColor} />
              <line x1="6" y1="24" x2="42" y2="24" stroke="#8b93a0" strokeWidth="3" />
              <line x1="24" y1="24" x2="24" y2="41" stroke="#8b93a0" strokeWidth="3" />
              <circle cx="24" cy="24" r="5.5" fill="#252930" stroke="#b8893a" strokeWidth="1.5" />
            </svg>
          </div>

          <button
            type="button"
            aria-label="Steer Right"
            className={`flex h-16 w-16 cursor-pointer flex-col items-center justify-center border-2 transition sm:h-20 sm:w-20 ${
              rightHeld
                ? 'border-[#f2c12e] bg-[#2f3640] text-[#f2c12e]'
                : 'border-[#5a6270] bg-[#1a1e24]/92 text-[#f0ede4] hover:border-[#b8893a]'
            }`}
            {...bindBtn(
              () => {
                steerRef.current.right = true;
                setRightHeld(true);
                syncSteer();
              },
              () => {
                steerRef.current.right = false;
                setRightHeld(false);
                syncSteer();
              }
            )}
          >
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
            <span className="text-[9px] font-bold uppercase tracking-widest opacity-75">Right</span>
          </button>
        </div>

        {/* CENTER: Realistic Analog Tachometer & Digital Speedometer */}
        <div className="pointer-events-none hidden flex-col items-center border border-[#b8893a]/50 bg-[#14171c]/92 px-3 py-1.5 text-[#faf6ee] shadow-2xl md:flex">
          <div className="relative flex h-[74px] w-[112px] items-center justify-center">
            <svg viewBox="0 0 112 92" className="h-full w-full">
              <path d={arcPath(0, 1)} fill="none" stroke="#303640" strokeWidth="7" strokeLinecap="round" />
              <path d={arcPath(0.78, 1)} fill="none" stroke="#c92a2a" strokeWidth="7" strokeLinecap="round" />
              <path d={arcPath(0, pct)} fill="none" stroke={pct > 0.78 ? '#ef4444' : '#f2c12e'} strokeWidth="7" strokeLinecap="round" />
              <line x1="56" y1="54" x2={nx} y2={ny} stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="56" cy="54" r="4" fill="#b8893a" />
            </svg>
            <div className="absolute bottom-1 flex flex-col items-center leading-none">
              <span className="font-mono text-xl font-bold tabular-nums text-[#faf6ee]">
                {vehicle.speedKmh}
              </span>
              <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#9aa3b2]">
                km/h · {vehicle.gear}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT: Mobile Speed Readout + Realistic Car Pedals (Brake, Handbrake, Gas) */}
        <div className="pointer-events-auto flex items-end gap-2 touch-none select-none">
          <div className="flex flex-col items-center border border-[#b8893a]/50 bg-[#14171c]/92 px-2.5 py-1.5 text-[#faf6ee] md:hidden">
            <span className="font-mono text-lg font-bold leading-none tabular-nums">
              {vehicle.speedKmh}
            </span>
            <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-widest text-[#9aa3b2]">
              {vehicle.gear} · km/h
            </span>
          </div>

          {/* Unlimited Turbo Speed Boost Button (Shift key also activates!) */}
          <button
            type="button"
            aria-label="Unlimited Speed Boost"
            className={`flex h-16 w-14 cursor-pointer flex-col items-center justify-center border-2 text-[10px] font-bold uppercase tracking-wider transition sm:h-20 sm:w-16 ${
              boostHeld || vehicle.boosting
                ? 'border-[#f5be38] bg-[#b87314] text-[#fff8e0]'
                : 'border-[#c48d28] bg-[#2c2214] text-[#f5d27a] hover:border-[#f5be38]'
            }`}
            {...bindBtn(
              () => {
                setBoostHeld(true);
                actions.setBoostHeld?.(true);
              },
              () => {
                setBoostHeld(false);
                actions.setBoostHeld?.(false);
              }
            )}
          >
            <span className="text-sm font-black leading-none">»</span>
            <span className="mt-1 text-[9px] font-bold tracking-wider">Boost</span>
            <span className="text-[7px] opacity-80">Shift</span>
          </button>

          {/* Drift / Handbrake Button */}
          <button
            type="button"
            aria-label="Handbrake"
            className={`flex h-12 w-11 cursor-pointer flex-col items-center justify-center border-2 text-[10px] font-bold uppercase tracking-wider transition sm:h-14 sm:w-12 ${
              hbHeld
                ? 'border-[#f59e0b] bg-[#78350f] text-[#fef3c7]'
                : 'border-[#5a6270] bg-[#1a1e24]/92 text-[#cbd5e1]'
            }`}
            {...bindBtn(
              () => {
                setHbHeld(true);
                actions.setDriveInput({ handbrake: true });
              },
              () => {
                setHbHeld(false);
                actions.setDriveInput({ handbrake: false });
              }
            )}
          >
            <span>P</span>
            <span className="text-[7px] opacity-80">Drift</span>
          </button>

          {/* Brake / Reverse Pedal */}
          <button
            type="button"
            aria-label="Brake or Reverse"
            className={`flex h-16 w-14 cursor-pointer flex-col items-center justify-between border-2 p-1.5 transition sm:h-20 sm:w-16 ${
              brakeHeld || vehicle.braking
                ? 'border-[#ef4444] bg-[#5c181d] text-[#fecaca]'
                : 'border-[#646d7a] bg-[#22272e]/95 text-[#f0ede4]'
            }`}
            {...bindBtn(
              () => {
                setBrakeHeld(true);
                actions.setDriveInput({ brake: 1 });
              },
              () => {
                setBrakeHeld(false);
                actions.setDriveInput({ brake: 0 });
              }
            )}
          >
            <div className="flex w-full justify-between px-0.5">
              <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
              <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
            </div>
            <div className="flex w-full flex-col gap-1 px-1">
              <span className="h-0.5 w-full bg-current opacity-55" />
              <span className="h-0.5 w-full bg-current opacity-55" />
              <span className="h-0.5 w-full bg-current opacity-55" />
            </div>
            <span className="text-[8px] font-bold uppercase tracking-wider">
              {isCar ? 'Brake' : 'Slow'}
            </span>
          </button>

          {/* Gas / Throttle Pedal */}
          <button
            type="button"
            aria-label="Accelerate"
            className={`flex h-20 w-14 cursor-pointer flex-col items-center justify-between border-2 p-1.5 transition sm:h-24 sm:w-16 ${
              gasHeld
                ? 'border-[#22c55e] bg-[#194a2d] text-[#dcfce7]'
                : 'border-[#94a3b8] bg-[#cfd4dc]/95 text-[#1a1e24]'
            }`}
            {...bindBtn(
              () => {
                setGasHeld(true);
                actions.setDriveInput({ throttle: 1 });
              },
              () => {
                setGasHeld(false);
                actions.setDriveInput({ throttle: 0 });
              }
            )}
          >
            <span className={`h-1.5 w-full ${gasHeld ? 'bg-[#4ade80]' : 'bg-[#22a055]'}`} />
            <div className="flex w-full flex-col gap-1.5 px-1">
              <span className="h-0.5 w-full bg-current opacity-55" />
              <span className="h-0.5 w-full bg-current opacity-55" />
              <span className="h-0.5 w-full bg-current opacity-55" />
              <span className="h-0.5 w-full bg-current opacity-55" />
            </div>
            <span className="text-[9px] font-bold uppercase tracking-wider">
              {isCar ? 'Gas' : 'Go'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

function RangeStoryCardModal({ armory, actions, onClose }) {
  const defaultW = armory?.prizeWeaponId || 'machine_gun';
  const [selectedId, setSelectedId] = useState(defaultW);
  const [cardUrl, setCardUrl] = useState('');
  const [rendering, setRendering] = useState(true);
  const [errMsg, setErrMsg] = useState('');

  const activeWeapon =
    RANGE_CARD_WEAPONS.find((w) => w.id === selectedId) || RANGE_CARD_WEAPONS[0];
  const balloonsPopped = armory?.balloonsPopped ?? 0;
  const shotsFired = armory?.shotsFired ?? 0;
  const accuracyPct = armory?.accuracyPct ?? 100;
  const tier = armory?.tier || null;
  const outfitLabel = armory?.outfitLabel || 'Berry Coat';

  useEffect(() => {
    let cancelled = false;
    setRendering(true);
    setErrMsg('');
    const raf = requestAnimationFrame(async () => {
      try {
        const portraitDataUrl = actions.captureRangePortraitDataUrl(activeWeapon.id);
        const dateLabel = new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
        const pngUrl = await generateRangeStoryCardPng({
          portraitDataUrl,
          weaponName: activeWeapon.name,
          balloonsPopped,
          shotsFired,
          accuracyPct,
          tier,
          outfitLabel,
          dateLabel,
        });
        if (!cancelled) {
          setCardUrl(pngUrl);
          setRendering(false);
        }
      } catch {
        if (!cancelled) {
          setErrMsg('Could not render card preview. Try switching weapons or reopening.');
          setRendering(false);
        }
      }
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [
    activeWeapon.id,
    activeWeapon.name,
    actions,
    balloonsPopped,
    shotsFired,
    accuracyPct,
    tier,
    outfitLabel,
  ]);

  const handleDownload = () => {
    if (!cardUrl) return;
    downloadDataUrl(cardUrl, `jeetu-range-story-${balloonsPopped}.png`);
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#1e242b]/45 p-3 sm:p-6">
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden border border-[#b8893a]/75 bg-[#faf6ee] text-[#1e242b] shadow-2xl md:flex-row">
        {/* Left: Crisp 9:16 Story Preview */}
        <div className="flex flex-1 items-center justify-center border-b border-[#b8893a]/30 bg-[#f2e8d7] p-4 md:border-b-0 md:border-r">
          <div className="relative flex aspect-[9/16] max-h-[60vh] w-full max-w-[330px] items-center justify-center overflow-hidden border-2 border-[#b8893a]/70 bg-[#fffaf1] shadow-lg md:max-h-[76vh]">
            {cardUrl ? (
              <img
                src={cardUrl}
                alt={`Jeetu holding ${activeWeapon.name} — 9:16 story card`}
                className={`h-full w-full object-cover transition-opacity ${rendering ? 'opacity-50' : 'opacity-100'}`}
              />
            ) : (
              <p className="px-6 text-center text-xs font-semibold uppercase tracking-[0.18em] text-[#7a6851]">
                {errMsg || 'Capturing 3D Portrait…'}
              </p>
            )}
            {rendering && cardUrl && (
              <span className="absolute bottom-3 left-1/2 -translate-x-1/2 border border-[#b8893a]/70 bg-[#faf6ee] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#8d5d16] shadow-sm">
                Updating…
              </span>
            )}
          </div>
        </div>

        {/* Right: Controls, Milestones & Download */}
        <div className="flex w-full flex-col justify-between gap-4 overflow-y-auto p-5 md:w-[360px]">
          <div className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2 border-b border-[#b8893a]/30 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#a8323e]">
                  Marigold Range Club · 1080 × 1920
                </p>
                <h2 className="mt-0.5 font-display text-2xl font-bold leading-tight text-[#1e242b]">
                  9:16 Story Card
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer border border-[#b8893a]/50 bg-[#faf6ee] p-1.5 text-[#1e242b] transition hover:border-[#a8323e] hover:text-[#a8323e]"
                aria-label="Close Story Card"
              >
                <IconClose />
              </button>
            </div>

            {/* Active Prize Summary */}
            <div className="border border-[#b8893a]/45 bg-[#f5ede0] px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7a6851]">
                  Current Prize
                </span>
                <span
                  className="border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                  style={{
                    borderColor: tier?.accent || '#a8323e',
                    backgroundColor: tier?.badgeBg || '#faf6ee',
                    color: tier?.textDark || '#5d646b',
                  }}
                >
                  {tier ? tier.label : 'Challenger'}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                <div className="border border-[#b8893a]/30 bg-[#faf6ee] py-1.5">
                  <p className="font-mono text-base font-bold tabular-nums text-[#a8323e]">
                    {balloonsPopped}
                  </p>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-[#5d646b]">
                    Hits
                  </p>
                </div>
                <div className="border border-[#b8893a]/30 bg-[#faf6ee] py-1.5">
                  <p className="font-mono text-base font-bold tabular-nums text-[#1e242b]">
                    {accuracyPct}%
                  </p>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-[#5d646b]">
                    Accuracy
                  </p>
                </div>
                <div className="border border-[#b8893a]/30 bg-[#faf6ee] py-1.5">
                  <p className="font-mono text-base font-bold tabular-nums text-[#1e242b]">
                    {shotsFired}
                  </p>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-[#5d646b]">
                    Shots
                  </p>
                </div>
              </div>
            </div>

            {/* Prize Milestones */}
            <div>
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#5d646b]">
                Prize Milestones
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {RANGE_MILESTONES.map((m) => {
                  const unlocked = balloonsPopped >= m.min;
                  return (
                    <div
                      key={m.id}
                      className="border px-2 py-1.5 text-center"
                      style={{
                        borderColor: unlocked ? m.accent : 'rgba(184,137,58,0.35)',
                        backgroundColor: unlocked ? m.badgeBg : '#faf6ee',
                        color: unlocked ? m.textDark : '#8c8378',
                      }}
                    >
                      <p className="text-[10px] font-bold uppercase tracking-wider">
                        {unlocked ? '★ ' : ''}{m.short}
                      </p>
                      <p className="font-mono text-[10px] font-semibold tabular-nums">
                        {m.min} hits
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Choose Pose Weapon */}
            <div>
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#5d646b]">
                Choose Jeetu’s Weapon
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {RANGE_CARD_WEAPONS.map((w) => {
                  const active = w.id === activeWeapon.id;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setSelectedId(w.id)}
                      className={`cursor-pointer border px-2.5 py-1.5 text-left text-[11px] font-semibold transition ${
                        active
                          ? 'border-[#a8323e] bg-[#a8323e] text-[#faf6ee]'
                          : 'border-[#b8893a]/45 bg-[#faf6ee] text-[#1e242b] hover:border-[#a8323e]'
                      }`}
                    >
                      {w.shortName}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-[#b8893a]/30 pt-3">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!cardUrl || rendering}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-[#a8323e] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#faf6ee] shadow-sm transition hover:bg-[#8d2833] disabled:cursor-not-allowed disabled:opacity-55"
            >
              <IconDownload />
              <span>Download 9:16 PNG (Insta Story)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full cursor-pointer border border-[#b8893a]/60 bg-[#faf6ee] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#1e242b] transition hover:border-[#a8323e] hover:text-[#a8323e]"
            >
              Back to Range
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MysteryHUD({ snapshot, actions }) {
  const [notebookTab, setNotebookTab] = useState('board');
  const [confirmReset, setConfirmReset] = useState(false);
  const [isTouch, setIsTouch] = useState(false);
  const [showPresentDrawer, setShowPresentDrawer] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showWardrobe, setShowWardrobe] = useState(false);
  const [showRangeCard, setShowRangeCard] = useState(false);
  const [boothCaption, setBoothCaption] = useState(PHOTO_CAPTIONS[0]);
  const [wishDraft, setWishDraft] = useState('');

  useEffect(() => {
    const mq = window.matchMedia?.('(pointer: coarse)');
    const sync = () => setIsTouch(Boolean(mq?.matches || window.innerWidth < 768));
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.code === 'KeyM' && snapshot?.state === M_STATES.PLAYING && !snapshot?.photoMode) {
        setShowWardrobe(false);
        setShowRangeCard(false);
        setShowMap((prev) => !prev);
      } else if (e.code === 'Escape' && (showMap || showWardrobe || showRangeCard)) {
        setShowMap(false);
        setShowWardrobe(false);
        setShowRangeCard(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [snapshot?.state, snapshot?.photoMode, showMap, showWardrobe, showRangeCard]);

  if (!snapshot) return null;

  const {
    state,
    chapter,
    zone,
    hasSave,
    nearby,
    activeClue,
    activeDialogue,
    inspectedClues = [],
    talkedNpcs = [],
    flags = {},
    timelineEntries = [],
    envelopeOpened = false,
    puzzles = {},
    favors = {},
    deductionLinks = [],
    photoFrames = [],
    collectedStamps = [],
    wardrobe = { paletteId: 'berry', hat: 'bow', holdingGelato: false },
    playerPos = { x: 0, y: 0, z: 33.5, yaw: Math.PI },
    photoMode = false,
    carouselRide = false,
    carouselSpeed = 1,
    activeVehicle = null,
    vehiclesList = [],
    racing = null,
    armory = null,
    activeBook = null,
    wishAltarOpen = false,
    worldTreeWishes = [],
    cupcakesCollected = 0,
    worldMode = 'village',
    rideProgress = 0,
    rideCam = 'chase',
    asgardPreset = 'overview',
    asgardQuality = 'high',
    asgardIntroActive = false,
    asgardIntroShotLabel = '',
    reunionCardOpen = false,
    tram = null,
    sprinting = false,
    timeOfDay = 'day',
    activePostcard = null,
    postcards = [],
    toast,
    muted,
    settings = {
      quality: 'cinema',
      masterVol: 0.85,
      musicVol: 0.55,
      ambienceVol: 0.65,
      sfxVol: 0.78,
      mouseSens: 1.0,
      steerSens: 1.0,
      reducedMotion: false,
      subtitleSize: 'md',
    },
  } = snapshot;

  const inspectedSet = new Set(inspectedClues);
  const kitchenEvidenceCount = KITCHEN_CLUE_IDS.filter((id) => inspectedSet.has(id)).length;
  const canConfrontChef =
    chapter?.id === 'ch1' &&
    !flags.kitchenContradictionSolved &&
    talkedNpcs.includes('chef_rohan') &&
    kitchenEvidenceCount >= 2;

  const carriedLabel = favors.hasEspresso
    ? 'Carrying: Espresso Tin'
    : favors.hasApple
    ? 'Carrying: Orchard Apple'
    : null;

  const subtitleClass = SUBTITLE_SIZE_CLASS[settings.subtitleSize] || SUBTITLE_SIZE_CLASS.md;
  const rootMotionClass = settings.reducedMotion ? 'reduced-motion' : '';

  const btnGhost =
    'inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 border border-[#b8893a]/45 bg-[#faf6ee]/95 px-3 py-1.5 text-xs font-semibold tracking-wide text-[#1e242b] transition hover:border-[#a8323e] hover:text-[#a8323e]';
  const btnPrimary =
    'inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap shrink-0 bg-[#a8323e] px-5 py-2.5 text-sm font-semibold text-[#faf6ee] transition hover:bg-[#8d2833]';
  const btnSecondary =
    'inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap shrink-0 border border-[#b8893a]/60 bg-[#faf6ee]/95 px-4 py-2.5 text-sm font-semibold text-[#1e242b] transition hover:border-[#a8323e] hover:text-[#a8323e]';

  // ---------------- TITLE (Wax-Sealed Gift Invitation Envelope) ----------------
  if (state === M_STATES.TITLE) {
    return (
      <div className={`pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 ${rootMotionClass}`}>
        <div className="relative flex items-start justify-between">
          <p className="border border-[#b8893a]/45 bg-[#faf6ee]/92 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a8323e]">
            The Marigold Hotel · Sunlit Morning
          </p>
          <button
            type="button"
            onClick={() => actions.setState(M_STATES.SETTINGS)}
            className={`pointer-events-auto ${btnGhost}`}
          >
            <IconSettings />
            <span>Settings</span>
          </button>
        </div>

        {!envelopeOpened ? (
          <div className="pointer-events-auto relative mx-auto my-auto w-full max-w-md animate-pop-in">
            <div className="relative border border-[#b8893a]/65 bg-[#faf6ee]/96 p-7 text-center shadow-2xl sm:p-9">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5d646b]">
                For Jeetu · Personal Delivery
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold text-[#1e242b] sm:text-4xl">
                A Sealed Birthday Invitation
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-[#5d646b]">
                Hand-delivered outside the Marigold Hotel. Break the wax seal to open your case file.
              </p>
              <div className="my-6 flex justify-center">
                <button
                  type="button"
                  onClick={actions.breakWaxSeal}
                  className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-full border-2 border-[#f3ece0] bg-[#a8323e] font-display text-3xl font-bold text-[#faf6ee] shadow-lg transition hover:scale-105 hover:bg-[#8d2833]"
                  aria-label="Break wax seal and open invitation"
                >
                  J
                </button>
              </div>
              <button type="button" onClick={actions.breakWaxSeal} className={btnPrimary}>
                Break Seal & Open
              </button>
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto relative flex flex-col gap-5 sm:max-w-xl">
            <div className="animate-pop-in border border-[#b8893a]/55 bg-[#faf6ee]/95 p-6 shadow-2xl sm:p-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#a8323e]">
                A Daylight Mystery Birthday Adventure
              </p>
              <h1 className="mt-2 font-display text-4xl font-bold leading-tight text-[#1e242b] sm:text-5xl">
                The Birthday Case
              </h1>
              <p className="mt-1 font-display text-xl italic text-[#a8323e] sm:text-2xl">
                Jeetu’s Last Clue
              </p>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#5d646b]">
                Assemble torn receipts, crack the chiller keypad, tie crimson strings on your deduction board, visit the Courtyard Photo Booth, and discover what Jaiuu planned on the sunny rooftop.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button type="button" onClick={actions.startNewGame} className={btnPrimary}>
                  Begin Investigation
                </button>
                {hasSave && (
                  <button type="button" onClick={actions.continueGame} className={btnSecondary}>
                    Continue Case
                  </button>
                )}
              </div>
              <p className="mt-4 text-[11px] tracking-wide text-[#5d646b]">
                WASD move · Drag to look · E interact · N board · Shift Sprint / Unlimited Boost
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`pointer-events-none fixed inset-0 z-20 ${rootMotionClass}`}>
      {/* ---------------- PHOTO MODE CLEAN VIEWFINDER ---------------- */}
      {photoMode && state === M_STATES.PLAYING ? (
        <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-5 sm:p-7">
          <div className="flex justify-between">
            <span className="h-7 w-7 border-l-2 border-t-2 border-[#faf6ee]/80" />
            <span className="h-7 w-7 border-r-2 border-t-2 border-[#faf6ee]/80" />
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex justify-between">
              <span className="h-7 w-7 border-b-2 border-l-2 border-[#faf6ee]/80" />
              <span className="h-7 w-7 border-b-2 border-r-2 border-[#faf6ee]/80" />
            </div>
            <div className="pointer-events-auto mx-auto flex flex-wrap items-center justify-center gap-2.5 border border-[#b8893a]/65 bg-[#faf6ee]/95 px-4 py-2.5 shadow-xl">
              <button
                type="button"
                onClick={actions.capturePhotoModePng}
                className={btnPrimary}
              >
                <IconDownload />
                <span>Save PNG</span>
              </button>
              <button
                type="button"
                onClick={() => actions.setPhotoMode(false)}
                className={btnGhost}
              >
                <IconClose />
                <span>Exit Photo Mode</span>
              </button>
              <span className="hidden text-[11px] text-[#5d646b] sm:inline">
                Drag to frame · Scroll to zoom · Esc to exit
              </span>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* ---------------- TOP HUD BAR ---------------- */}
          {(state === M_STATES.PLAYING ||
            state === M_STATES.INSPECT ||
            state === M_STATES.DIALOGUE) && (
            <header className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
              <div className="max-w-md border border-[#b8893a]/45 bg-[#faf6ee]/95 px-4 py-2.5 shadow-sm">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a8323e]">
                  <span>{chapter?.label}</span>
                </div>
                <p className="mt-1 text-xs leading-snug text-[#1e242b] sm:text-[13px]">
                  {chapter?.objective}
                </p>
                <p className="mt-1 text-[11px] text-[#5d646b] tabular-nums">
                  {zone?.name} · {inspectedClues.length}/{ALL_CLUES.length} clues · {collectedStamps.length}/{GOLDEN_STAMPS.length} stamps
                  {cupcakesCollected > 0 ? ` · ${cupcakesCollected} cupcakes` : ''}
                  {armory?.balloonsPopped > 0 ? ` · ${armory.balloonsPopped} balloons` : ''}
                  {carriedLabel ? ` · ${carriedLabel}` : ''}
                </p>
              </div>

              <nav className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
                {!activeVehicle && worldMode === 'village' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMap(false);
                        setShowWardrobe(false);
                        setShowRangeCard(false);
                        actions.spawnSupercarAtTrack();
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border border-[#a8323e] bg-[#a8323e] px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#faf6ee] shadow-sm transition hover:bg-[#8c2832]"
                      aria-label="Race Supercars on Track"
                    >
                      <span>Race</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMap(false);
                        setShowWardrobe(false);
                        setShowRangeCard(false);
                        actions.jumpToRoom('station');
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border border-[#b8893a] bg-[#2a3340] px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#f7efe0] shadow-sm transition hover:bg-[#1e242b]"
                      aria-label="Go to Grand Railway Station"
                    >
                      <span>Station</span>
                    </button>
                  </>
                )}
                {worldMode === 'planet_roam' && (
                  <button
                    type="button"
                    onClick={actions.returnFromPlanet}
                    className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border border-[#b8893a] bg-[#2a3340] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#f7efe0] shadow-sm transition hover:bg-[#1e242b]"
                  >
                    <span>Return to Village</span>
                  </button>
                )}
                {!activeVehicle && armory?.unlockedCard && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowMap(false);
                      setShowWardrobe(false);
                      actions.setFiringHeld(false);
                      setShowRangeCard(true);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border border-[#a37218] bg-[#fff4cf] px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#5a3d06] shadow-sm transition hover:border-[#a8323e] hover:text-[#a8323e]"
                    aria-label="Open 9:16 Range Story Card"
                  >
                    <IconCamera />
                    <span className="hidden sm:inline">Story Card</span>
                  </button>
                )}
                {worldMode === 'village' && !activeVehicle && (
                  <div className="hidden items-center gap-0.5 border border-[#b8893a]/45 bg-[#faf6ee]/95 p-0.5 shadow-sm lg:flex" role="group" aria-label="Time of Day">
                    {['day', 'sunset', 'night'].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => actions.setTimeOfDay?.(mode)}
                        className={`cursor-pointer px-2 py-1 text-[10px] font-bold uppercase tracking-wider transition ${
                          timeOfDay === mode
                            ? 'bg-[#a8323e] text-[#faf6ee]'
                            : 'text-[#4f483e] hover:bg-[#efe6d5]'
                        }`}
                      >
                        {mode === 'day' ? 'Day' : mode === 'sunset' ? 'Sunset' : 'Night'}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowMap(false);
                    setShowWardrobe(false);
                    actions.openGarden?.();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border border-[#b86d82]/75 bg-[#fff2f6] px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#7d2440] shadow-sm transition hover:border-[#a8323e] hover:bg-[#ffe1ea]"
                  aria-label="Enter Her Garden"
                  title="Her Garden · Secret Bloom Valley"
                >
                  <Flower2 className="h-3.5 w-3.5 text-[#b83b62]" />
                  <span className="hidden sm:inline">Her Garden</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowWardrobe(false);
                    setShowMap(true);
                  }}
                  className={btnGhost}
                  aria-label="Open Village Map"
                >
                  <IconCompass />
                  <span className="hidden md:inline">Map</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMap(false);
                    setShowWardrobe(true);
                  }}
                  className={btnGhost}
                  aria-label="Open Wardrobe"
                >
                  <IconShirt />
                  <span className="hidden md:inline">Wardrobe</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMap(false);
                    setShowWardrobe(false);
                    actions.setPhotoMode(true);
                  }}
                  className={btnGhost}
                  aria-label="Enter Photo Mode"
                >
                  <IconCamera />
                  <span className="hidden md:inline">Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => actions.setState(M_STATES.NOTEBOOK)}
                  className={`${btnGhost} ${canConfrontChef ? 'border-[#a8323e] text-[#a8323e]' : ''}`}
                >
                  <IconBook />
                  <span>Board</span>
                  {deductionLinks.length > 0 && (
                    <span className="ml-0.5 text-[10px] font-bold text-[#a8323e] tabular-nums">
                      {deductionLinks.length}/4
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => actions.setState(M_STATES.ROOMS)}
                  className={btnGhost}
                >
                  <IconMap />
                  <span className="hidden sm:inline">Rooms</span>
                </button>
                <button
                  type="button"
                  onClick={actions.toggleMute}
                  className={btnGhost}
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                >
                  <IconVolume muted={muted} />
                  <span className="hidden lg:inline">{muted ? 'Muted' : 'Sound'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => actions.setState(M_STATES.SETTINGS)}
                  className={btnGhost}
                  aria-label="Settings"
                >
                  <IconSettings />
                </button>
              </nav>
            </header>
          )}

          {/* ---------------- GRAND PRIX RACING STRIP + 5-LIGHT START + CORNER MINIMAP ---------------- */}
          {state === M_STATES.PLAYING && !showMap && !showWardrobe && !photoMode && (racing?.onTrack || activeVehicle) && (() => {
            const medal = getLapMedal(racing?.bestLapMs);
            const deltaMs = racing?.sectorDeltaMs;
            const cd = racing?.countdown || 0;
            const gpPts = Array.isArray(racing?.gpLoopPoints) && racing.gpLoopPoints.length > 2
              ? racing.gpLoopPoints.map(([gx, gz]) => `${gx.toFixed(1)},${gz.toFixed(1)}`).join(' ')
              : '';
            const pDeg = (-(playerPos?.yaw ?? 0) * 180) / Math.PI;
            return (
              <>
                {racing?.onTrack && (
                  <div className="pointer-events-none flex flex-col items-center gap-2 px-4">
                    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border border-[#b8893a]/70 bg-[#faf6ee]/95 px-4 py-1.5 text-[#1e242b] shadow-md">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a8323e]">
                          Lap
                        </span>
                        <span className="font-mono text-sm font-bold tabular-nums">
                          {racing.lapRunning ? formatLapMs(racing.currentLapMs) : 'READY'}
                        </span>
                        {Number.isFinite(deltaMs) && (
                          <span
                            className={`border px-1 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                              deltaMs <= 0
                                ? 'border-[#2d6a4f] bg-[#e6f4ec] text-[#1e5a3e]'
                                : 'border-[#a8323e] bg-[#fae8e9] text-[#8d2430]'
                            }`}
                          >
                            {deltaMs <= 0 ? '-' : '+'}{(Math.abs(deltaMs) / 1000).toFixed(2)}s
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline gap-1.5 border-l border-[#b8893a]/35 pl-3">
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#5d646b]">
                          Best
                        </span>
                        <span className="font-mono text-xs font-semibold tabular-nums">
                          {formatLapMs(racing.bestLapMs)}
                        </span>
                        {medal && (
                          <span className={`border px-1.5 py-0.5 text-[9px] font-bold tracking-wider ${medal.color}`}>
                            {medal.label}
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline gap-1.5 border-l border-[#b8893a]/35 pl-3">
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#5d646b]">
                          Sectors
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums">
                          {racing.lapRunning ? `${Math.min(3, racing.nextCheckpoint)}/3` : '0/3'}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-1.5 border-l border-[#b8893a]/35 pl-3">
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8c6112]">
                          Stars
                        </span>
                        <span className="font-mono text-xs font-bold text-[#8c6112] tabular-nums">
                          {racing.starsCollected}/{racing.starsTotal}
                        </span>
                      </div>
                      {racing.ghostActive && (
                        <span className="border border-[#c49746] bg-[#fff5d6] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#7c580f]">
                          Ghost
                        </span>
                      )}
                      {racing.boosting && (
                        <span className="border border-[#a8323e] bg-[#a8323e] px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#faf6ee]">
                          TURBO
                        </span>
                      )}
                      {racing.questComplete && (
                        <span className="border border-[#b8893a] bg-[#f8e7b6] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#6e4b0c]">
                          GP Trophy
                        </span>
                      )}
                    </div>

                    {/* 5-Light Start Countdown Pod */}
                    {cd !== 0 && (
                      <div className="flex items-center gap-2 border border-[#1e242b]/80 bg-[#1a1e24] px-4 py-2 shadow-xl">
                        {[0, 1, 2, 3, 4].map((i) => {
                          const onGreen = cd === -1;
                          const onRed = cd > 0 && i < cd;
                          return (
                            <span
                              key={i}
                              className={`h-5 w-5 rounded-full border ${
                                onGreen
                                  ? 'border-[#8ef0a8] bg-[#28b852]'
                                  : onRed
                                  ? 'border-[#ff9aa0] bg-[#e8242e]'
                                  : 'border-[#3a3f47] bg-[#2b1417]'
                              }`}
                            />
                          );
                        })}
                        <span className="ml-1 font-mono text-xs font-bold uppercase tracking-widest text-[#faf6ee]">
                          {cd === -1 ? 'GO!' : 'LIGHTS'}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Live Three-City Corner Minimap Radar (always visible while exploring!) */}
              </>
            );
          })()}

          {state === M_STATES.PLAYING && !showMap && !showWardrobe && !photoMode && worldMode === 'village' && (() => {
            const px = playerPos?.x ?? 0;
            const pz = playerPos?.z ?? 33;
            const pDeg = (-(playerPos?.yaw ?? 0) * 180) / Math.PI;
            const cityLabel =
              px < -134
                ? 'Little Tokyo'
                : pz < -88
                ? "Jaiuu's World"
                : px > 128
                ? 'Railway'
                : racing?.onTrack
                ? 'Grand Prix'
                : "Jeetu's World";
            const gpPts = Array.isArray(racing?.gpLoopPoints) && racing.gpLoopPoints.length > 2
              ? racing.gpLoopPoints.map(([gx, gz]) => `${gx.toFixed(1)},${gz.toFixed(1)}`).join(' ')
              : '';
            const trPts = Array.isArray(tram?.loopPoints) && tram.loopPoints.length > 2
              ? tram.loopPoints.map(([tx, tz]) => `${tx.toFixed(1)},${tz.toFixed(1)}`).join(' ')
              : '';
            const stamped = new Set(collectedStamps);
            const rSpanX = 240;
            const rSpanZ = 190;
            const vx = px - rSpanX * 0.5;
            const vz = pz - rSpanZ * 0.5;
            return (
              <button
                type="button"
                onClick={() => setShowMap(true)}
                aria-label="Open Three-City Atlas"
                className="pointer-events-auto fixed right-3 top-28 z-10 hidden w-44 cursor-pointer overflow-hidden border border-[#b8893a]/85 bg-[#efe3c8] text-left shadow-md transition hover:border-[#a8323e] sm:block"
              >
                <div className="flex items-center justify-between border-b border-[#b8893a]/40 bg-[#2a3340] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#faf6ee]">
                  <span>{cityLabel}</span>
                  <span className="text-[#f5be38]">M</span>
                </div>
                <svg viewBox={`${vx.toFixed(1)} ${vz.toFixed(1)} ${rSpanX} ${rSpanZ}`} className="block h-auto w-full bg-[#d9e4cc]">
                  {/* City 2 Nusantara, City 3 Little Tokyo, City 1 Marigold blocks */}
                  <rect x="-110" y="-245" width="220" height="150" rx="4" fill="#c7d6b3" stroke="#7d6237" strokeWidth="1.6" />
                  <rect x="-280" y="-135" width="144" height="200" rx="4" fill="#cfe0c4" stroke="#b93226" strokeWidth="1.6" />
                  <rect x="-74" y="-22" width="150" height="101" rx="3" fill="#e5d9be" stroke="#8e7a5d" strokeWidth="1.2" />
                  <rect x="54" y="11" width="12" height="42" fill="#4aa3b5" />
                  <rect x="130" y="-26" width="22" height="52" fill="#8b6232" />
                  {/* Overpass bridges */}
                  <rect x="39.5" y="-102" width="11" height="86" fill="#4b5058" stroke="#d9a441" strokeWidth="1.4" />
                  <rect x="-152" y="24.5" width="84" height="11" fill="#4b5058" stroke="#c8372b" strokeWidth="1.4" />
                  {/* Grand Prix loop */}
                  {gpPts && (
                    <polygon points={gpPts} fill="none" stroke="#34383f" strokeWidth="10" strokeLinejoin="round" />
                  )}
                  {/* 8 Open Crossing Gates */}
                  {(racing?.gpGates || []).map((gt) => (
                    <rect key={gt.id} x={gt.x - 4.5} y={gt.z - 4.5} width="9" height="9" fill="#f5be38" stroke="#1e242b" strokeWidth="1.0" />
                  ))}
                  {/* Outer Tram Loop */}
                  {trPts && (
                    <polygon points={trPts} fill="none" stroke="#2d6a4f" strokeWidth="2.8" strokeDasharray="6 4" strokeLinejoin="round" />
                  )}
                  {(tram?.stops || []).map((st) => (
                    <rect key={st.id} x={st.x - 3.8} y={st.z - 3.8} width="7.6" height="7.6" rx="1.4" fill="#2d6a4f" stroke="#faf6ee" strokeWidth="1.1" />
                  ))}
                  {tram && Number.isFinite(tram.tramX) && (
                    <circle cx={tram.tramX} cy={tram.tramZ} r="4.8" fill="#f5be38" stroke="#1e242b" strokeWidth="1.3" />
                  )}
                  {/* Uncollected Golden Stamps */}
                  {GOLDEN_STAMPS.map((s) =>
                    stamped.has(s.id) ? null : (
                      <circle key={s.id} cx={s.x} cy={s.z} r="4.2" fill="#a8323e" stroke="#faf6ee" strokeWidth="1.2" />
                    )
                  )}
                  {/* GP Rivals */}
                  {(racing?.rivals || []).map((rv) => (
                    <circle key={rv.id} cx={rv.x} cy={rv.z} r="4.2" fill={rv.color} stroke="#faf6ee" strokeWidth="1.0" />
                  ))}
                  {/* Live Player Arrow */}
                  <g transform={`translate(${px}, ${pz}) rotate(${pDeg})`}>
                    <polygon points="0,8.5 -5.2,-4.5 0,-1.5 5.2,-4.5" fill="#c82432" stroke="#faf6ee" strokeWidth="1.4" />
                  </g>
                </svg>
              </button>
            );
          })()}

          {/* ---------------- SCENIC POSTCARD VIEWPOINTS & TIME SWITCH ---------------- */}
          {state === M_STATES.PLAYING && !showMap && !showWardrobe && !photoMode && !activeVehicle && worldMode === 'village' && postcards.length > 0 && (
            <div className="pointer-events-auto fixed bottom-6 right-4 z-20 hidden flex-col items-end gap-1.5 sm:flex">
              {activePostcard && (
                <button
                  type="button"
                  onClick={() => actions.setPostcardView?.(null)}
                  className="cursor-pointer border border-[#a8323e] bg-[#a8323e] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#faf6ee] shadow-md transition hover:bg-[#8d2833]"
                >
                  Exit View · {activePostcard.label}
                </button>
              )}
              <div className="flex items-center gap-1 border border-[#b8893a]/55 bg-[#faf6ee]/95 p-1 shadow-md">
                <span className="px-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#6e6456]">
                  Views
                </span>
                {postcards.map((vp) => (
                  <button
                    key={vp.id}
                    type="button"
                    onClick={() => actions.setPostcardView?.(activePostcard?.id === vp.id ? null : vp.id)}
                    className={`cursor-pointer whitespace-nowrap px-2 py-1 text-[10px] font-bold transition ${
                      activePostcard?.id === vp.id
                        ? 'bg-[#2a3340] text-[#faf6ee]'
                        : 'text-[#1e242b] hover:bg-[#efe6d5]'
                    }`}
                  >
                    {vp.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ---------------- TOAST NOTIFICATION ---------------- */}
          {toast && state === M_STATES.PLAYING && (
            <div className="pointer-events-none fixed left-1/2 top-24 z-30 w-[min(92vw,30rem)] -translate-x-1/2 animate-pop-in border border-[#a8323e]/50 bg-[#faf6ee]/97 px-4 py-2.5 text-center text-xs font-semibold text-[#1e242b] shadow-lg sm:top-6">
              {toast}
            </div>
          )}

          {/* ---------------- VEHICLE CONTROLLER OR WALKING CONTROLS ---------------- */}
          {state === M_STATES.PLAYING && !showMap && !showWardrobe && (
            <>
              {activeVehicle ? (
                <CarControllerOverlay vehicle={activeVehicle} actions={actions} />
              ) : (
                <>
                  {(nearby || carouselRide) && (
                    <div className="pointer-events-auto fixed bottom-8 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2.5">
                      {nearby && (
                        <button
                          type="button"
                          onClick={actions.triggerInteract}
                          className="flex cursor-pointer items-center gap-3 whitespace-nowrap border border-[#a8323e]/65 bg-[#faf6ee]/97 px-5 py-2.5 text-sm font-semibold text-[#1e242b] shadow-xl transition hover:bg-[#f3ece0]"
                        >
                          <span className="inline-flex h-6 w-6 items-center justify-center bg-[#a8323e] text-xs font-bold text-[#faf6ee]">
                            E
                          </span>
                          <span>{nearby.label}</span>
                        </button>
                      )}
                      {carouselRide && (
                        <button
                          type="button"
                          onClick={actions.cycleCarouselSpeed}
                          className="cursor-pointer whitespace-nowrap border border-[#b8893a]/70 bg-[#faf6ee]/97 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#a8323e] shadow-xl transition hover:bg-[#f3ece0]"
                        >
                          Speed: {carouselSpeed > 1.5 ? 'Fast' : carouselSpeed < 0.7 ? 'Gentle' : 'Classic'}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Always-available Sprint Button while walking (pairs with Shift key!) */}
                  {!photoMode && (
                    <div className="pointer-events-auto fixed bottom-6 right-5 z-20 hidden sm:block">
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          actions.setSprintHeld?.(true);
                        }}
                        onPointerUp={() => actions.setSprintHeld?.(false)}
                        onPointerLeave={() => actions.setSprintHeld?.(false)}
                        onPointerCancel={() => actions.setSprintHeld?.(false)}
                        className={`cursor-pointer touch-none select-none border-2 px-4 py-2 text-xs font-bold uppercase tracking-wider shadow-lg transition ${
                          sprinting
                            ? 'border-[#f5be38] bg-[#a8323e] text-[#faf6ee]'
                            : 'border-[#b8893a] bg-[#faf6ee] text-[#1e242b] hover:border-[#a8323e]'
                        }`}
                      >
                        {sprinting ? 'Sprinting »' : 'Sprint (Shift)'}
                      </button>
                    </div>
                  )}

                  {isTouch && (
                    <div className="pointer-events-auto fixed inset-x-0 bottom-5 flex items-end justify-between px-5">
                      <Joystick360 onChange={actions.setJoystick} />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onPointerDown={(e) => {
                            e.preventDefault();
                            actions.setSprintHeld?.(true);
                          }}
                          onPointerUp={() => actions.setSprintHeld?.(false)}
                          onPointerLeave={() => actions.setSprintHeld?.(false)}
                          onPointerCancel={() => actions.setSprintHeld?.(false)}
                          className={`h-14 w-16 touch-none select-none border-2 text-[10px] font-bold uppercase tracking-wider transition ${
                            sprinting
                              ? 'border-[#f5be38] bg-[#a8323e] text-[#faf6ee]'
                              : 'border-[#b8893a] bg-[#faf6ee] text-[#1e242b]'
                          }`}
                        >
                          Sprint
                        </button>
                        <button
                          type="button"
                          onClick={actions.triggerInteract}
                          disabled={!nearby}
                          className={`h-14 w-14 border text-xs font-semibold uppercase tracking-wider transition ${
                            nearby
                              ? 'cursor-pointer border-[#a8323e] bg-[#a8323e] text-[#faf6ee]'
                              : 'border-[#b8893a]/35 bg-[#faf6ee]/75 text-[#5d646b]'
                          }`}
                        >
                          Act
                        </button>
                      </div>
                    </div>
                  )}
                  {/* Equipped Armory Firearm Crosshair + Ammo & Fire Controls (Jeetu's First-Person POV) */}
                  {armory?.weaponId && !photoMode && (
                    <>
                      <div className="pointer-events-none fixed left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
                        {armory.aiming && armory.weaponId === 'bolt_rifle' ? (
                          <div className="relative flex h-44 w-44 items-center justify-center rounded-full border-2 border-[#b8893a]/90 bg-transparent shadow-sm">
                            <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[#1e242b]/85" />
                            <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[#1e242b]/85" />
                            <span className="h-1.5 w-1.5 rounded-full bg-[#a8323e]" />
                          </div>
                        ) : armory.aiming && armory.weaponId === 'machine_gun' ? (
                          <div className="relative flex h-24 w-28 items-center justify-center rounded-md border-2 border-[#23282f]/80 bg-transparent shadow-sm">
                            <span className="absolute left-2 top-1/2 h-0.5 w-3 -translate-y-1/2 bg-[#23282f]/60" />
                            <span className="absolute right-2 top-1/2 h-0.5 w-3 -translate-y-1/2 bg-[#23282f]/60" />
                            <span className="h-1.5 w-1.5 rounded-full bg-[#c92a2a]" />
                          </div>
                        ) : (
                          <div className={`relative transition-all ${armory.aiming ? 'h-5 w-5' : 'h-7 w-7'}`}>
                            <span className="absolute left-1/2 top-0 h-2 w-0.5 -translate-x-1/2 bg-[#faf6ee] shadow-sm" />
                            <span className="absolute bottom-0 left-1/2 h-2 w-0.5 -translate-x-1/2 bg-[#faf6ee] shadow-sm" />
                            <span className="absolute left-0 top-1/2 h-0.5 w-2 -translate-y-1/2 bg-[#faf6ee] shadow-sm" />
                            <span className="absolute right-0 top-1/2 h-0.5 w-2 -translate-y-1/2 bg-[#faf6ee] shadow-sm" />
                            <span className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#a8323e]" />
                          </div>
                        )}
                      </div>
                      <div className="pointer-events-auto fixed bottom-20 right-4 z-20 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
                        <div className="border border-[#b8893a]/70 bg-[#faf6ee]/97 px-4 py-2 text-right text-[#1e242b] shadow-lg">
                          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8323e]">
                            {armory.shortName} · POV
                          </p>
                          <p className="font-mono text-lg font-bold tabular-nums leading-tight">
                            {armory.reloading ? 'RELOAD…' : `${armory.ammo} / ${armory.maxAmmo}`}
                          </p>
                          <p className="mt-0.5 text-[10px] font-semibold tracking-wide text-[#5d646b] tabular-nums">
                            {armory.tier
                              ? `${armory.tier.short} · ${armory.balloonsPopped} hits${armory.nextMilestone ? ` (next ${armory.nextMilestone})` : ''}`
                              : `${armory.balloonsPopped}/${armory.nextMilestone ?? 5} to Bronze Card`}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {armory.fullAuto ? (
                            <button
                              type="button"
                              onPointerDown={(e) => {
                                e.preventDefault();
                                actions.fireWeapon();
                                actions.setFiringHeld(true);
                              }}
                              onPointerUp={() => actions.setFiringHeld(false)}
                              onPointerLeave={() => actions.setFiringHeld(false)}
                              onPointerCancel={() => actions.setFiringHeld(false)}
                              className="cursor-pointer touch-none select-none border border-[#a8323e] bg-[#a8323e] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#faf6ee] shadow-md transition hover:bg-[#8d2833] active:bg-[#73202a]"
                            >
                              Hold Fire (F)
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={actions.fireWeapon}
                              className="cursor-pointer border border-[#a8323e] bg-[#a8323e] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#faf6ee] shadow-md transition hover:bg-[#8d2833]"
                            >
                              Fire (F)
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={actions.toggleAim}
                            className={`cursor-pointer border px-3 py-2 text-xs font-bold uppercase tracking-wider shadow-md transition ${
                              armory.aiming
                                ? 'border-[#1e242b] bg-[#1e242b] text-[#faf6ee]'
                                : 'border-[#b8893a]/70 bg-[#faf6ee]/97 text-[#1e242b] hover:bg-[#f3ece0]'
                            }`}
                          >
                            {armory.aiming ? 'Unzoom (Z)' : 'Aim (Z)'}
                          </button>
                          <button
                            type="button"
                            onClick={actions.reloadWeapon}
                            className="cursor-pointer border border-[#b8893a]/70 bg-[#faf6ee]/97 px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#1e242b] shadow-md transition hover:bg-[#f3ece0]"
                          >
                            Reload (R)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!armory.unlockedCard) return;
                              actions.setFiringHeld(false);
                              setShowRangeCard(true);
                            }}
                            disabled={!armory.unlockedCard}
                            className={`border px-3 py-2 text-xs font-bold uppercase tracking-wider shadow-md transition ${
                              armory.unlockedCard
                                ? 'cursor-pointer border-[#a37218] bg-[#fff4cf] text-[#5a3d06] hover:border-[#a8323e] hover:text-[#a8323e]'
                                : 'cursor-not-allowed border-[#b8893a]/40 bg-[#faf6ee]/85 text-[#8c8378]'
                            }`}
                          >
                            {armory.unlockedCard
                              ? 'Story Card (9:16)'
                              : `${Math.max(0, (armory.nextMilestone ?? 5) - armory.balloonsPopped)} to Card`}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              actions.setFiringHeld(false);
                              actions.holsterWeapon();
                            }}
                            className="cursor-pointer border border-[#5d646b]/50 bg-[#faf6ee]/97 px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#5d646b] shadow-md transition hover:text-[#1e242b]"
                          >
                            Put Away
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}

      {/* ---------------- LIBRARY BOOK READER MODAL ---------------- */}
      {activeBook && state === M_STATES.PLAYING && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#1e242b]/35 p-4">
          <div className="w-full max-w-md animate-pop-in border border-[#b8893a]/75 bg-[#faf6ee] p-6 text-[#1e242b] shadow-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#a8323e]">
              {activeBook.author}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold leading-snug text-[#1e242b]">
              {activeBook.title}
            </h2>
            <div className="my-3.5 h-px w-16 bg-[#b8893a]/55" />
            <p className="font-display text-base italic leading-relaxed text-[#3a3f47]">
              {activeBook.text}
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={actions.closeBook}
                className={btnPrimary}
              >
                Close Book
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- YGGDRASIL WISH RIBBON ALTAR MODAL ---------------- */}
      {wishAltarOpen && state === M_STATES.PLAYING && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#1e242b]/45 p-4">
          <div className="w-full max-w-md animate-pop-in border border-[#d68aa8]/70 bg-[#faf6ee] p-6 text-[#1e242b] shadow-2xl">
            <div className="flex items-center gap-2 text-[#b04b75]">
              <Sparkles className="h-4 w-4 shrink-0" />
              <p className="text-[10px] font-bold uppercase tracking-[0.24em]">
                Yggdrasil Sakura Sanctuary
              </p>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold leading-snug text-[#1e242b]">
              Wish Ribbon Altar
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#5d646b]">
              Hang a glowing silk note on the sacred cedar frame beneath the World Tree. Every ribbon sways here permanently for Jeetu.
            </p>

            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {[
                'May every season bloom for Jeetu!',
                'Health, joy & blessings always!',
                'Endless adventures with Jaiuu!',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setWishDraft(preset)}
                  className="cursor-pointer border border-[#d68aa8]/55 bg-[#fff8fa] px-2.5 py-1 text-[11px] font-medium text-[#7b3151] transition hover:border-[#b04b75] hover:bg-[#fceaf1]"
                >
                  {preset}
                </button>
              ))}
            </div>

            <form
              className="mt-3.5 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const clean = wishDraft.trim();
                if (!clean) return;
                actions.addWorldTreeWish?.(clean);
                setWishDraft('');
              }}
            >
              <input
                type="text"
                maxLength={90}
                value={wishDraft}
                onChange={(e) => setWishDraft(e.target.value)}
                placeholder="Write a birthday wish (up to 90 chars)…"
                className="min-w-0 flex-1 border border-[#b8893a]/55 bg-[#fffdf9] px-3 py-2 text-sm text-[#1e242b] placeholder-[#8c857a] outline-none focus:border-[#b04b75]"
              />
              <button
                type="submit"
                disabled={!wishDraft.trim()}
                className="cursor-pointer bg-[#b04b75] px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#fffaf7] transition hover:bg-[#933b60] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Hang Ribbon
              </button>
            </form>

            {worldTreeWishes.length > 0 && (
              <div className="mt-4 max-h-40 space-y-1.5 overflow-y-auto border-t border-[#b8893a]/30 pt-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7b3151]">
                  Glowing Ribbons ({worldTreeWishes.length})
                </p>
                {[...worldTreeWishes].reverse().slice(0, 10).map((w, i) => (
                  <div
                    key={w.id || `${w.text}-${i}`}
                    className="flex items-start gap-2 border-l-2 bg-[#fffdf9] px-2.5 py-1.5 text-xs text-[#2b2a2d]"
                    style={{ borderLeftColor: w.color || '#f4a8c4' }}
                  >
                    <span className="font-medium leading-snug">{w.text}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={actions.closeWishAltar}
                className={btnPrimary}
              >
                Close Altar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- VILLAGE MAP & WARDROBE MODALS ---------------- */}
      {showMap && state === M_STATES.PLAYING && !photoMode && (
        <VillageMapModal
          zone={zone}
          playerPos={playerPos}
          collectedStamps={collectedStamps}
          vehiclesList={vehiclesList}
          racing={racing}
          tram={tram}
          onJump={(zoneId) => {
            setShowMap(false);
            actions.jumpToRoom(zoneId);
          }}
          onRaceNow={actions.spawnSupercarAtTrack}
          onClose={() => setShowMap(false)}
        />
      )}
      {showWardrobe && state === M_STATES.PLAYING && !photoMode && (
        <WardrobeModal
          wardrobe={wardrobe}
          collectedStamps={collectedStamps}
          racing={racing}
          onToggleLivery={actions.setTrackLivery}
          onChange={actions.setWardrobe}
          onClose={() => setShowWardrobe(false)}
        />
      )}
      {showRangeCard && state === M_STATES.PLAYING && (
        <RangeStoryCardModal
          armory={armory}
          actions={actions}
          onClose={() => setShowRangeCard(false)}
        />
      )}

      {/* ---------------- SPACE EXPRESS RIDE HUD ---------------- */}
      {(worldMode === 'rail_depart' ||
        worldMode === 'space_ascent' ||
        worldMode === 'space_cruise' ||
        worldMode === 'planet_landing') && (
        <div className="pointer-events-auto fixed bottom-6 left-1/2 z-30 flex w-[92vw] max-w-xl -translate-x-1/2 flex-col gap-2 border border-[#b8893a]/75 bg-[#faf6ee]/97 px-5 py-3.5 text-[#1e242b] shadow-2xl">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#a8323e]">
                Marigold Space Express · Route 001
              </p>
              <p className="font-display text-lg font-bold leading-snug">
                {worldMode === 'rail_depart'
                  ? 'Departing Grand Terminal on Steel Rails'
                  : worldMode === 'space_ascent'
                  ? 'Thrusters Ignited — Ascending Through the Clouds'
                  : worldMode === 'space_cruise'
                  ? rideProgress < 0.24
                    ? 'Approaching the Blazing Sun Across the Milky Way'
                    : rideProgress < 0.78
                    ? 'Orbiting Around the Sun as Lord Vishnu Towers Beyond'
                    : 'Setting Course Toward the Floating Realm of Asgard'
                  : 'Emerging Into Deep Cosmic Space — Approaching Asgard'}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={actions.cycleRideCamera}
                className="cursor-pointer border border-[#b8893a]/65 bg-[#f4ebdc] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#1e242b] hover:border-[#a8323e]"
              >
                Cam: {rideCam}
              </button>
              <button
                type="button"
                onClick={actions.skipTrainRide}
                className="cursor-pointer bg-[#a8323e] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#faf6ee] hover:bg-[#8d2833]"
              >
                Skip
              </button>
            </div>
          </div>
          <div className="h-2 w-full overflow-hidden border border-[#b8893a]/40 bg-[#e9dfd0]">
            <div
              className="h-full bg-[#a8323e] transition-all duration-150"
              style={{
                width: `${Math.round(
                  (worldMode === 'rail_depart'
                    ? rideProgress * 0.25
                    : worldMode === 'space_ascent'
                    ? 0.25 + rideProgress * 0.25
                    : worldMode === 'space_cruise'
                    ? 0.5 + rideProgress * 0.3
                    : 0.8 + rideProgress * 0.2) * 100
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* ---------------- INTER-CITY 3-CAR EXPRESS TRAIN RIDE HUD ---------------- */}
      {tram?.active && worldMode === 'village' && (
        <div className="pointer-events-auto fixed bottom-6 left-1/2 z-30 flex w-[min(92vw,540px)] -translate-x-1/2 flex-wrap items-center justify-between gap-3 border border-[#2d6a4f]/70 bg-[#faf6ee] px-4 py-3 shadow-2xl">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.14em] text-[#2d6a4f]">
              3-Car Express Train · {tram.waiting ? `Stopped at ${tram.stopName}` : `Next: ${tram.nextStopName}`}
            </p>
            <p className="font-display text-sm font-bold text-[#1e242b]">
              {tram.waiting ? tram.stopCity : "Jeetu's World · Little Tokyo · Jaiuu's World"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={actions.cycleTramCamera}
              className="cursor-pointer border border-[#b8893a]/65 bg-[#f4ebdc] px-2.5 py-1.5 text-[10px] font-bold text-[#1e242b] whitespace-nowrap hover:border-[#2d6a4f]"
            >
              Cam: {tram.camMode}
            </button>
            <button
              type="button"
              onClick={actions.skipTramStop}
              className="cursor-pointer border border-[#2d6a4f]/60 bg-[#eef6f1] px-2.5 py-1.5 text-[10px] font-bold text-[#1e3f30] whitespace-nowrap hover:border-[#2d6a4f]"
            >
              Next Stop
            </button>
            <button
              type="button"
              onClick={actions.exitTram}
              className="cursor-pointer bg-[#2d6a4f] px-3 py-1.5 text-[10px] font-bold text-[#faf6ee] whitespace-nowrap hover:bg-[#23543e]"
            >
              Exit Tram
            </button>
          </div>
        </div>
      )}

      {/* ---------------- COMPLETE ASGARD REALM CAMERA, TOUR & QUALITY DOCK ---------------- */}
      {worldMode === 'planet_roam' && (
        <>
          {asgardIntroActive && asgardIntroShotLabel && (
            <div className="pointer-events-none fixed top-20 left-1/2 z-30 -translate-x-1/2 border border-[#d6b66f]/60 bg-[#080716]/80 px-5 py-1.5 text-center shadow-lg">
              <div className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#ffe8ad]">
                {asgardIntroShotLabel}
              </div>
            </div>
          )}
          <div className="pointer-events-auto fixed bottom-4 left-1/2 z-30 flex max-w-[96vw] -translate-x-1/2 flex-wrap items-center justify-center gap-1 border border-[#8e85c8]/55 bg-[#0a091a]/92 px-3 py-2 text-[#eef0ff] shadow-2xl">
            <span className="mr-1 hidden text-[10px] font-bold uppercase tracking-[0.2em] text-[#e8cb84] sm:inline">
              Asgard
            </span>
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'palace', label: 'Palace' },
              { id: 'bifrost', label: 'Bifrost' },
              { id: 'city', label: 'City' },
              { id: 'waterfalls', label: 'Waterfalls' },
              { id: 'underside', label: 'Underside' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => actions.setAsgardPreset?.(p.id)}
                className={`cursor-pointer border px-2 py-1 text-[10px] font-bold uppercase tracking-wider transition ${
                  !asgardIntroActive && asgardPreset === p.id
                    ? 'border-[#d6b66f] bg-[#2a234f] text-[#ffe9b5]'
                    : 'border-[#5a5488]/60 bg-[#14122b] text-[#d6d4f0] hover:border-[#9e96db]'
                }`}
              >
                {p.label}
              </button>
            ))}
            <span className="mx-1 hidden h-4 w-px bg-[#5a5488]/60 sm:inline-block" />
            {['high', 'medium', 'low'].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => actions.setAsgardQuality?.(q)}
                className={`cursor-pointer border px-1.5 py-1 text-[9px] font-bold uppercase tracking-wider transition ${
                  asgardQuality === q
                    ? 'border-[#8ec8ff] bg-[#1b3656] text-[#dff2ff]'
                    : 'border-[#4a4870]/60 bg-[#100f22] text-[#a9a7cb] hover:border-[#8e85c8]'
                }`}
              >
                {q === 'high' ? 'HQ' : q === 'medium' ? 'Med' : 'Low'}
              </button>
            ))}
            <button
              type="button"
              onClick={() => (asgardIntroActive ? actions.skipAsgardCinematic?.() : actions.startAsgardCinematic?.())}
              className="ml-0.5 cursor-pointer border border-[#c79a49]/80 bg-[#2a234f] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#ffe9b5] transition hover:bg-[#3c336e]"
            >
              {asgardIntroActive ? 'Skip Tour' : 'Tour'}
            </button>
            <button
              type="button"
              onClick={actions.returnFromPlanet}
              className="ml-0.5 cursor-pointer border border-[#c79a49]/80 bg-[#6e2438] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#fff5e6] transition hover:bg-[#872d46]"
            >
              Return Home
            </button>
          </div>
        </>
      )}

      {/* ---------------- TACTILE PUZZLES ---------------- */}
      {state === M_STATES.PUZZLE_RECEIPT && (
        <ReceiptPuzzleModal
          onSolve={() => actions.completePuzzle('receipt')}
          onClose={() => actions.setState(M_STATES.PLAYING)}
        />
      )}
      {state === M_STATES.PUZZLE_KEYPAD && (
        <KeypadPuzzleModal
          onSolve={() => actions.completePuzzle('keypad')}
          onClose={() => actions.setState(M_STATES.PLAYING)}
        />
      )}
      {state === M_STATES.PUZZLE_CCTV && (
        <CCTVPuzzleModal
          onSolve={() => actions.completePuzzle('cctv')}
          onClose={() => actions.setState(M_STATES.PLAYING)}
        />
      )}

      {/* ---------------- COURTYARD PHOTO BOOTH ---------------- */}
      {state === M_STATES.PHOTO_BOOTH && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-end p-4 sm:p-8">
          <aside className="flex max-h-[88vh] w-full max-w-sm flex-col border border-[#b8893a]/60 bg-[#faf6ee]/97 p-5 text-[#1e242b] shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#b8893a]/30 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a8323e]">
                  Courtyard Photo Booth
                </p>
                <h2 className="mt-0.5 font-display text-2xl font-bold">Birthday Strip</h2>
              </div>
              <button
                type="button"
                onClick={() => actions.setState(M_STATES.PLAYING)}
                className="cursor-pointer border border-[#1e242b]/18 p-1.5 text-[#5d646b] hover:border-[#a8323e]"
                aria-label="Close photo booth"
              >
                <IconClose />
              </button>
            </div>

            <div className="mt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5d646b]">
                Caption Stamp
              </p>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {PHOTO_CAPTIONS.map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => setBoothCaption(cap)}
                    className={`cursor-pointer border px-2 py-1.5 text-left text-[11px] font-medium transition ${
                      boothCaption === cap
                        ? 'border-[#a8323e] bg-[#f7e7e8] text-[#a8323e]'
                        : 'border-[#b8893a]/35 bg-[#fffdf9] text-[#1e242b] hover:border-[#a8323e]'
                    }`}
                  >
                    {cap}
                  </button>
                ))}
              </div>
            </div>

            <div className="jeetu-scroll mt-4 flex-1 space-y-2 overflow-y-auto border border-[#b8893a]/30 bg-[#ede4d4] p-3">
              {photoFrames.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#5d646b]">
                  Snap up to 3 photos to add them to your downloadable keepsake card!
                </p>
              ) : (
                photoFrames.map((f, idx) => (
                  <div key={f.ts || idx} className="border border-[#b8893a]/35 bg-white p-1.5 shadow-sm">
                    <img src={f.dataUrl} alt={f.caption} className="aspect-[4/3] w-full object-cover" />
                    <p className="mt-1 text-center font-display text-xs italic text-[#1e242b]">
                      {f.caption}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => actions.capturePhotoBoothFrame(boothCaption)}
                className={btnPrimary}
              >
                <IconCamera />
                <span>Snap Photo ({photoFrames.length}/3)</span>
              </button>
              <div className="flex gap-2">
                {photoFrames.length > 0 && (
                  <button
                    type="button"
                    onClick={actions.clearPhotoBoothFrames}
                    className="flex-1 cursor-pointer border border-[#b8893a]/45 bg-[#f3ece0] py-2 text-xs font-semibold text-[#5d646b] hover:text-[#1e242b]"
                  >
                    Retake
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => actions.setState(M_STATES.PLAYING)}
                  className="flex-1 cursor-pointer border border-[#1e242b]/25 bg-[#fffdf9] py-2 text-xs font-semibold text-[#1e242b] hover:border-[#a8323e]"
                >
                  Done
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ---------------- INSPECT CLUE CARD ---------------- */}
      {state === M_STATES.INSPECT && activeClue && (
        <div className="pointer-events-auto fixed inset-x-0 bottom-6 z-30 flex justify-center px-4 sm:bottom-10">
          <article className="w-full max-w-lg animate-pop-in border border-[#b8893a]/55 bg-[#faf6ee]/97 p-5 text-[#1e242b] shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a8323e] tabular-nums">
                  {activeClue.location} · {activeClue.timestamp}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#1e242b]">
                  {activeClue.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={actions.closeInspect}
                className="cursor-pointer border border-[#1e242b]/18 p-1.5 text-[#5d646b] transition hover:border-[#a8323e] hover:text-[#1e242b]"
                aria-label="Close inspection"
              >
                <IconClose />
              </button>
            </div>

            <p className="mt-3 text-sm font-medium text-[#1e242b]">{activeClue.summary}</p>
            <p className="mt-2 text-xs leading-relaxed text-[#5d646b]">{activeClue.detail}</p>

            {activeClue.quote && (
              <blockquote className="mt-4 border border-[#b8893a]/40 bg-[#f3ece0] px-4 py-3 font-display text-base italic text-[#1e242b]">
                {activeClue.quote}
              </blockquote>
            )}

            {Array.isArray(activeClue.lines) && activeClue.lines.length > 0 && (
              <div className="mt-4 divide-y divide-[#b8893a]/25 border border-[#b8893a]/35 bg-[#fffdf9] text-[#1e242b]">
                {activeClue.lines.map(([k, v], idx) => (
                  <div key={idx} className="grid grid-cols-[6.5rem_1fr] gap-3 px-3.5 py-2 text-xs">
                    <span className="font-semibold uppercase tracking-wider text-[#a8323e] tabular-nums">
                      {k}
                    </span>
                    <span className="tabular-nums">{v}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#5d646b]">Pinned to Board</span>
              <button type="button" onClick={actions.closeInspect} className={btnPrimary}>
                Keep Exploring (E)
              </button>
            </div>
          </article>
        </div>
      )}

      {/* ---------------- DIALOGUE & CROSS-EXAM ---------------- */}
      {state === M_STATES.DIALOGUE && activeDialogue && (
        <div className="pointer-events-auto fixed inset-x-0 bottom-6 z-30 flex justify-center px-4 sm:bottom-8">
          <div className="w-full max-w-2xl animate-pop-in border border-[#b8893a]/55 bg-[#faf6ee]/97 p-5 shadow-2xl sm:p-6">
            {(() => {
              const line = activeDialogue.lines[activeDialogue.index] || activeDialogue.lines[0];
              const isLast = activeDialogue.index + 1 >= activeDialogue.lines.length;
              const canPress = Boolean(activeDialogue.pressLine && !activeDialogue.hasPressed);
              const canPresent =
                Array.isArray(activeDialogue.contradictionClues) &&
                activeDialogue.contradictionClues.length > 0 &&
                inspectedClues.length > 0;
              return (
                <>
                  <div className="flex items-baseline justify-between gap-3">
                    <div>
                      <span className="font-display text-lg font-bold text-[#a8323e]">
                        {line?.speaker}
                      </span>
                      {activeDialogue.role && line?.speaker === activeDialogue.name && (
                        <span className="ml-2 text-xs text-[#5d646b]">{activeDialogue.role}</span>
                      )}
                    </div>
                    <span className="text-[11px] text-[#5d646b] tabular-nums">
                      {activeDialogue.index + 1} / {activeDialogue.lines.length}
                    </span>
                  </div>

                  <p className={`mt-2.5 text-[#1e242b] ${subtitleClass}`}>{line?.text}</p>

                  {isLast && Array.isArray(activeDialogue.choices) && activeDialogue.choices.length > 0 && (
                    <div className="mt-4 flex flex-col gap-2">
                      {activeDialogue.choices.map((ch, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => actions.pickDialogueChoice(ch)}
                          className="cursor-pointer border border-[#b8893a]/45 bg-[#f3ece0] px-4 py-2 text-left text-xs font-semibold text-[#1e242b] transition hover:border-[#a8323e]"
                        >
                          {ch.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {showPresentDrawer && canPresent && (
                    <div className="mt-3 border border-[#b8893a]/45 bg-[#f3ece0] p-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#a8323e]">
                        Select Evidence to Present
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {inspectedClues.map((cid) => (
                          <button
                            key={cid}
                            type="button"
                            onClick={() => {
                              actions.presentEvidenceToNpc(cid);
                              setShowPresentDrawer(false);
                            }}
                            className="cursor-pointer border border-[#b8893a]/50 bg-[#fffdf9] px-3 py-1.5 text-xs font-medium text-[#1e242b] hover:border-[#a8323e] hover:text-[#a8323e]"
                          >
                            {CLUES[cid]?.title || cid}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                      {canPress && (
                        <button
                          type="button"
                          onClick={actions.pressDialogue}
                          className="cursor-pointer border border-[#b8893a]/55 bg-[#f3ece0] px-3.5 py-2 text-xs font-semibold text-[#1e242b] hover:border-[#a8323e]"
                        >
                          Press
                        </button>
                      )}
                      {canPresent && (
                        <button
                          type="button"
                          onClick={() => setShowPresentDrawer((v) => !v)}
                          className="cursor-pointer border border-[#a8323e]/60 bg-[#f7e7e8] px-3.5 py-2 text-xs font-semibold text-[#a8323e] hover:bg-[#efd8da]"
                        >
                          {showPresentDrawer ? 'Cancel Evidence' : 'Present Evidence'}
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPresentDrawer(false);
                        actions.advanceDialogue();
                      }}
                      className={btnPrimary}
                    >
                      {isLast ? 'Close (E)' : 'Next (E)'}
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* ---------------- NOTEBOOK & RED-STRING BOARD ---------------- */}
      {state === M_STATES.NOTEBOOK && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#1e242b]/45 p-4">
          <div className="flex max-h-[88vh] w-full max-w-3xl flex-col border border-[#b8893a]/60 bg-[#faf6ee] text-[#1e242b] shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#b8893a]/30 px-6 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a8323e]">
                  Case File · {inspectedClues.length} / {ALL_CLUES.length} Clues
                </p>
                <h2 className="mt-0.5 font-display text-2xl font-bold">Jeetu’s Board & Notebook</h2>
              </div>
              <button
                type="button"
                onClick={() => actions.setState(M_STATES.PLAYING)}
                className="cursor-pointer border border-[#1e242b]/18 p-2 text-[#5d646b] hover:border-[#a8323e] hover:text-[#1e242b]"
                aria-label="Close Notebook"
              >
                <IconClose />
              </button>
            </div>

            <div className="flex gap-1 overflow-x-auto border-b border-[#b8893a]/25 px-6 pt-2">
              {[
                ['board', 'Deduction Board'],
                ['evidence', 'Evidence'],
                ['statements', 'Statements'],
                ['timeline', 'Timeline'],
                ['people', 'People'],
                ['questions', 'Questions'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setNotebookTab(id)}
                  className={`cursor-pointer whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                    notebookTab === id
                      ? 'border-[#a8323e] text-[#a8323e]'
                      : 'border-transparent text-[#5d646b] hover:text-[#1e242b]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {canConfrontChef && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#a8323e]/30 bg-[#f7e7e8] px-6 py-3">
                <p className="text-xs font-medium text-[#7a2029]">
                  Enough kitchen evidence ({kitchenEvidenceCount}/3) to challenge Chef Rohan’s story.
                </p>
                <button
                  type="button"
                  onClick={actions.solveKitchenContradiction}
                  className={btnPrimary}
                >
                  Confront Chef Rohan
                </button>
              </div>
            )}

            <div className="jeetu-scroll flex-1 overflow-y-auto px-6 py-5">
              {notebookTab === 'board' && (
                <DeductionBoard
                  inspectedSet={inspectedSet}
                  puzzles={puzzles}
                  flags={flags}
                  deductionLinks={deductionLinks}
                  onConnect={actions.connectDeductionCards}
                />
              )}

              {notebookTab === 'evidence' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {ALL_CLUES.filter((c) => inspectedSet.has(c.id)).length === 0 ? (
                    <p className="col-span-full py-8 text-center text-sm text-[#5d646b]">
                      No clues inspected yet. Step inside the sunlit hotel lobby and examine the reception desk.
                    </p>
                  ) : (
                    ALL_CLUES.filter((c) => inspectedSet.has(c.id)).map((clue) => (
                      <div key={clue.id} className="border border-[#b8893a]/40 bg-[#fffdf9] p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#a8323e] tabular-nums">
                          {clue.location} · {clue.timestamp}
                        </p>
                        <h3 className="mt-1 font-display text-base font-bold text-[#1e242b]">
                          {clue.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#5d646b]">
                          {clue.summary}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {notebookTab === 'statements' && (
                <div className="space-y-3">
                  {Object.values(NPC_DIALOGUES).filter((n) => talkedNpcs.includes(n.id)).length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#5d646b]">
                      You haven’t recorded any statements yet. Talk to Meera at the front desk.
                    </p>
                  ) : (
                    Object.values(NPC_DIALOGUES)
                      .filter((n) => talkedNpcs.includes(n.id))
                      .map((npc) => (
                        <div key={npc.id} className="border border-[#b8893a]/40 bg-[#fffdf9] p-4">
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="font-display text-base font-bold text-[#1e242b]">
                              {npc.name}
                            </h3>
                            <span className="text-[11px] font-medium text-[#a8323e]">{npc.role}</span>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-[#5d646b]">
                            {npc.id === 'chef_rohan' && flags.kitchenContradictionSolved
                              ? 'Admitted Jaiuu rushed the cake through the kitchen after the 19:12 chiller alarm and pushed the trolley north.'
                              : npc.id === 'cow_jeetu'
                              ? 'Confirmed Jaiuu named her “Jeetu,” asked for an apple, and dropped the silver key inside the greenhouse.'
                              : npc.lines?.[npc.lines.length - 1]?.text}
                          </p>
                        </div>
                      ))
                  )}
                </div>
              )}

              {notebookTab === 'timeline' && (
                <div className="space-y-2.5">
                  {timelineEntries.length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#5d646b]">
                      Timestamps from receipts, logs, and notes will collect here automatically.
                    </p>
                  ) : (
                    timelineEntries.map((entry, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-[6rem_1fr] items-baseline gap-4 border border-[#b8893a]/35 bg-[#fffdf9] px-4 py-3 text-xs"
                      >
                        <span className="font-bold text-[#a8323e] tabular-nums">
                          {entry.time}
                        </span>
                        <span className="text-[#1e242b]">{entry.label}</span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {notebookTab === 'people' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    {
                      name: 'Jaiuu',
                      role: 'Missing Best Friend',
                      note: 'Left hurried notes across the hotel and swore the staff to secrecy.',
                    },
                    ...Object.values(NPC_DIALOGUES).map((n) => ({
                      name: n.name,
                      role: n.role,
                      note: talkedNpcs.includes(n.id)
                        ? 'Spoken to · statement recorded.'
                        : 'Not questioned yet.',
                    })),
                  ].map((p) => (
                    <div key={p.name} className="border border-[#b8893a]/40 bg-[#fffdf9] p-4">
                      <h3 className="font-display text-base font-bold text-[#1e242b]">{p.name}</h3>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#a8323e]">{p.role}</p>
                      <p className="mt-1.5 text-xs text-[#5d646b]">{p.note}</p>
                    </div>
                  ))}
                </div>
              )}

              {notebookTab === 'questions' && (
                <div className="space-y-3">
                  {QUESTIONS_LIST.map((item) => {
                    const solved = item.answerCheck(inspectedClues, flags, puzzles);
                    return (
                      <div key={item.id} className="border border-[#b8893a]/40 bg-[#fffdf9] p-4">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-sm font-semibold text-[#1e242b]">{item.q}</h3>
                          <span
                            className={`shrink-0 text-[10px] font-bold uppercase tracking-widest ${
                              solved ? 'text-[#2d6a4f]' : 'text-[#5d646b]'
                            }`}
                          >
                            {solved ? 'Solved' : 'Open'}
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#5d646b]">
                          {solved ? item.answer : item.hint}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---------------- ROOMS QUICK-JUMP (22 Rooms, Shops & Sectors) ---------------- */}
      {state === M_STATES.ROOMS && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#1e242b]/45 p-4">
          <div className="flex max-h-[86vh] w-full max-w-3xl flex-col border border-[#b8893a]/60 bg-[#faf6ee] text-[#1e242b] shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#b8893a]/30 px-6 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a8323e]">
                  Jeetu&apos;s World · 22 Rooms, Shops &amp; Sectors
                </p>
                <h2 className="mt-0.5 font-display text-2xl font-bold">Rooms & Floors</h2>
              </div>
              <button
                type="button"
                onClick={() => actions.setState(M_STATES.PLAYING)}
                className="cursor-pointer border border-[#1e242b]/18 p-2 text-[#5d646b] hover:border-[#a8323e] hover:text-[#1e242b]"
                aria-label="Close Rooms"
              >
                <IconClose />
              </button>
            </div>
            <div className="jeetu-scroll grid gap-2.5 overflow-y-auto p-6 sm:grid-cols-3">
              {ALL_ZONES.map((z) => {
                const isHere = zone?.id === z.id;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => actions.jumpToRoom(z.id)}
                    className={`cursor-pointer border p-4 text-left transition ${
                      isHere
                        ? 'border-[#a8323e] bg-[#f7e7e8]'
                        : 'border-[#b8893a]/40 bg-[#fffdf9] hover:border-[#a8323e]'
                    }`}
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#a8323e]">
                      {ZONE_FLOOR_LABEL[z.id] || 'Hotel'}{isHere ? ' · Here' : ''}
                    </p>
                    <h3 className="mt-1 font-display text-base font-bold text-[#1e242b]">
                      {z.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#5d646b]">{z.shortDesc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ---------------- SETTINGS ---------------- */}
      {state === M_STATES.SETTINGS && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#1e242b]/45 p-4">
          <div className="flex max-h-[88vh] w-full max-w-lg flex-col border border-[#b8893a]/60 bg-[#faf6ee] text-[#1e242b] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#b8893a]/30 px-6 py-4">
              <h2 className="font-display text-2xl font-bold">Settings</h2>
              <button
                type="button"
                onClick={() =>
                  actions.setState(hasSave ? M_STATES.PLAYING : M_STATES.TITLE)
                }
                className="cursor-pointer border border-[#1e242b]/18 p-2 text-[#5d646b] hover:border-[#a8323e]"
                aria-label="Close Settings"
              >
                <IconClose />
              </button>
            </div>

            <div className="jeetu-scroll space-y-5 overflow-y-auto px-6 py-5 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#a8323e]">
                  Graphics Preset
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {[
                    ['cinema', 'Crisp Daylight (Shadows)'],
                    ['balanced', 'Balanced (8 GB Friendly)'],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => actions.updateSettings({ quality: id })}
                      className={`cursor-pointer border px-3 py-2 text-xs font-semibold transition ${
                        settings.quality === id
                          ? 'border-[#a8323e] bg-[#f7e7e8] text-[#a8323e]'
                          : 'border-[#b8893a]/40 bg-[#fffdf9] text-[#5d646b] hover:border-[#a8323e]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#a8323e]">
                  Audio & Camera
                </p>
                {[
                  ['masterVol', 'Master Volume', 0, 1, 0.05],
                  ['musicVol', 'Music', 0, 1, 0.05],
                  ['ambienceVol', 'Breeze & Birdsong', 0, 1, 0.05],
                  ['sfxVol', 'Footsteps & SFX', 0, 1, 0.05],
                  ['mouseSens', 'Look Sensitivity', 0.4, 2.0, 0.1],
                  ['steerSens', 'Driving Steering Sensitivity', 0.5, 1.8, 0.1],
                ].map(([key, label, min, max, step]) => (
                  <label key={key} className="block">
                    <div className="flex justify-between text-xs text-[#1e242b]">
                      <span>{label}</span>
                      <span className="font-semibold text-[#a8323e] tabular-nums">
                        {key === 'mouseSens' || key === 'steerSens'
                          ? `${Number(settings[key] ?? 1.0).toFixed(1)}×`
                          : `${Math.round(Number(settings[key]) * 100)}%`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      step={step}
                      value={settings[key] ?? 1.0}
                      onChange={(e) =>
                        actions.updateSettings({ [key]: parseFloat(e.target.value) })
                      }
                      className="mt-1.5 w-full accent-[#a8323e]"
                    />
                  </label>
                ))}
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#a8323e]">
                  Subtitle Size
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {[
                    ['sm', 'Small'],
                    ['md', 'Medium'],
                    ['lg', 'Large'],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => actions.updateSettings({ subtitleSize: id })}
                      className={`cursor-pointer border px-3 py-1.5 text-xs font-semibold ${
                        settings.subtitleSize === id
                          ? 'border-[#a8323e] bg-[#f7e7e8] text-[#a8323e]'
                          : 'border-[#b8893a]/40 bg-[#fffdf9] text-[#5d646b]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between border border-[#b8893a]/40 bg-[#fffdf9] px-4 py-3 text-xs">
                <span>Reduced Motion & Calmer Camera</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.reducedMotion)}
                  onChange={(e) =>
                    actions.updateSettings({ reducedMotion: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#a8323e]"
                />
              </label>

              <p className="border border-[#b8893a]/25 bg-[#f4ebdc]/60 px-3.5 py-2 text-[10px] leading-relaxed text-[#5d646b]">
                World Architecture & NPCs: PandhuWibowo/asia-3d-assets (CC BY 4.0), Polyfork Little Tokyo Kit (lucas-martinic/polyfork-catalog), Poly Haven (CC0), Microsoft Rocketbox / ICT-FaceKit (MIT), MakeHuman (CC0), CMU Mocap.
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#b8893a]/30 pt-4">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="cursor-pointer border border-[#a8323e]/45 px-3 py-2 text-xs font-semibold text-[#a8323e] transition hover:bg-[#f7e7e8]"
                  >
                    Reset Saved Progress
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#a8323e]">Start over?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmReset(false);
                        actions.resetSave();
                      }}
                      className="cursor-pointer bg-[#a8323e] px-3 py-1.5 text-xs font-semibold text-[#faf6ee]"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="cursor-pointer text-xs text-[#5d646b] hover:text-[#1e242b]"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    actions.setState(hasSave ? M_STATES.PLAYING : M_STATES.TITLE)
                  }
                  className={btnPrimary}
                >
                  Resume
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- FINALE CUTSCENE ---------------- */}
      {state === M_STATES.FINALE_CUTSCENE && (
        <div className="pointer-events-none fixed inset-x-0 bottom-8 flex justify-center px-4">
          <div className="border border-[#b8893a]/55 bg-[#faf6ee]/96 px-6 py-3 text-center shadow-lg">
            <p className="font-display text-lg font-bold text-[#a8323e]">
              Surprise — everyone waited behind the planters.
            </p>
          </div>
        </div>
      )}

      {/* ---------------- FINALE CANDLES ---------------- */}
      {state === M_STATES.FINALE_CANDLES && (
        <div className="pointer-events-auto fixed inset-x-0 bottom-10 flex flex-col items-center gap-3 px-4 text-center">
          <p className="border border-[#b8893a]/55 bg-[#faf6ee]/96 px-5 py-1.5 font-display text-lg font-bold text-[#1e242b] shadow">
            Make a wish, Jeetu.
          </p>
          <button type="button" onClick={actions.blowCandles} className={btnPrimary}>
            Blow Out Candles
          </button>
        </div>
      )}

      {/* ---------------- FINALE SLICE ---------------- */}
      {state === M_STATES.FINALE_SLICE && (
        <div className="pointer-events-auto fixed inset-x-0 bottom-10 flex flex-col items-center gap-3 px-4 text-center">
          <p className="border border-[#b8893a]/55 bg-[#faf6ee]/96 px-5 py-1.5 font-display text-lg font-bold text-[#1e242b] shadow">
            The first slice is all yours.
          </p>
          <button type="button" onClick={actions.cutFirstSlice} className={btnPrimary}>
            Cut the First Slice
          </button>
        </div>
      )}

      {/* ---------------- FINALE KEEPSAKE BIRTHDAY CARD ---------------- */}
      {state === M_STATES.FINALE_CARD && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#1e242b]/45 p-4">
          <article className="jeetu-scroll max-h-[90vh] w-full max-w-2xl animate-pop-in overflow-y-auto border border-[#b8893a]/70 bg-[#faf6ee] p-7 text-[#1e242b] shadow-2xl sm:p-9">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#a8323e]">
              {BIRTHDAY_CARD.subtitle}
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#1e242b] sm:text-4xl">
              {BIRTHDAY_CARD.title}
            </h2>
            <div className="mt-5 space-y-3.5 text-sm leading-relaxed text-[#2d333a]">
              {BIRTHDAY_CARD.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
            <p className="mt-5 font-display text-lg font-semibold italic text-[#a8323e]">
              {BIRTHDAY_CARD.signature}
            </p>

            {photoFrames.length > 0 && (
              <div className="mt-6 border-t border-[#b8893a]/30 pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5d646b]">
                  Courtyard Photo Booth Strip
                </p>
                <div className="mt-3 grid grid-cols-3 gap-3">
                  {photoFrames.map((f, idx) => (
                    <div key={f.ts || idx} className="border border-[#b8893a]/40 bg-white p-1.5 shadow-sm">
                      <img src={f.dataUrl} alt={f.caption} className="aspect-[4/3] w-full object-cover" />
                      <p className="mt-1 truncate text-center font-display text-[11px] italic text-[#1e242b]">
                        {f.caption}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-[#b8893a]/35 pt-5">
              <button
                type="button"
                onClick={actions.downloadKeepsakeCard}
                className={btnPrimary}
              >
                <IconDownload />
                <span>Download Card (PNG)</span>
              </button>
              <button
                type="button"
                onClick={actions.enterExploreMode}
                className={btnSecondary}
              >
                Explore Venue
              </button>
              <button
                type="button"
                onClick={actions.startNewGame}
                className="inline-flex cursor-pointer items-center justify-center border border-[#1e242b]/20 px-4 py-2.5 text-sm font-medium text-[#5d646b] transition hover:border-[#a8323e] hover:text-[#1e242b]"
              >
                Play Again
              </button>
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
