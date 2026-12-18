import { Compass } from 'lucide-react';

export default function BrandLogo({ compact = false, variant = 'default' }) {
  const isLight = variant === 'light';

  if (isLight) {
    return (
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-[#0F766E]/85 border border-white/20 flex items-center justify-center text-[#A7F3D0] shrink-0 shadow-sm">
          <Compass className="w-4 h-4 stroke-[2.2]" />
        </div>
        {!compact && (
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="font-semibold text-[16px] tracking-tight text-white">
              CareerPilot
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white/15 border border-white/20 text-[11px] font-semibold text-white/95 leading-none">
              AI
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-lg bg-[#0F766E] text-white flex items-center justify-center shrink-0">
        <Compass className="w-4 h-4 stroke-[2.2]" />
      </div>
      {!compact && (
        <span className="font-semibold text-[15px] tracking-tight text-[#111827] whitespace-nowrap">
          CareerPilot <span className="text-[#0F766E]">AI</span>
        </span>
      )}
    </div>
  );
}
