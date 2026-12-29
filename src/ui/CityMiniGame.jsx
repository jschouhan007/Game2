import React, { useEffect, useRef, useState } from 'react';
import { Award, Coffee, RotateCcw, Sparkles, X } from 'lucide-react';

const MINI_META = {
  chai_pour: {
    city: 'Betma',
    title: 'Pour Kulhad Masala Chai',
    hint: 'Hold Pour to fill each clay kulhad into the golden zone!',
    reward: '+5 Cupcakes & Perfect Chai Badge',
    accent: '#d97706',
  },
  sev_toss: {
    city: 'Indore',
    title: 'Toss Extra Ratlami Sev',
    hint: 'Tap each moving 56 Dukan chaat plate to shower crispy sev!',
    reward: '+5 Cupcakes & Sev Master Badge',
    accent: '#0f766e',
  },
  jalebi_swirl: {
    city: 'Khandwa',
    title: 'Swirl Hot Desi-Ghee Jalebis',
    hint: 'Tap the glowing coil dots in order to pipe golden jalebis!',
    reward: '+5 Cupcakes & Jalebi Artist Badge',
    accent: '#ea580c',
  },
  kite_catch: {
    city: 'Jalandhar',
    title: 'Catch Kites & Marigold Petals',
    hint: 'Move left or right to catch falling festive kites and petals!',
    reward: '+5 Cupcakes & Sky Catcher Badge',
    accent: '#be123c',
  },
};

