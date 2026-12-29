import React from 'react';

/**
 * Cozy illustrated loading splash shown briefly while the 3D WebGL world boots
 * or when traveling between cities. Fades out smoothly once ready.
 * @param {{ visible?: boolean, travelBanner?: { fromName: string, toName: string, subtitle: string } | null }} props
 */
export function LoadingScreen({ visible, travelBanner = null }) {
  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#23152e] text-[#fff6e9] transition-opacity duration-500 ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      {/* Warm custom SVG scenic illustration: golden hills, train, glowing sun & marigold accents */}
      <div className="w-72 sm:w-96 mb-5">
        <svg viewBox="0 0 360 180" className="w-full h-auto drop-shadow-[0_14px_30px_rgba(0,0,0,0.45)]" aria-hidden="true">
          <defs>
            <linearGradient id="lsSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3c1f4d" />
              <stop offset="55%" stopColor="#b04a5a" />
              <stop offset="100%" stopColor="#f2b25c" />
            </linearGradient>
          </defs>
          <rect x="6" y="6" width="348" height="168" rx="18" fill="url(#lsSky)" stroke="#e6be5f" strokeWidth="2.5" />
          <circle cx="180" cy="96" r="34" fill="#ffe6a3" opacity="0.92" />
          {/* Rolling hills */}
          <path d="M6 132 Q95 92 190 124 T354 114 L354 174 L6 174 Z" fill="#5e324a" />
          <path d="M6 144 Q110 118 220 140 T354 132 L354 174 L6 174 Z" fill="#3a2238" />
          {/* Stylized railway line & cozy express silhouette */}
          <line x1="6" y1="149" x2="354" y2="149" stroke="#e6be5f" strokeWidth="2" opacity="0.65" />
          <g className="animate-bounce" style={{ animationDuration: '2.4s' }}>
            <rect x="116" y="128" width="128" height="20" rx="5" fill="#1e3a5f" stroke="#f5d07a" strokeWidth="1.5" />
            <rect x="128" y="133" width="14" height="8" rx="2" fill="#ffe8a3" />
            <rect x="148" y="133" width="14" height="8" rx="2" fill="#ffe8a3" />
            <rect x="168" y="133" width="14" height="8" rx="2" fill="#ffe8a3" />
            <rect x="188" y="133" width="14" height="8" rx="2" fill="#ffe8a3" />
            <rect x="208" y="133" width="14" height="8" rx="2" fill="#ffe8a3" />
            <circle cx="136" cy="149" r="4" fill="#111827" stroke="#f5d07a" strokeWidth="1" />
            <circle cx="180" cy="149" r="4" fill="#111827" stroke="#f5d07a" strokeWidth="1" />
            <circle cx="224" cy="149" r="4" fill="#111827" stroke="#f5d07a" strokeWidth="1" />
            {/* Tiny steam puffs */}
            <circle cx="242" cy="118" r="6" fill="#fff3e0" opacity="0.65" />
            <circle cx="256" cy="108" r="8" fill="#fff3e0" opacity="0.48" />
            <circle cx="274" cy="99" r="9.5" fill="#fff3e0" opacity="0.3" />
          </g>
          {/* Distant temple shikhara silhouette */}
          <path d="M58 124 L68 92 L78 124 Z" fill="#2c1931" />
          <circle cx="68" cy="89" r="2.5" fill="#f5d07a" />
          <path d="M286 122 L298 86 L310 122 Z" fill="#2c1931" />
          <circle cx="298" cy="83" r="2.5" fill="#f5d07a" />
        </svg>
      </div>

      {travelBanner ? (
        <>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#f2c46d] font-semibold">
            {travelBanner.fromName} → {travelBanner.toName}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#fff5e2]">
            Arriving in {travelBanner.toName}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[#e8d5c2]/85 tracking-wide">
            {travelBanner.subtitle}
          </p>
        </>
      ) : (
        <>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#fff5e2]">
            Operation: Find Jaiuu!
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[#e8d5c2]/85 tracking-wide">
            Packing chai, poha &amp; jalebis across five Indian cities…
          </p>
        </>
      )}

      {/* Clean subtle progress shimmer bar */}
      <div className="mt-5 w-56 h-1.5 rounded-full bg-white/15 overflow-hidden">
        <div
          className="h-full w-2/3 rounded-full bg-gradient-to-r from-[#d99b38] via-[#ffe29a] to-[#d99b38]"
          style={{ animation: 'loadSlide 1.3s ease-in-out infinite alternate' }}
        />
      </div>
      <style>{`@keyframes loadSlide { from { transform: translateX(-30%); } to { transform: translateX(80%); } }`}</style>
    </div>
  );
}
