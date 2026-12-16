import { Compass } from 'lucide-react';

export default function BrandLogo({ compact = false }) {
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
