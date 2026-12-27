import { Sparkles, X } from 'lucide-react';
import { DialoguePayload } from '../types/game';

interface DialogueModalProps {
  payload: DialoguePayload;
  onClose: () => void;
}

export function DialogueModal({ payload, onClose }: DialogueModalProps) {
  return (
    <div
      className="fixed inset-x-0 bottom-5 z-40 flex justify-center px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="animate-pop-in w-full max-w-2xl rounded-3xl border-2 border-[#f5b951]/70 p-5 text-[#38224b] shadow-2xl sm:p-6"
        style={{ background: 'linear-gradient(155deg, #fff9f2 0%, #f5e6db 100%)' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#b04b7a]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{payload.speaker}</span>
              {payload.isSecret && (
                <span className="rounded-full bg-[#38224b] px-2 py-0.5 text-[10px] text-[#ffd166]">
                  Secret Discovered
                </span>
              )}
              {payload.badge && (
                <span className="rounded-full bg-[#f5b951]/30 px-2 py-0.5 text-[10px] text-[#6e4600]">
                  {payload.badge}
                </span>
              )}
            </div>
            {payload.title && (
              <h3 className="mt-1 font-display text-lg font-bold text-[#38224b] sm:text-xl">
                {payload.title}
              </h3>
            )}
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#38224b]/10 text-[#38224b] hover:bg-[#38224b]/20"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 space-y-2 text-sm leading-relaxed text-[#4f3363] sm:text-base">
          {payload.lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
        <div className="mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="cursor-pointer rounded-full bg-[#e36da1] px-5 py-2 text-xs font-bold text-white shadow transition hover:bg-[#d5558e] sm:text-sm"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
