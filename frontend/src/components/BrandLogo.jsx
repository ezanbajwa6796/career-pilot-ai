export default function BrandLogo({ showSubtitle = false, compact = false }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 via-teal-400 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/25 shrink-0">
        {/* Custom Emerald/Cyan Butterfly-Plane SVG Icon */}
        <svg className="w-6 h-6 text-slate-950" viewBox="0 0 24 24" fill="none">
          <path
            d="M21 3L10 14M21 3L14.5 21L10 14M21 3L3 9.5L10 14"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M4 17.5C5.5 15.5 7.5 15.5 9 17.5C7.5 19.5 5.5 19.5 4 17.5Z"
            fill="currentColor"
            opacity="0.35"
          />
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-lg tracking-tight text-white">
              CareerPilot <span className="text-emerald-400">AI</span>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-bold text-emerald-300">
              v2.0 AI Copilot
            </span>
          </div>
          {showSubtitle && (
            <p className="text-[10px] font-medium text-slate-400 tracking-wider uppercase">
              Midnight Aurora Studio
            </p>
          )}
        </div>
      )}
    </div>
  );
}
