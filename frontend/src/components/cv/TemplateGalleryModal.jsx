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
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#111827]/45 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97 }}
          className="w-full max-w-7xl h-[92vh] rounded-xl bg-[#F7F9F8] border border-[#E2E8F0] shadow-card flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-4 bg-white">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] mb-0.5">
                <Sparkles className="w-3.5 h-3.5" />
                50 Structurally Unique Templates &bull; 10 Layout Archetypes
              </div>
              <h2 className="text-lg font-bold text-[#111827]">
                Visual CV Template Gallery
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Click any live miniature A4 preview to apply that layout instantly to your CV.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search 50 templates..."
                  className="pl-9 pr-3 py-2 rounded-lg bg-[#F3F4F6] border border-transparent focus:border-[#0F766E] focus:bg-white text-xs text-[#111827] placeholder:text-[#6B7280] focus:outline-none w-56"
                />
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg bg-white hover:bg-[#F3F4F6] border border-[#E2E8F0] text-[#4B5563] hover:text-[#111827] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="px-6 py-3 border-b border-[#E2E8F0] flex items-center gap-2 overflow-x-auto bg-white">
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
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors border ${
                    active
                      ? 'bg-[#0F766E] text-white border-[#0F766E]'
                      : 'bg-[#F3F4F6] text-[#4B5563] border-transparent hover:bg-[#E2E8F0]'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>

          {/* Visual Miniature A4 Previews Grid */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filtered.map((tpl) => {
                const isSelected = selectedTemplate === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    onClick={() => {
                      onSelect(tpl.id);
                      onClose();
                    }}
                    className={`group cursor-pointer rounded-xl border transition-all overflow-hidden flex flex-col bg-white ${
                      isSelected
                        ? 'border-[#0F766E] ring-2 ring-[#0F766E]/20 shadow-card'
                        : 'border-[#E2E8F0] hover:border-[#0F766E]/60 shadow-soft'
                    }`}
                  >
                    {/* Scaled Miniature A4 Frame */}
                    <div className="relative h-[285px] w-full overflow-hidden bg-[#F7F9F8] flex justify-center pt-3">
                      <div
                        className="origin-top pointer-events-none select-none shadow-soft"
                        style={{
                          transform: 'scale(0.25)',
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

                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-white/95 border border-[#E2E8F0] text-[10px] font-semibold text-[#4B5563]">
                          {tpl.category}
                        </span>
                        {tpl.hasPhoto && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F0FDFA] border border-[#99F6E4] text-[10px] font-semibold text-[#0F766E]">
                            <Camera className="w-2.5 h-2.5" />
                            Photo
                          </span>
                        )}
                      </div>

                      {isSelected && (
                        <div className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[#0F766E] text-white flex items-center justify-center">
                          <Check className="w-3.5 h-3.5" />
                        </div>
                      )}

                      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-white via-white/90 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex justify-center">
                        <span className="px-4 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold">
                          Use This Template
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 border-t border-[#E2E8F0] bg-white">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#111827] group-hover:text-[#0F766E] transition-colors truncate">
                          {tpl.name}
                        </h3>
                        <span
                          className="w-3 h-3 rounded-full border border-[#E2E8F0] shrink-0"
                          style={{ backgroundColor: tpl.palette.primary }}
                        />
                      </div>
                      <p className="text-[11px] text-[#6B7280] mt-0.5 truncate">{tpl.tagline}</p>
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