export function CityMiniGame({ gameId, onComplete, onClose }) {
  const meta = MINI_META[gameId] || MINI_META.chai_pour;
  const [timeLeft, setTimeLeft] = useState(15);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  // Chai pour state
  const [pouring, setPouring] = useState(false);
  const [fillPct, setFillPct] = useState(0);
  const [cupsDone, setCupsDone] = useState(0);
  const [chaiFeedback, setChaiFeedback] = useState('');

  // Sev toss state
  const [plateX, setPlateX] = useState(50);
  const [sevBurst, setSevBurst] = useState(null);
  const plateDir = useRef(1);

  // Jalebi swirl state
  const [coilStep, setCoilStep] = useState(0);
  const [jalebis, setJalebis] = useState(0);

  // Kite catch state
  const [basketX, setBasketX] = useState(50);
  const [drops, setDrops] = useState([]);
  const basketRef = useRef(50);
  basketRef.current = basketX;

  const resetAll = () => {
    setTimeLeft(15);
    setScore(0);
    setDone(false);
    setPouring(false);
    setFillPct(0);
    setCupsDone(0);
    setChaiFeedback('');
    setPlateX(50);
    setCoilStep(0);
    setJalebis(0);
    setDrops([]);
  };

  // Shared 15-second countdown
  useEffect(() => {
    if (done) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setDone(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [done]);

  // Chai pouring loop
  useEffect(() => {
    if (gameId !== 'chai_pour' || done || !pouring) return;
    const id = window.setInterval(() => {
      setFillPct((prev) => Math.min(100, prev + 3.4));
    }, 35);
    return () => window.clearInterval(id);
  }, [gameId, done, pouring]);

  const finishPourCup = () => {
    if (!pouring || done) return;
    setPouring(false);
    if (fillPct >= 64 && fillPct <= 88) {
      setScore((s) => s + 2);
      setCupsDone((c) => c + 1);
      setChaiFeedback('Perfect Kulhad! +2');
    } else if (fillPct >= 40 && fillPct < 64) {
      setScore((s) => s + 1);
      setCupsDone((c) => c + 1);
      setChaiFeedback('Nice pour! +1');
    } else if (fillPct > 88) {
      setChaiFeedback('Spilled a bit! Try again');
    } else {
      setChaiFeedback('Too little chai!');
    }
    setFillPct(0);
  };

  // Sev moving plates loop
  useEffect(() => {
    if (gameId !== 'sev_toss' || done) return;
    const id = window.setInterval(() => {
      setPlateX((x) => {
        let nx = x + plateDir.current * (2.6 + Math.min(2.2, score * 0.14));
        if (nx > 84) {
          nx = 84;
          plateDir.current = -1;
        } else if (nx < 16) {
          nx = 16;
          plateDir.current = 1;
        }
        return nx;
      });
    }, 30);
    return () => window.clearInterval(id);
  }, [gameId, done, score]);

  // Kite falling drops loop
  useEffect(() => {
    if (gameId !== 'kite_catch' || done) return;
    let tick = 0;
    const id = window.setInterval(() => {
      tick++;
      setDrops((prev) => {
        const next = prev
          .map((d) => ({ ...d, y: d.y + d.spd }))
          .filter((d) => {
            if (d.y >= 78 && d.y <= 92 && Math.abs(d.x - basketRef.current) < 14) {
              setScore((s) => s + 1);
              return false;
            }
            return d.y < 102;
          });
        if (tick % 14 === 0 && next.length < 7) {
          next.push({
            id: Date.now() + Math.random(),
            x: 12 + Math.random() * 76,
            y: 4,
            spd: 2.3 + Math.random() * 1.4,
            color: ['#f59e0b', '#e11d48', '#10b981', '#38bdf8', '#facc15'][Math.floor(Math.random() * 5)],
          });
        }
        return next;
      });
    }, 45);
    return () => window.clearInterval(id);
  }, [gameId, done]);

  // Keyboard left/right for kite catch
  useEffect(() => {
    if (gameId !== 'kite_catch' || done) return;
    const onKey = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setBasketX((x) => Math.max(10, x - 9));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setBasketX((x) => Math.min(90, x + 9));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameId, done]);

  // Trigger reward callback once when finished
  const rewardedRef = useRef(false);
  useEffect(() => {
    if (done && !rewardedRef.current) {
      rewardedRef.current = true;
      onComplete?.({ gameId, score });
    } else if (!done) {
      rewardedRef.current = false;
    }
  }, [done, gameId, score, onComplete]);

  const coilDots = [
    { x: 50, y: 50 },
    { x: 64, y: 42 },
    { x: 66, y: 62 },
    { x: 46, y: 70 },
    { x: 30, y: 56 },
    { x: 34, y: 34 },
  ];

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#24162c] border-2 border-[#e6be5f]/75 text-[#fff6e9] p-5 shadow-[0_24px_65px_rgba(0,0,0,0.7)] animate-pop-in">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-[#f3cf75] font-bold">
              {meta.city} · 15s Mini-Game
            </div>
            <h3 className="font-display text-xl font-bold mt-0.5">{meta.title}</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between mt-3 text-xs font-bold tabular-nums">
          <span className="text-[#f7e8d0]/85">Score: {score}</span>
          <span className={timeLeft <= 4 ? 'text-[#fb7185]' : 'text-[#fde68a]'}>
            Time: {timeLeft}s
          </span>
        </div>

        {!done ? (
          <>
            <p className="text-xs text-[#f7e8d0]/80 mt-1">{meta.hint}</p>

            {/* Interactive Play Area */}
            <div className="mt-3 relative h-52 rounded-xl overflow-hidden border border-white/15 bg-gradient-to-b from-[#331e3f] to-[#1a1021] select-none">
              {gameId === 'chai_pour' && (
                <div className="w-full h-full flex flex-col items-center justify-between py-4 px-4">
                  <div className="text-xs text-[#fde68a] font-semibold h-4">
                    {chaiFeedback || `Kulhads served: ${cupsDone}`}
                  </div>
                  <div className="relative w-24 h-28 flex flex-col items-center justify-end">
                    {/* Golden target band */}
                    <div
                      className="absolute inset-x-0 border-y-2 border-[#facc15] bg-[#facc15]/20 z-10 pointer-events-none rounded-sm"
                      style={{ bottom: '64%', height: '24%' }}
                    />
                    <div className="w-20 h-24 rounded-b-2xl rounded-t-md border-2 border-[#d99b6a] bg-[#3d2316] overflow-hidden relative">
                      <div
                        className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#92400e] via-[#b45309] to-[#f59e0b] transition-all duration-75"
                        style={{ height: `${fillPct}%` }}
                      />
                    </div>
                  </div>
                  <button
                    onPointerDown={() => setPouring(true)}
                    onPointerUp={finishPourCup}
                    onPointerLeave={finishPourCup}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-b from-[#e5bc5c] to-[#c49234] text-[#1f1410] font-bold text-sm flex items-center gap-2 cursor-pointer active:scale-95 shadow"
                  >
                    <Coffee className="w-4 h-4" />
                    {pouring ? 'Pouring… Release!' : 'Hold to Pour Chai'}
                  </button>
                </div>
              )}

              {gameId === 'sev_toss' && (
                <div
                  className="w-full h-full relative cursor-pointer"
                  onClick={() => {
                    setScore((s) => s + 1);
                    setSevBurst({ x: plateX, id: Date.now() });
                  }}
                >
                  <div className="absolute top-3 inset-x-0 text-center text-xs text-[#a7f3d0] font-semibold">
                    Tap the moving plate to pile extra sev!
                  </div>
                  {sevBurst && (
                    <div
                      key={sevBurst.id}
                      className="absolute top-12 text-xs font-bold text-[#fde047] -translate-x-1/2 pointer-events-none"
                      style={{ left: `${sevBurst.x}%` }}
                    >
                      +Sev!
                    </div>
                  )}
                  <div
                    className="absolute bottom-7 -translate-x-1/2 w-28 h-12 rounded-b-full bg-[#e2e8f0] border-2 border-[#0f766e] flex items-center justify-center shadow-lg transition-all duration-75"
                    style={{ left: `${plateX}%` }}
                  >
                    <div className="w-20 h-4 rounded-full bg-[#facc15] -mt-3 border border-[#b45309]" />
                  </div>
                </div>
              )}

              {gameId === 'jalebi_swirl' && (
                <div className="w-full h-full relative bg-gradient-to-b from-[#4c1d13] to-[#2c0e08]">
                  <div className="absolute inset-6 rounded-full border-2 border-[#b45309]/60 bg-[#7c2d12]/35" />
                  <div className="absolute top-2 inset-x-0 text-center text-[11px] text-[#fde68a] font-semibold">
                    Jalebis coiled: {jalebis}
                  </div>
                  {coilDots.map((pt, idx) => {
                    const active = idx === coilStep;
                    const doneDot = idx < coilStep;
                    return (
                      <button
                        key={idx}
                        onClick={() => {
                          if (!active) return;
                          if (coilStep + 1 >= coilDots.length) {
                            setCoilStep(0);
                            setJalebis((j) => j + 1);
                            setScore((s) => s + 2);
                          } else {
                            setCoilStep(coilStep + 1);
                            setScore((s) => s + 1);
                          }
                        }}
                        style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full border-2 font-bold text-xs flex items-center justify-center transition cursor-pointer ${
                          active
                            ? 'bg-[#f59e0b] border-[#fef08a] text-[#2c1205] scale-110 shadow-lg'
                            : doneDot
                            ? 'bg-[#facc15]/60 border-[#fde047] text-[#422006]'
                            : 'bg-white/10 border-white/25 text-white/50'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              )}

              {gameId === 'kite_catch' && (
                <div
                  className="w-full h-full relative bg-gradient-to-b from-[#1e2952] to-[#3b1f4c] touch-none"
                  onPointerMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pct = ((e.clientX - rect.left) / rect.width) * 100;
                    setBasketX(Math.max(10, Math.min(90, pct)));
                  }}
                >
                  {drops.map((d) => (
                    <div
                      key={d.id}
                      style={{ left: `${d.x}%`, top: `${d.y}%`, backgroundColor: d.color }}
                      className="absolute w-5 h-5 rotate-45 border border-white/80 -translate-x-1/2 -translate-y-1/2 shadow"
                    />
                  ))}
                  <div
                    style={{ left: `${basketX}%` }}
                    className="absolute bottom-3 -translate-x-1/2 w-16 h-6 rounded-b-xl rounded-t-sm bg-[#d99b38] border-2 border-[#fff3d1] shadow-lg"
                  />
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="mt-4 text-center py-4">
            <Award className="w-10 h-10 text-[#facc15] mx-auto" />
            <h4 className="font-display text-2xl font-bold mt-2">Awesome! Score: {score}</h4>
            <p className="text-xs text-[#fde68a] mt-1 flex items-center justify-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              {meta.reward}
            </p>
            <div className="flex items-center gap-2.5 mt-5">
              <button
                onClick={resetAll}
                className="flex-1 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <button
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-b from-[#e5bc5c] to-[#c49234] text-[#1f1410] font-bold text-sm cursor-pointer"
              >
                Back to City
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
