import React from 'react';
import { LogIn, RotateCcw, Sparkles } from 'lucide-react';

export function DemoBanner({ onReset, onExit }) {
  return (
    <div
      role="region"
      aria-label="Interactive demo notice"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0F766E]/20 bg-[#0B1F33] px-4 py-2 text-xs text-white md:px-8"
    >
      <p className="flex items-center gap-2 font-medium">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#5EEAD4]" aria-hidden="true" />
        <span>
          <strong>Interactive Demo Sandbox</strong> — Fictional Indian B2B consulting data (INR ₹ &amp; USD $, GST taxes, SLA alerts). Changes stay in-session only.
        </span>
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 font-semibold text-white hover:bg-white/20"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Reset Data
        </button>
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1 rounded-lg bg-[#5EEAD4] px-2.5 py-1 font-bold text-[#0B1F33] hover:bg-[#2DD4BF]"
        >
          <LogIn className="h-3 w-3" aria-hidden="true" />
          Sign In
        </button>
      </div>
    </div>
  );
}
