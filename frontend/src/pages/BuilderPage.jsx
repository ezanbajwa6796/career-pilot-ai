import { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Save,
  Printer,
  Plus,
  Trash2,
  Copy,
  FilePlus2,
  ChevronDown,
  ChevronUp,
  Loader2,
  CheckCircle2,
  AlertCircle,
  LayoutTemplate,
  User,
  Briefcase,
  FolderGit2,
  GraduationCap,
  Wrench,
  Award,
  FileText,
  Camera,
  Grid,
  Languages,
} from 'lucide-react';
import { api } from '../lib/api';
import { normalizeSkillItem } from '../lib/defaultCV';
import { useCareer } from '../context/CareerContext';
import CVPreviewRenderer, { CV_TEMPLATES, getTemplateById } from '../components/cv/CVTemplates';
import TemplateGalleryModal from '../components/cv/TemplateGalleryModal';
import { DEMO_CV_DATA } from '../components/cv/demoCV';

function ResponsiveA4Stage({ template, customTemplate, cvData }) {
  const stageRef = useRef(null);
  const a4Ref = useRef(null);
  const [scale, setScale] = useState(0.78);
  const [a4Height, setA4Height] = useState(1120);

  useEffect(() => {
    const A4_WIDTH_PX = 794; // 210mm at 96dpi
    const updateDimensions = () => {
      if (stageRef.current) {
        const available = Math.max(240, stageRef.current.clientWidth - 32);
        const nextScale = Math.min(1.15, Math.max(0.35, available / A4_WIDTH_PX));
        setScale(nextScale);
      }
      if (a4Ref.current) {
        setA4Height(a4Ref.current.scrollHeight || 1120);
      }
    };

    updateDimensions();
    const ro = new ResizeObserver(updateDimensions);
    if (stageRef.current) ro.observe(stageRef.current);
    if (a4Ref.current) ro.observe(a4Ref.current);
    window.addEventListener('resize', updateDimensions);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateDimensions);
    };
  }, [template, cvData]);

  return (
    <div
      ref={stageRef}
      className="w-full max-h-[calc(100vh-13rem)] overflow-y-auto overflow-x-hidden rounded-2xl bg-slate-950/75 border border-white/10 p-2 sm:p-3 flex justify-center items-start print-only-container"
    >
      <div
        className="relative print-only-container"
        style={{
          width: `${794 * scale}px`,
          height: `${a4Height * scale}px`,
        }}
      >
        <div
          ref={a4Ref}
          className="origin-top-left print-only-container"
          style={{
            width: '210mm',
            transform: `scale(${scale})`,
          }}
        >
          <CVPreviewRenderer template={template} customTemplate={customTemplate} cvData={cvData} />
        </div>
      </div>
    </div>
  );
}

function ResumeCompletenessBar({ cvData }) {
  const p = cvData?.personalInfo || {};
  const checks = [
    { label: 'Name & Title', ok: Boolean(p.fullName?.trim() && p.jobTitle?.trim()) },
    { label: 'Contact Info', ok: Boolean(p.email?.trim() || p.phone?.trim()) },
    { label: 'Summary', ok: Boolean((cvData?.summary || '').trim().length >= 25) },
    {
      label: 'Experience',
      ok: Boolean((cvData?.experience || []).some((e) => e.role?.trim() && e.company?.trim())),
    },
    {
      label: 'Education',
      ok: Boolean((cvData?.education || []).some((e) => e.degree?.trim() || e.school?.trim())),
    },
    {
      label: 'Skills',
      ok: Boolean((cvData?.skills || []).some((g) => (g.items || []).length >= 2)),
    },
  ];

  const doneCount = checks.filter((c) => c.ok).length;
  const pct = Math.round((doneCount / checks.length) * 100);
  const missing = checks.filter((c) => !c.ok).map((c) => c.label);

  return (
    <div className="no-print w-full rounded-2xl bg-slate-900/80 backdrop-blur-xl border border-white/10 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-bold text-white">ATS Score &amp; Section Checklist</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
              pct === 100
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                : 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30'
            }`}
          >
            {pct}% Ready
          </span>
        </div>
        <span className="text-[11px] text-slate-400">
          {missing.length > 0
            ? `ATS Tip: Add ${missing.slice(0, 2).join(' & ')} for stronger ranking`
            : 'All core ATS sections populated — ready to scan or export PDF'}
        </span>
      </div>

      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {checks.map((c) => (
          <span
            key={c.label}
            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
              c.ok
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                : 'bg-white/[0.03] border-white/10 text-slate-400'
            }`}
          >
            {c.ok ? '✓' : '○'} {c.label}
          </span>
        ))}
      </div>
    </div>
  );
}

const SECTIONS = [
  { id: 'personal', label: 'Personal Info, Photo & Links', icon: User },
  { id: 'summary', label: 'Professional Summary', icon: FileText },
  { id: 'experience', label: 'Work Experience', icon: Briefcase },
  { id: 'projects', label: 'Projects & Achievements', icon: FolderGit2 },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'skills', label: 'Core Competencies & Skills', icon: Wrench },
  { id: 'languages', label: 'Languages', icon: Languages },
  { id: 'certifications', label: 'Certifications & Highlights', icon: Award },
];

