import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, Check, Camera, Sparkles } from 'lucide-react';
import { CV_TEMPLATES, GALLERY_CATEGORIES } from './templateCatalog';
import { DEMO_CV_DATA } from './demoCV';
import CVPreviewRenderer from './CVTemplates';

export default function TemplateGalleryModal({ open, onClose, selectedTemplate, onSelect }) {
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return CV_TEMPLATES.filter((tpl) => {
      if (category === 'With Photo' && !tpl.hasPhoto) return false;
      if (category !== 'All' && category !== 'With Photo' && tpl.category !== category) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          tpl.name.toLowerCase().includes(q) ||
          tpl.tagline.toLowerCase().includes(q) ||
          tpl.category.toLowerCase().includes(q) ||
          tpl.archetype.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [category, search]);

  if (!open) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96 }}
          className="w-full max-w-7xl h-[92vh] rounded-3xl bg-[#090D16] border border-white/10 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-6 py-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-4 bg-[#0D1320]">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                50 Structurally Unique Templates &bull; 10 Layout Archetypes
              </div>
              <h2 className="font-display text-xl font-bold text-white">
                Visual CV Template Gallery
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Every card shows a live miniature A4 preview with realistic candidate data. Click any design to apply instantly.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search 50 templates..."
                  className="pl-9 pr-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 w-56"
                />
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="px-6 py-3 border-b border-white/10 flex items-center gap-2 overflow-x-auto bg-[#0B101B]">
            {GALLERY_CATEGORIES.map((cat) => {
              const count =
                cat === 'All'
                  ? CV_TEMPLATES.length
                  : cat === 'With Photo'
                  ? CV_TEMPLATES.filter((t) => t.hasPhoto).length
                  : CV_TEMPLATES.filter((t) => t.category === cat).length;
              const active = category === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all border ${
                    active
                      ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-500/20'
                      : 'bg-white/[0.04] text-slate-300 border-white/10 hover:bg-white/[0.08]'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>

          {/* Visual Miniature A4 Previews Grid */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filtered.map((tpl) => {
                const isSelected = selectedTemplate === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    onClick={() => {
                      onSelect(tpl.id);
                      onClose();
                    }}
                    className={`group cursor-pointer rounded-2xl border transition-all overflow-hidden flex flex-col bg-[#111827]/70 ${
                      isSelected
                        ? 'border-emerald-400 ring-2 ring-emerald-500/40 shadow-xl shadow-emerald-500/15'
                        : 'border-white/10 hover:border-emerald-400/60 hover:bg-[#111827]'
                    }`}
                  >
                    {/* Scaled Miniature A4 Frame */}
                    <div className="relative h-[295px] w-full overflow-hidden bg-slate-950/70 flex justify-center pt-3">
                      <div
                        className="origin-top pointer-events-none select-none shadow-2xl"
                        style={{
                          transform: 'scale(0.255)',
                          width: '210mm',
                          minHeight: '297mm',
                        }}
                      >
                        <CVPreviewRenderer
                          template={tpl.id}
                          cvData={DEMO_CV_DATA}
                          id={`gallery-preview-${tpl.id}`}
                        />
                      </div>

                      {/* Badges Overlay */}
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-slate-950/90 backdrop-blur-md border border-white/15 text-[10px] font-semibold text-slate-200">
                          {tpl.category}
                        </span>
                        {tpl.hasPhoto && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/90 text-[10px] font-bold text-slate-950">
                            <Camera className="w-2.5 h-2.5" />
                            Photo
                          </span>
                        )}
                      </div>

                      {isSelected && (
                        <div className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow-lg">
                          <Check className="w-3.5 h-3.5" />
                        </div>
                      )}

                      {/* Hover CTA */}
                      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-[#090D16] via-[#090D16]/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex justify-center">
                        <span className="px-4 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-xs font-bold shadow-lg">
                          Use This Template
                        </span>
                      </div>
                    </div>

                    {/* Footer Metadata */}
                    <div className="p-3.5 border-t border-white/10">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-bold text-white group-hover:text-emerald-300 transition-colors truncate">
                          {tpl.name}
                        </h3>
                        <span
                          className="w-3 h-3 rounded-full border border-white/25 shrink-0"
                          style={{ backgroundColor: tpl.palette.primary }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate">{tpl.tagline}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