export default function BuilderPage() {
  const {
    resumes,
    activeResumeId,
    resumeTitle,
    setResumeTitle,
    selectedTemplate,
    setSelectedTemplate,
    customTemplateConfig,
    setCustomTemplateConfig,
    cvData,
    setCvData,
    saveResumeToCloud,
    duplicateResumeInCloud,
    createNewBlankResume,
    selectResume,
    deleteResume,
  } = useCareer();

  const [openSection, setOpenSection] = useState('personal');
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [enhancingKey, setEnhancingKey] = useState(null);
  const [aiAlternatives, setAiAlternatives] = useState(null);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);
  const [skillInputMap, setSkillInputMap] = useState({});
  const [skillLevelMap, setSkillLevelMap] = useState({});
  const [highlightInput, setHighlightInput] = useState('');

  // AI Custom Template & CV Generator state
  const [aiPrompt, setAiPrompt] = useState('');
  const [autoFillCV, setAutoFillCV] = useState(true);
  const [generatingTemplate, setGeneratingTemplate] = useState(false);
  const [aiGeneratorNote, setAiGeneratorNote] = useState('');

  const activeCustomTpl = customTemplateConfig || cvData?._customTemplate || null;
  const activeTplObj = getTemplateById(selectedTemplate, activeCustomTpl);

  const showStatus = (type, text) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const updatePersonal = (field, value) => {
    setCvData((prev) => ({
      ...prev,
      personalInfo: { ...(prev.personalInfo || {}), [field]: value },
    }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showStatus('error', 'Please upload a valid PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showStatus('error', 'Profile photo must be smaller than 2MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updatePersonal('photoUrl', String(reader.result || ''));
      showStatus('success', 'Profile photo updated!');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveResumeToCloud();
      showStatus('success', 'CV saved to Supabase cloud.');
    } catch (err) {
      showStatus('error', err.message || 'Failed to save CV.');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async () => {
    setSaving(true);
    try {
      await duplicateResumeInCloud();
      showStatus('success', 'CV duplicated in cloud.');
    } catch (err) {
      showStatus('error', err.message || 'Failed to duplicate CV.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCurrent = async () => {
    if (!activeResumeId) return;
    setSaving(true);
    try {
      await deleteResume(activeResumeId);
      showStatus('success', 'CV deleted.');
    } catch (err) {
      showStatus('error', err.message || 'Failed to delete CV.');
    } finally {
      setSaving(false);
    }
  };

  const handleEnhance = async ({ key, text, sectionType, role, company, onApply }) => {
    if (!text || text.trim().length < 5) {
      showStatus('error', 'Write at least a few words first so AI has context to enhance.');
      return;
    }
    setEnhancingKey(key);
    setAiAlternatives(null);
    try {
      const res = await api.enhanceCVText({
        text: text.trim(),
        section_type: sectionType,
        role: role || undefined,
        company: company || undefined,
        target_role: cvData.personalInfo?.jobTitle || undefined,
      });
      onApply(res.enhanced_text);
      if (res.alternatives?.length) {
        setAiAlternatives({ key, options: res.alternatives, onApply });
      }
      showStatus('success', 'Enhanced with Groq AI!');
    } catch (err) {
      showStatus('error', err.message || 'AI enhancement failed.');
    } finally {
      setEnhancingKey(null);
    }
  };

  const addArrayItem = (sectionKey, itemTemplate) => {
    setCvData((prev) => ({
      ...prev,
      [sectionKey]: [...(prev[sectionKey] || []), { id: String(Date.now() + Math.random()), ...itemTemplate }],
    }));
  };

  const removeArrayItem = (sectionKey, idx) => {
    setCvData((prev) => ({
      ...prev,
      [sectionKey]: (prev[sectionKey] || []).filter((_, i) => i !== idx),
    }));
  };

  const updateArrayItem = (sectionKey, idx, field, value) => {
    setCvData((prev) => ({
      ...prev,
      [sectionKey]: (prev[sectionKey] || []).map((item, i) =>
        i === idx ? { ...item, [field]: value } : item
      ),
    }));
  };

  const addBullet = (sectionKey, itemIdx) => {
    setCvData((prev) => ({
      ...prev,
      [sectionKey]: prev[sectionKey].map((item, i) =>
        i === itemIdx ? { ...item, bullets: [...(item.bullets || []), ''] } : item
      ),
    }));
  };

  const updateBullet = (sectionKey, itemIdx, bulletIdx, val) => {
    setCvData((prev) => ({
      ...prev,
      [sectionKey]: prev[sectionKey].map((item, i) =>
        i === itemIdx
          ? { ...item, bullets: item.bullets.map((b, bi) => (bi === bulletIdx ? val : b)) }
          : item
      ),
    }));
  };

  const removeBullet = (sectionKey, itemIdx, bulletIdx) => {
    setCvData((prev) => ({
      ...prev,
      [sectionKey]: prev[sectionKey].map((item, i) =>
        i === itemIdx
          ? { ...item, bullets: item.bullets.filter((_, bi) => bi !== bulletIdx) }
          : item
      ),
    }));
  };

  const addSkillTag = (groupIdx) => {
    const raw = (skillInputMap[groupIdx] || '').trim();
    if (!raw) return;
    const lvl = Number(skillLevelMap[groupIdx] || 4);
    const newTags = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({ name, level: lvl }));

    setCvData((prev) => ({
      ...prev,
      skills: prev.skills.map((g, i) =>
        i === groupIdx ? { ...g, items: [...(g.items || []), ...newTags] } : g
      ),
    }));
    setSkillInputMap((prev) => ({ ...prev, [groupIdx]: '' }));
  };

  const updateSkillLevel = (groupIdx, tagIdx, level) => {
    setCvData((prev) => ({
      ...prev,
      skills: prev.skills.map((g, i) =>
        i === groupIdx
          ? {
              ...g,
              items: g.items.map((item, ti) => {
                if (ti !== tagIdx) return item;
                const norm = normalizeSkillItem(item);
                return { name: norm.name, level };
              }),
            }
          : g
      ),
    }));
  };

  const removeSkillTag = (groupIdx, tagIdx) => {
    setCvData((prev) => ({
      ...prev,
      skills: prev.skills.map((g, i) =>
        i === groupIdx ? { ...g, items: g.items.filter((_, ti) => ti !== tagIdx) } : g
      ),
    }));
  };

  const addHighlight = () => {
    const val = highlightInput.trim();
    if (!val) return;
    setCvData((prev) => ({
      ...prev,
      highlights: [...(prev.highlights || []), val],
    }));
    setHighlightInput('');
  };

  const removeHighlight = (hIdx) => {
    setCvData((prev) => ({
      ...prev,
      highlights: (prev.highlights || []).filter((_, i) => i !== hIdx),
    }));
  };

  const fillSampleData = () => {
    setCvData(JSON.parse(JSON.stringify(DEMO_CV_DATA)));
    showStatus('success', 'Loaded sample executive CV data for editing.');
  };

  const handleGenerateCustomTemplate = async (e) => {
    if (e) e.preventDefault();
    const trimmed = aiPrompt.trim();
    if (trimmed.length < 4) {
      showStatus('error', 'Describe your desired template style or role (e.g. "Dark-accent 2-column AI Engineer CV").');
      return;
    }
    setGeneratingTemplate(true);
    setAiGeneratorNote('');
    try {
      const res = await api.generateCustomTemplate({
        prompt: trimmed,
        include_cv_content: autoFillCV,
        current_cv: cvData,
      });
      if (res?.template_config) {
        setCustomTemplateConfig(res.template_config);
        setSelectedTemplate(res.template_config.id);
      }
      if (autoFillCV && res?.cv_data) {
        const stamp = () => String(Date.now() + Math.random());
        const nextCV = {
          ...cvData,
          ...res.cv_data,
          _customTemplate: res.template_config || activeCustomTpl,
          experience: (res.cv_data.experience || []).map((item) => ({ id: item.id || stamp(), ...item })),
          projects: (res.cv_data.projects || []).map((item) => ({ id: item.id || stamp(), ...item })),
          education: (res.cv_data.education || []).map((item) => ({ id: item.id || stamp(), ...item })),
          skills: (res.cv_data.skills || []).map((item) => ({ id: item.id || stamp(), ...item })),
          languages: (res.cv_data.languages || []).map((item) => ({ id: item.id || stamp(), ...item })),
          certifications: (res.cv_data.certifications || []).map((item) => ({ id: item.id || stamp(), ...item })),
        };
        setCvData(nextCV);
      } else if (res?.template_config) {
        setCvData((prev) => ({ ...prev, _customTemplate: res.template_config }));
      }
      setAiGeneratorNote(res?.assistant_note || 'Custom AI template applied to your live preview.');
      showStatus('success', `Generated & applied "${res?.template_config?.name || 'AI Custom Template'}"!`);
    } catch (err) {
      showStatus('error', err.message || 'AI template generation failed.');
    } finally {
      setGeneratingTemplate(false);
    }
  };

  const inputClass =
    'w-full min-w-0 px-3 py-2 rounded-xl border border-white/10 bg-[#090D16] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition-colors';

  return (
    <div className="w-full max-w-none space-y-5">
      {/* Top Action Toolbar */}
      <div className="no-print rounded-2xl bg-[#111827]/80 backdrop-blur-xl border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={resumeTitle}
            onChange={(e) => setResumeTitle(e.target.value)}
            placeholder="CV Title..."
            className="text-sm font-semibold text-white px-3.5 py-2 rounded-xl border border-white/10 bg-[#090D16] focus:outline-none focus:border-emerald-500 w-52"
          />

          {resumes.length > 0 && (
            <select
              value={activeResumeId || ''}
              onChange={(e) => {
                const found = resumes.find((r) => r.id === e.target.value);
                if (found) selectResume(found);
              }}
              className="text-xs font-medium text-slate-200 px-3 py-2 rounded-xl border border-white/10 bg-[#090D16] focus:outline-none"
            >
              <option value="" disabled>
                Load Saved CV ({resumes.length})
              </option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} {r.ats_score ? `(ATS ${r.ats_score})` : ''}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={createNewBlankResume}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-slate-200"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            New
          </button>
          {activeResumeId && (
            <>
              <button
                onClick={handleDuplicate}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-slate-200"
              >
                <Copy className="w-3.5 h-3.5" />
                Duplicate
              </button>
              <button
                onClick={handleDeleteCurrent}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fillSampleData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-slate-200"
          >
            Load Demo CV
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-white text-xs font-semibold transition-colors disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save to Cloud
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 text-xs font-bold shadow-lg shadow-emerald-500/20 transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            Download PDF
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`no-print rounded-xl px-4 py-2.5 text-xs font-medium flex items-center gap-2 border ${
            statusMsg.type === 'error'
              ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
              : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
          }`}
        >
          {statusMsg.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          {statusMsg.text}
        </div>
      )}

      {/* Split Workspace: Full-Width 5/7 Side-by-Side Split */}
      <div className="w-full grid grid-cols-1 md:grid-cols-12 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: Accordion Editor Form (lg:col-span-5) */}
        <div className="no-print md:col-span-5 lg:col-span-5 w-full min-w-0 space-y-3">
          {/* 50-Template Gallery Trigger Card */}
          <div className="w-full min-w-0 rounded-2xl bg-gradient-to-br from-[#0F2420] via-[#111827] to-[#0D1F28] border border-emerald-500/30 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  <LayoutTemplate className="w-4 h-4" />
                  Active Design ({CV_TEMPLATES.length} Presets + AI Custom)
                </div>
                <div className="text-sm font-bold text-white mt-0.5 flex flex-wrap items-center gap-2">
                  {activeTplObj.name}
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-medium text-slate-300">
                    {activeTplObj.category}
                  </span>
                  {activeTplObj.hasPhoto && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-[10px] font-semibold text-emerald-300">
                      <Camera className="w-2.5 h-2.5" /> Photo
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setGalleryOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 text-xs font-bold shadow-lg shadow-emerald-500/20 transition-all shrink-0"
              >
                <Grid className="w-3.5 h-3.5" />
                Browse 50 Templates
              </button>
            </div>
          </div>

          {/* AI Custom Template & CV Generator Card */}
          <form
            onSubmit={handleGenerateCustomTemplate}
            className="w-full min-w-0 rounded-2xl bg-[#111827]/85 backdrop-blur-xl border border-cyan-500/30 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-300 uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                AI Custom Template &amp; CV Generator
              </div>
              {selectedTemplate.startsWith('custom-ai-') && (
                <button
                  type="button"
                  onClick={() => setSelectedTemplate('editorial-emerald-brush')}
                  className="text-[11px] font-semibold text-slate-300 hover:text-emerald-300 underline"
                >
                  Switch Back to Presets
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                'Dark-accent 2-column AI Engineer CV with skill badges & projects',
                'Minimalist executive single-column finance template',
                'Creative editorial portfolio CV with ringed photo & coral accent',
              ].map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setAiPrompt(example)}
                  className="px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-emerald-500/15 border border-white/10 hover:border-emerald-400/40 text-[10.5px] text-slate-300 hover:text-emerald-200 transition-colors text-left"
                >
                  {example}
                </button>
              ))}
            </div>

            <textarea
              rows={2}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder='Describe any layout, color theme, column structure, or target role (e.g., "Dark-accent modern two-column AI Engineer CV template with clean skill badges and project highlights")...'
              className={inputClass}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-[11.5px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoFillCV}
                  onChange={(e) => setAutoFillCV(e.target.checked)}
                  className="rounded border-white/20 bg-[#090D16] text-emerald-500"
                />
                Also auto-fill / tailor CV content to prompt
              </label>

              <button
                type="submit"
                disabled={generatingTemplate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 text-xs font-bold shadow-lg shadow-cyan-500/20 transition-all disabled:opacity-60"
              >
                {generatingTemplate ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Generating AI Design...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    {autoFillCV ? 'Generate Template & CV' : 'Generate Custom Template'}
                  </>
                )}
              </button>
            </div>

            {aiGeneratorNote && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/25 px-3 py-2 text-[11px] text-emerald-200">
                {aiGeneratorNote}
              </div>
            )}
          </form>

          {/* Accordion Sections */}
          {SECTIONS.map(({ id, label, icon: Icon }) => {
            const isOpen = openSection === id;
            return (
              <div
                key={id}
                className="w-full min-w-0 rounded-2xl bg-[#111827]/75 backdrop-blur-xl border border-white/10 overflow-x-clip"
              >
                <button
                  type="button"
                  onClick={() => setOpenSection(isOpen ? '' : id)}
                  className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-white/[0.03] transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 flex items-center justify-center">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-sm font-bold text-white">{label}</span>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-3 border-t border-white/10 space-y-4">
                    {/* 1. PERSONAL INFO + PHOTO + OPTIONAL FIELDS */}
                    {id === 'personal' && (
                      <div className="space-y-4">
                        <div className="rounded-xl bg-[#090D16] border border-white/10 p-3 flex items-center gap-4">
                          {cvData.personalInfo?.photoUrl ? (
                            <img
                              src={cvData.personalInfo.photoUrl}
                              alt="CV Profile"
                              className="w-14 h-14 rounded-full object-cover border-2 border-emerald-400 shrink-0"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
                              <Camera className="w-5 h-5" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-semibold text-white">
                              Profile Photo (Optional)
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Shown on 32 photo-enabled templates (with initials fallback).
                            </p>
                            <div className="mt-2 flex items-center gap-2">
                              <label className="cursor-pointer px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold transition-colors">
                                Upload Photo
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={handlePhotoUpload}
                                />
                              </label>
                              {cvData.personalInfo?.photoUrl && (
                                <button
                                  type="button"
                                  onClick={() => updatePersonal('photoUrl', '')}
                                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-rose-500/20 text-[11px] text-slate-300 hover:text-rose-300"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {[
                            ['fullName', 'Full Name', 'Chioma Okafor'],
                            ['jobTitle', 'Job Title', 'Creative & Product Director'],
                            ['email', 'Email', 'you@company.com'],
                            ['phone', 'Phone', '+1 (555) 234-5678'],
                            ['location', 'Address / City', 'San Francisco, CA'],
                            ['linkedin', 'LinkedIn', 'linkedin.com/in/username'],
                            ['github', 'GitHub', 'github.com/username'],
                            ['website', 'Portfolio Website', 'yourportfolio.dev'],
                            ['behance', 'Behance / Dribbble', 'behance.net/username'],
                            ['dateOfBirth', 'Date of Birth (Optional)', '28/02/1995'],
                            ['placeOfBirth', 'Place of Birth (Optional)', 'Austin, TX'],
                            ['nationality', 'Nationality (Optional)', 'American'],
                            ['drivingLicense', 'Driving License (Optional)', 'Class B'],
                          ].map(([field, lbl, ph]) => (
                            <div key={field} className="min-w-0">
                              <label className="block text-[11px] font-semibold text-slate-400 mb-1 truncate">
                                {lbl}
                              </label>
                              <input
                                type="text"
                                value={cvData.personalInfo?.[field] || ''}
                                onChange={(e) => updatePersonal(field, e.target.value)}
                                placeholder={ph}
                                className={inputClass}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 2. SUMMARY */}
                    {id === 'summary' && (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-semibold text-slate-400">
                            Executive Summary
                          </label>
                          <button
                            type="button"
                            disabled={enhancingKey === 'summary'}
                            onClick={() =>
                              handleEnhance({
                                key: 'summary',
                                text: cvData.summary,
                                sectionType: 'summary',
                                onApply: (val) => setCvData((p) => ({ ...p, summary: val })),
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 text-xs font-semibold transition-colors disabled:opacity-50"
                          >
                            {enhancingKey === 'summary' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5" />
                            )}
                            Enhance with AI
                          </button>
                        </div>
                        <textarea
                          rows={5}
                          value={cvData.summary || ''}
                          onChange={(e) => setCvData((p) => ({ ...p, summary: e.target.value }))}
                          placeholder="Write a brief draft of your background — then click Enhance with AI..."
                          className={inputClass}
                        />
                        {aiAlternatives?.key === 'summary' && (
                          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3 space-y-2">
                            <div className="text-[11px] font-bold text-emerald-300">
                              AI Alternative Variations (click to swap):
                            </div>
                            {aiAlternatives.options.map((opt, oi) => (
                              <button
                                key={oi}
                                type="button"
                                onClick={() => aiAlternatives.onApply(opt)}
                                className="block w-full text-left text-[11px] text-slate-200 bg-[#090D16] hover:bg-emerald-500/20 p-2 rounded-lg border border-white/10 transition-colors"
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 3. WORK EXPERIENCE */}
                    {id === 'experience' && (
                      <div className="space-y-4">
                        {(cvData.experience || []).map((exp, idx) => (
                          <div
                            key={exp.id || idx}
                            className="rounded-xl border border-white/10 bg-[#090D16]/70 p-3.5 space-y-3"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-200">Role #{idx + 1}</span>
                              <button
                                type="button"
                                onClick={() => removeArrayItem('experience', idx)}
                                className="text-rose-400 hover:text-rose-300 p-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-2.5">
                              <input
                                type="text"
                                placeholder="Job Title"
                                value={exp.role || ''}
                                onChange={(e) => updateArrayItem('experience', idx, 'role', e.target.value)}
                                className={inputClass}
                              />
                              <input
                                type="text"
                                placeholder="Company"
                                value={exp.company || ''}
                                onChange={(e) => updateArrayItem('experience', idx, 'company', e.target.value)}
                                className={inputClass}
                              />
                              <input
                                type="text"
                                placeholder="City / Remote"
                                value={exp.location || ''}
                                onChange={(e) => updateArrayItem('experience', idx, 'location', e.target.value)}
                                className={inputClass}
                              />
                              <input
                                type="text"
                                placeholder="Start (e.g. Jan 2023)"
                                value={exp.startDate || ''}
                                onChange={(e) => updateArrayItem('experience', idx, 'startDate', e.target.value)}
                                className={inputClass}
                              />
                              <input
                                type="text"
                                placeholder="End (e.g. Present)"
                                value={exp.current ? 'Present' : exp.endDate || ''}
                                disabled={exp.current}
                                onChange={(e) => updateArrayItem('experience', idx, 'endDate', e.target.value)}
                                className={`${inputClass} disabled:opacity-50 col-span-2`}
                              />
                            </div>
                            <label className="inline-flex items-center gap-2 text-xs text-slate-300">
                              <input
                                type="checkbox"
                                checked={!!exp.current}
                                onChange={(e) => updateArrayItem('experience', idx, 'current', e.target.checked)}
                                className="rounded border-white/20 bg-white/5 text-emerald-500"
                              />
                              I currently work here
                            </label>

                            <div className="space-y-2">
                              <div className="text-[11px] font-semibold text-slate-400">
                                Impact Bullet Points
                              </div>
                              {(exp.bullets || []).map((bullet, bi) => {
                                const bKey = `exp-${idx}-${bi}`;
                                return (
                                  <div key={bi} className="space-y-1.5">
                                    <div className="flex gap-1.5 items-start">
                                      <textarea
                                        rows={2}
                                        value={bullet}
                                        onChange={(e) => updateBullet('experience', idx, bi, e.target.value)}
                                        placeholder="Built REST APIs using FastAPI..."
                                        className={inputClass}
                                      />
                                      <div className="flex flex-col gap-1">
                                        <button
                                          type="button"
                                          title="Enhance bullet with AI"
                                          disabled={enhancingKey === bKey}
                                          onClick={() =>
                                            handleEnhance({
                                              key: bKey,
                                              text: bullet,
                                              sectionType: 'experience',
                                              role: exp.role,
                                              company: exp.company,
                                              onApply: (val) => updateBullet('experience', idx, bi, val),
                                            })
                                          }
                                          className="p-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300"
                                        >
                                          {enhancingKey === bKey ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                          ) : (
                                            <Sparkles className="w-3.5 h-3.5" />
                                          )}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => removeBullet('experience', idx, bi)}
                                          className="p-2 rounded-lg text-slate-400 hover:text-rose-400"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                    {aiAlternatives?.key === bKey && (
                                      <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/25 p-2 space-y-1">
                                        {aiAlternatives.options.map((opt, oi) => (
                                          <button
                                            key={oi}
                                            type="button"
                                            onClick={() => aiAlternatives.onApply(opt)}
                                            className="block w-full text-left text-[11px] text-slate-200 bg-[#090D16] hover:bg-emerald-500/20 p-1.5 rounded border border-white/10"
                                          >
                                            {opt}
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                              <button
                                type="button"
                                onClick={() => addBullet('experience', idx)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Add Bullet
                              </button>
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            addArrayItem('experience', {
                              role: '',
                              company: '',
                              location: '',
                              startDate: '',
                              endDate: '',
                              current: false,
                              bullets: [''],
                            })
                          }
                          className="w-full py-2.5 rounded-xl border border-dashed border-white/20 text-xs font-semibold text-slate-300 hover:border-emerald-400 hover:text-emerald-300 flex items-center justify-center gap-1.5"
                        >
                          <Plus className="w-4 h-4" />
                          Add Work Experience
                        </button>
                      </div>
                    )}

                    {/* 4. PROJECTS */}
                    {id === 'projects' && (
                      <div className="space-y-3">
                        {(cvData.projects || []).map((proj, idx) => (
                          <div
                            key={proj.id || idx}
                            className="rounded-xl border border-white/10 bg-[#090D16]/70 p-3.5 space-y-2.5"
                          >
                            <div className="flex justify-between items-center">
                              <span className="text-xs font-bold text-slate-200">Project #{idx + 1}</span>
                              <button
                                type="button"
                                onClick={() => removeArrayItem('projects', idx)}
                                className="text-rose-400 p-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                placeholder="Project Name"
                                value={proj.name || ''}
                                onChange={(e) => updateArrayItem('projects', idx, 'name', e.target.value)}
                                className={inputClass}
                              />
                              <input
                                type="text"
                                placeholder="Tech Stack"
                                value={proj.techStack || ''}
                                onChange={(e) => updateArrayItem('projects', idx, 'techStack', e.target.value)}
                                className={inputClass}
                              />
                            </div>
                            <div className="flex gap-1.5 items-start">
                              <textarea
                                rows={2}
                                placeholder="Project description & measurable outcome..."
                                value={proj.description || ''}
                                onChange={(e) => updateArrayItem('projects', idx, 'description', e.target.value)}
                                className={inputClass}
                              />
                              <button
                                type="button"
                                title="Enhance with AI"
                                disabled={enhancingKey === `proj-${idx}`}
                                onClick={() =>
                                  handleEnhance({
                                    key: `proj-${idx}`,
                                    text: proj.description,
                                    sectionType: 'project',
                                    role: proj.name,
                                    onApply: (val) => updateArrayItem('projects', idx, 'description', val),
                                  })
                                }
                                className="p-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300"
                              >
                                {enhancingKey === `proj-${idx}` ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Sparkles className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            addArrayItem('projects', {
                              name: '',
                              techStack: '',
                              link: '',
                              description: '',
                              bullets: [],
                            })
                          }
                          className="w-full py-2.5 rounded-xl border border-dashed border-white/20 text-xs font-semibold text-slate-300 hover:border-emerald-400 hover:text-emerald-300 flex items-center justify-center gap-1.5"
                        >
                          <Plus className="w-4 h-4" />
                          Add Project
                        </button>
                      </div>
                    )}

                    {/* 5. EDUCATION */}
                    {id === 'education' && (
                      <div className="space-y-3">
                        {(cvData.education || []).map((edu, idx) => (
                          <div
                            key={edu.id || idx}
                            className="rounded-xl border border-white/10 bg-[#090D16]/70 p-3.5 space-y-2.5"
                          >
                            <div className="flex justify-between items-center">
                              <span className="text-xs font-bold text-slate-200">Education #{idx + 1}</span>
                              <button
                                type="button"
                                onClick={() => removeArrayItem('education', idx)}
                                className="text-rose-400 p-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                placeholder="Degree (e.g. B.S. Computer Science)"
                                value={edu.degree || ''}
                                onChange={(e) => updateArrayItem('education', idx, 'degree', e.target.value)}
                                className={`${inputClass} col-span-2`}
                              />
                              <input
                                type="text"
                                placeholder="University / School"
                                value={edu.school || ''}
                                onChange={(e) => updateArrayItem('education', idx, 'school', e.target.value)}
                                className={inputClass}
                              />
                              <input
                                type="text"
                                placeholder="Year (e.g. 2024)"
                                value={edu.graduationYear || ''}
                                onChange={(e) => updateArrayItem('education', idx, 'graduationYear', e.target.value)}
                                className={inputClass}
                              />
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            addArrayItem('education', {
                              degree: '',
                              school: '',
                              location: '',
                              startDate: '',
                              graduationYear: '',
                              gpa: '',
                            })
                          }
                          className="w-full py-2.5 rounded-xl border border-dashed border-white/20 text-xs font-semibold text-slate-300 hover:border-emerald-400 hover:text-emerald-300 flex items-center justify-center gap-1.5"
                        >
                          <Plus className="w-4 h-4" />
                          Add Education
                        </button>
                      </div>
                    )}

                    {/* 6. SKILLS WITH LEVEL METERS */}
                    {id === 'skills' && (
                      <div className="space-y-3">
                        {(cvData.skills || []).map((grp, idx) => (
                          <div
                            key={grp.id || idx}
                            className="rounded-xl border border-white/10 bg-[#090D16]/70 p-3.5 space-y-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <input
                                type="text"
                                placeholder="Category (e.g. Core Skills)"
                                value={grp.category || ''}
                                onChange={(e) => updateArrayItem('skills', idx, 'category', e.target.value)}
                                className={`${inputClass} font-semibold`}
                              />
                              <button
                                type="button"
                                onClick={() => removeArrayItem('skills', idx)}
                                className="text-rose-400 p-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="space-y-1.5">
                              {(grp.items || []).map((rawTag, ti) => {
                                const { name, level } = normalizeSkillItem(rawTag);
                                return (
                                  <div
                                    key={ti}
                                    className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10"
                                  >
                                    <span className="text-xs font-medium text-white truncate">{name}</span>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <div className="flex gap-1">
                                        {[1, 2, 3, 4, 5].map((lv) => (
                                          <button
                                            key={lv}
                                            type="button"
                                            title={`Proficiency ${lv}/5`}
                                            onClick={() => updateSkillLevel(idx, ti, lv)}
                                            className={`w-3.5 h-1.5 rounded-full transition-colors ${
                                              lv <= level ? 'bg-emerald-400' : 'bg-white/15'
                                            }`}
                                          />
                                        ))}
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => removeSkillTag(idx, ti)}
                                        className="text-slate-400 hover:text-rose-400 text-sm leading-none"
                                      >
                                        &times;
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="flex gap-2 items-center">
                              <input
                                type="text"
                                placeholder="Add skills (comma separated)"
                                value={skillInputMap[idx] || ''}
                                onChange={(e) =>
                                  setSkillInputMap((prev) => ({ ...prev, [idx]: e.target.value }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    addSkillTag(idx);
                                  }
                                }}
                                className={inputClass}
                              />
                              <select
                                value={skillLevelMap[idx] || 4}
                                onChange={(e) =>
                                  setSkillLevelMap((prev) => ({ ...prev, [idx]: Number(e.target.value) }))
                                }
                                className="px-2 py-2 rounded-xl border border-white/10 bg-[#090D16] text-[11px] text-white"
                              >
                                <option value={5}>5/5</option>
                                <option value={4}>4/5</option>
                                <option value={3}>3/5</option>
                                <option value={2}>2/5</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => addSkillTag(idx)}
                                className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shrink-0"
                              >
                                Add
                              </button>
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            addArrayItem('skills', { category: 'Tools & Frameworks', items: [] })
                          }
                          className="w-full py-2.5 rounded-xl border border-dashed border-white/20 text-xs font-semibold text-slate-300 hover:border-emerald-400 hover:text-emerald-300 flex items-center justify-center gap-1.5"
                        >
                          <Plus className="w-4 h-4" />
                          Add Skill Group
                        </button>
                      </div>
                    )}

                    {/* 7. LANGUAGES */}
                    {id === 'languages' && (
                      <div className="space-y-3">
                        {(cvData.languages || []).map((lang, idx) => (
                          <div
                            key={lang.id || idx}
                            className="grid grid-cols-12 gap-2 items-center rounded-xl border border-white/10 bg-[#090D16]/70 p-3"
                          >
                            <input
                              type="text"
                              placeholder="Language (e.g. English)"
                              value={lang.name || ''}
                              onChange={(e) => updateArrayItem('languages', idx, 'name', e.target.value)}
                              className={`${inputClass} col-span-6`}
                            />
                            <input
                              type="text"
                              placeholder="Level (e.g. Native, Fluent)"
                              value={lang.level || ''}
                              onChange={(e) => updateArrayItem('languages', idx, 'level', e.target.value)}
                              className={`${inputClass} col-span-5`}
                            />
                            <button
                              type="button"
                              onClick={() => removeArrayItem('languages', idx)}
                              className="col-span-1 text-rose-400 flex justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => addArrayItem('languages', { name: '', level: 'Fluent' })}
                          className="w-full py-2.5 rounded-xl border border-dashed border-white/20 text-xs font-semibold text-slate-300 hover:border-emerald-400 hover:text-emerald-300 flex items-center justify-center gap-1.5"
                        >
                          <Plus className="w-4 h-4" />
                          Add Language
                        </button>
                      </div>
                    )}

                    {/* 8. CERTIFICATIONS & HIGHLIGHTS */}
                    {id === 'certifications' && (
                      <div className="space-y-4">
                        <div className="space-y-3">
                          {(cvData.certifications || []).map((cert, idx) => (
                            <div
                              key={cert.id || idx}
                              className="grid grid-cols-12 gap-2 items-center rounded-xl border border-white/10 bg-[#090D16]/70 p-3"
                            >
                              <input
                                type="text"
                                placeholder="Certification Name"
                                value={cert.name || ''}
                                onChange={(e) => updateArrayItem('certifications', idx, 'name', e.target.value)}
                                className={`${inputClass} col-span-5`}
                              />
                              <input
                                type="text"
                                placeholder="Issuer"
                                value={cert.issuer || ''}
                                onChange={(e) => updateArrayItem('certifications', idx, 'issuer', e.target.value)}
                                className={`${inputClass} col-span-4`}
                              />
                              <input
                                type="text"
                                placeholder="Year"
                                value={cert.year || ''}
                                onChange={(e) => updateArrayItem('certifications', idx, 'year', e.target.value)}
                                className={`${inputClass} col-span-2`}
                              />
                              <button
                                type="button"
                                onClick={() => removeArrayItem('certifications', idx)}
                                className="col-span-1 text-rose-400 flex justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() => addArrayItem('certifications', { name: '', issuer: '', year: '' })}
                            className="w-full py-2.5 rounded-xl border border-dashed border-white/20 text-xs font-semibold text-slate-300 hover:border-emerald-400 hover:text-emerald-300 flex items-center justify-center gap-1.5"
                          >
                            <Plus className="w-4 h-4" />
                            Add Certification
                          </button>
                        </div>

                        <div className="pt-3 border-t border-white/10 space-y-2.5">
                          <div className="text-xs font-bold text-slate-300">
                            Professional Highlights / Awards
                          </div>
                          <div className="space-y-1.5">
                            {(cvData.highlights || []).map((hl, hi) => (
                              <div key={hi} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#090D16] border border-white/10 text-xs text-white">
                                <span className="truncate">{hl}</span>
                                <button
                                  type="button"
                                  onClick={() => removeHighlight(hi)}
                                  className="text-rose-400 hover:text-rose-300 shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={highlightInput}
                              onChange={(e) => setHighlightInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  addHighlight();
                                }
                              }}
                              placeholder="e.g. Speaker at React Conf 2025, Hackathon Winner..."
                              className={inputClass}
                            />
                            <button
                              type="button"
                              onClick={addHighlight}
                              className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shrink-0"
                            >
                              Add
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* RIGHT: Live A4 Preview + ATS Checklist (md:col-span-7 / lg:col-span-7, Sticky) */}
        <div className="md:col-span-7 lg:col-span-7 w-full min-w-0 md:sticky md:top-20 space-y-3 print-only-container">
          <ResumeCompletenessBar cvData={cvData} />
          <ResponsiveA4Stage
            template={selectedTemplate}
            customTemplate={activeCustomTpl}
            cvData={cvData}
          />
        </div>
      </div>

      {/* 50-Template Visual Gallery Modal */}
      <TemplateGalleryModal
        open={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        selectedTemplate={selectedTemplate}
        onSelect={(id) => {
          setSelectedTemplate(id);
          const tpl = getTemplateById(id);
          showStatus('success', `Applied "${tpl.name}" template.`);
        }}
      />
    </div>
  );
}
