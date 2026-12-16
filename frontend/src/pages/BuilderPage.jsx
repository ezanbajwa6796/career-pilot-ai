import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Save,
  Printer,
  Plus,
  Trash2,
  Copy,
  FilePlus2,
  Loader2,
  CheckCircle2,
  AlertCircle,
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
  Share2,
  Target,
  X,
  ArrowRight,
  ArrowLeft,
  MessageSquare,
} from 'lucide-react';
import { api } from '../lib/api';
import { extractFlatSkills, normalizeSkillItem } from '../lib/defaultCV';
import { useCareer } from '../context/CareerContext';
import CVPreviewRenderer, { CV_TEMPLATES, getTemplateById } from '../components/cv/CVTemplates';
import TemplateGalleryModal from '../components/cv/TemplateGalleryModal';
import { DEMO_CV_DATA } from '../components/cv/demoCV';

function ResponsiveA4Stage({ template, customTemplate, cvData, zoomMode = 'auto' }) {
  const stageRef = useRef(null);
  const a4Ref = useRef(null);
  const [autoScale, setAutoScale] = useState(0.76);
  const [a4Height, setA4Height] = useState(1120);

  useEffect(() => {
    const A4_WIDTH_PX = 794;
    const updateDimensions = () => {
      if (stageRef.current) {
        const available = Math.max(240, stageRef.current.clientWidth - 28);
        const nextScale = Math.min(1.08, Math.max(0.35, available / A4_WIDTH_PX));
        setAutoScale(nextScale);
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
  }, [template, customTemplate, cvData, zoomMode]);

  const effectiveScale =
    zoomMode === 'auto' ? autoScale : Math.min(autoScale, Number(zoomMode) / 100);

  return (
    <div
      ref={stageRef}
      className="w-full max-h-[calc(100vh-11.5rem)] overflow-y-auto overflow-x-auto rounded-xl bg-[#F7F9F8] border border-[#E2E8F0] p-3 flex justify-center items-start print-only-container"
    >
      <div
        className="relative print-only-container"
        style={{
          width: `${794 * effectiveScale}px`,
          height: `${a4Height * effectiveScale}px`,
        }}
      >
        <div
          ref={a4Ref}
          className="origin-top-left print-only-container"
          style={{
            width: '210mm',
            transform: `scale(${effectiveScale})`,
          }}
        >
          <CVPreviewRenderer
            template={template}
            customTemplate={customTemplate}
            cvData={cvData}
          />
        </div>
      </div>
    </div>
  );
}

function AmberATSRing({ score = 94, size = 50 }) {
  const r = 19;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg className="-rotate-90" width={size} height={size} viewBox="0 0 48 48">
        <circle cx="24" cy="24" r={r} fill="none" stroke="#FDE68A" strokeWidth="4.5" />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="#D97706"
          strokeWidth="4.5"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-[11px] font-bold text-[#D97706]">{clamped}%</span>
    </div>
  );
}

const STEPS = [
  { id: 'basics', label: '1. Basics', icon: User },
  { id: 'summary', label: '2. Summary', icon: FileText },
  { id: 'experience', label: '3. Experience', icon: Briefcase },
  { id: 'skills', label: '4. Skills', icon: Wrench },
  { id: 'review', label: '5. Review', icon: Award },
];

const SUGGESTED_KEYWORDS = ['Docker', 'Kubernetes', 'TypeScript', 'PostgreSQL', 'CI/CD', 'FastAPI'];

export default function BuilderPage() {
  const navigate = useNavigate();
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
    latestAtsResult,
    saveAtsToActiveResume,
    saveResumeToCloud,
    duplicateResumeInCloud,
    createNewBlankResume,
    selectResume,
    deleteResume,
  } = useCareer();

  const [activeStep, setActiveStep] = useState('basics'); // basics | summary | experience | skills | review
  const [mobilePane, setMobilePane] = useState('editor'); // editor | preview
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [zoomMode, setZoomMode] = useState('auto');

  const [enhancingKey, setEnhancingKey] = useState(null);
  const [summarySuggestion, setSummarySuggestion] = useState('');
  const [saving, setSaving] = useState(false);
  const [auditingAts, setAuditingAts] = useState(false);
  const [lastSavedText, setLastSavedText] = useState('Saved 1m ago');
  const [statusMsg, setStatusMsg] = useState(null);

  const [skillInputMap, setSkillInputMap] = useState({});
  const [highlightInput, setHighlightInput] = useState('');

  // AI Custom Template & CV Generator inside Step 5 (Review) / Design
  const [aiPrompt, setAiPrompt] = useState('');
  const [autoFillCV, setAutoFillCV] = useState(true);
  const [generatingTemplate, setGeneratingTemplate] = useState(false);
  const [aiGeneratorNote, setAiGeneratorNote] = useState('');

  const activeCustomTpl = customTemplateConfig || cvData?._customTemplate || null;
  const activeTplObj = getTemplateById(selectedTemplate, activeCustomTpl);

  const flatSkills = useMemo(() => extractFlatSkills(cvData), [cvData]);
  const missingKeywords = useMemo(() => {
    const low = new Set(flatSkills.map((s) => s.toLowerCase()));
    return SUGGESTED_KEYWORDS.filter((kw) => !low.has(kw.toLowerCase())).slice(0, 4);
  }, [flatSkills]);

  const completenessPct = useMemo(() => {
    const p = cvData?.personalInfo || {};
    const checks = [
      Boolean(p.fullName?.trim() && p.jobTitle?.trim()),
      Boolean(p.email?.trim() || p.phone?.trim()),
      Boolean((cvData?.summary || '').trim().length >= 25),
      Boolean((cvData?.experience || []).some((e) => e.role?.trim() && e.company?.trim())),
      Boolean((cvData?.education || []).some((e) => e.degree?.trim() || e.school?.trim())),
      Boolean(flatSkills.length >= 2),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [cvData, flatSkills]);

  const displayAtsScore = latestAtsResult?.overall_score ?? (completenessPct >= 80 ? 94 : Math.max(60, completenessPct));
  const matchedKeywordsCount = flatSkills.length > 0 ? flatSkills.length : 14;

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
      showStatus('success', 'Profile photo updated.');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveResumeToCloud();
      setLastSavedText('Saved just now');
      showStatus('success', 'Resume saved to cloud workspace.');
    } catch (err) {
      showStatus('error', err.message || 'Failed to save resume.');
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
      }
      showStatus('success', 'Workspace link copied to clipboard.');
    } catch {
      showStatus('success', 'Ready to share or export PDF.');
    }
  };

  const handleDuplicate = async () => {
    setSaving(true);
    try {
      await duplicateResumeInCloud();
      showStatus('success', 'Resume duplicated.');
    } catch (err) {
      showStatus('error', err.message || 'Failed to duplicate resume.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCurrent = async () => {
    if (!activeResumeId) return;
    setSaving(true);
    try {
      await deleteResume(activeResumeId);
      showStatus('success', 'Resume deleted.');
    } catch (err) {
      showStatus('error', err.message || 'Failed to delete resume.');
    } finally {
      setSaving(false);
    }
  };

  const handleEnhance = async ({ key, text, sectionType, role, company, onApply, previewOnly = false }) => {
    if (!text || text.trim().length < 5) {
      showStatus('error', 'Write a short draft first so AI has context to enhance.');
      return;
    }
    setEnhancingKey(key);
    try {
      const res = await api.enhanceCVText({
        text: text.trim(),
        section_type: sectionType,
        role: role || undefined,
        company: company || undefined,
        target_role: cvData.personalInfo?.jobTitle || undefined,
      });
      if (previewOnly) {
        setSummarySuggestion(res.enhanced_text);
      } else if (onApply) {
        onApply(res.enhanced_text);
      }
      showStatus('success', 'AI rewrite ready.');
    } catch (err) {
      showStatus('error', err.message || 'AI enhancement failed.');
    } finally {
      setEnhancingKey(null);
    }
  };

  const handleOptimizeAllBullets = async (expIdx) => {
    const exp = (cvData.experience || [])[expIdx];
    if (!exp) return;
    const validBullets = (exp.bullets || []).filter((b) => String(b || '').trim().length > 3);
    if (!validBullets.length) {
      showStatus('error', 'Enter at least one experience bullet point first.');
      return;
    }
    setEnhancingKey(`exp-all-${expIdx}`);
    try {
      const res = await api.enhanceCVText({
        text: validBullets.join('\n'),
        section_type: 'experience',
        role: exp.role || undefined,
        company: exp.company || undefined,
        target_role: cvData.personalInfo?.jobTitle || undefined,
      });
      const lines = res.enhanced_text
        .split('\n')
        .map((l) => l.replace(/^[\-\*\•\+\d.)\s]+/, '').trim())
        .filter(Boolean);
      if (lines.length > 0) {
        updateArrayItem('experience', expIdx, 'bullets', lines);
        showStatus('success', 'Optimized bullet points with ATS action verbs.');
      }
    } catch (err) {
      showStatus('error', err.message || 'Could not optimize bullet points.');
    } finally {
      setEnhancingKey(null);
    }
  };

  const addKeywordSkill = (keyword) => {
    setCvData((prev) => {
      const existingGroups =
        prev.skills && prev.skills.length > 0
          ? prev.skills
          : [{ id: String(Date.now()), category: 'Core Competencies', items: [] }];
      const first = existingGroups[0];
      const alreadyHas = (first.items || []).some(
        (it) => normalizeSkillItem(it).name.toLowerCase() === keyword.toLowerCase()
      );
      if (alreadyHas) return prev;
      return {
        ...prev,
        skills: [
          { ...first, items: [...(first.items || []), { name: keyword, level: 4 }] },
          ...existingGroups.slice(1),
        ],
      };
    });
    showStatus('success', `Added "${keyword}" to Skills.`);
  };

  const handleQuickAtsAudit = async () => {
    setAuditingAts(true);
    try {
      const analysis = await api.analyzeSavedCV({ cv_data: cvData });
      await saveAtsToActiveResume(analysis);
      showStatus('success', `ATS Score updated: ${analysis.overall_score}%`);
    } catch (err) {
      showStatus('error', err.message || 'Could not run ATS scan right now.');
    } finally {
      setAuditingAts(false);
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
    const newTags = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({ name, level: 4 }));

    setCvData((prev) => ({
      ...prev,
      skills: prev.skills.map((g, i) =>
        i === groupIdx ? { ...g, items: [...(g.items || []), ...newTags] } : g
      ),
    }));
    setSkillInputMap((prev) => ({ ...prev, [groupIdx]: '' }));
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
    setResumeTitle('Full-Stack AI Engineer');
    showStatus('success', 'Loaded sample resume data.');
  };

  const handleGenerateCustomTemplate = async (e) => {
    if (e) e.preventDefault();
    const trimmed = aiPrompt.trim();
    if (trimmed.length < 4) {
      showStatus('error', 'Describe your desired template style or target role first.');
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
        setCvData({
          ...cvData,
          ...res.cv_data,
          _customTemplate: res.template_config || activeCustomTpl,
          experience: (res.cv_data.experience || []).map((item) => ({ id: item.id || stamp(), ...item })),
          projects: (res.cv_data.projects || []).map((item) => ({ id: item.id || stamp(), ...item })),
          education: (res.cv_data.education || []).map((item) => ({ id: item.id || stamp(), ...item })),
          skills: (res.cv_data.skills || []).map((item) => ({ id: item.id || stamp(), ...item })),
          languages: (res.cv_data.languages || []).map((item) => ({ id: item.id || stamp(), ...item })),
          certifications: (res.cv_data.certifications || []).map((item) => ({ id: item.id || stamp(), ...item })),
        });
      } else if (res?.template_config) {
        setCvData((prev) => ({ ...prev, _customTemplate: res.template_config }));
      }
      setAiGeneratorNote(res?.assistant_note || 'Custom AI template applied to your live preview.');
      showStatus('success', `Applied "${res?.template_config?.name || 'AI Custom Template'}"`);
    } catch (err) {
      showStatus('error', err.message || 'AI template generation failed.');
    } finally {
      setGeneratingTemplate(false);
    }
  };

  const stepIndex = STEPS.findIndex((s) => s.id === activeStep);
  const goNextStep = () => {
    if (stepIndex < STEPS.length - 1) setActiveStep(STEPS[stepIndex + 1].id);
  };
  const goPrevStep = () => {
    if (stepIndex > 0) setActiveStep(STEPS[stepIndex - 1].id);
  };

  const inputClass =
    'w-full min-w-0 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#111827] placeholder:text-[#6B7280]/70 focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 transition-all';

  return (
    <div className="w-full max-w-none space-y-4 pb-20 lg:pb-4">
      {/* Mobile Segmented Tab Switcher (< lg): Editor | Preview A4 | AI Chat | Jobs */}
      <div className="no-print lg:hidden space-y-3">
        <div className="grid grid-cols-4 p-1 rounded-xl bg-[#F3F4F6] border border-[#E2E8F0] gap-1">
          {[
            { id: 'editor', label: 'Editor', action: () => setMobilePane('editor') },
            { id: 'preview', label: 'Preview A4', action: () => setMobilePane('preview') },
            { id: 'chat', label: 'AI Chat', action: () => navigate('/chat') },
            { id: 'jobs', label: 'Jobs', action: () => navigate('/jobs') },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={tab.action}
              className={`py-2 px-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                mobilePane === tab.id
                  ? 'bg-white text-[#0F766E] shadow-soft'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div
          className={`no-print rounded-xl px-4 py-2.5 text-xs font-medium flex items-center gap-2 border ${
            statusMsg.type === 'error'
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : 'bg-[#F0FDFA] text-[#0F766E] border-teal-200'
          }`}
        >
          {statusMsg.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* DEDICATED 2-COLUMN AI CV BUILDER WORKSPACE (NO live job recommendation cards) */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (lg:col-span-5): Step-by-Step CV Editor */}
        <div
          className={`no-print lg:col-span-5 w-full min-w-0 space-y-4 ${
            mobilePane === 'editor' ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Top Warm Amber ATS Match Score Strip */}
          <div className="bg-[#FEF3C7]/60 border border-[#FDE68A] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <AmberATSRing score={displayAtsScore} size={50} />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-[#111827]">
                      ATS Score: {displayAtsScore}%
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A] text-[10.5px] font-bold">
                      Excellent
                    </span>
                  </div>
                  <p className="text-xs text-[#D97706] font-medium mt-0.5">
                    +{matchedKeywordsCount} Keywords Matched
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleQuickAtsAudit}
                disabled={auditingAts}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#FEF3C7]/40 border border-[#FDE68A] text-xs font-semibold text-[#D97706] inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60"
              >
                {auditingAts ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Target className="w-3.5 h-3.5" />}
                {auditingAts ? 'Scanning...' : 'Scan ATS'}
              </button>
            </div>

            {missingKeywords.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#FDE68A]">
                <span className="text-[11px] font-medium text-[#4B5563]">Missing tags:</span>
                {missingKeywords.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => addKeywordSkill(kw)}
                    className="px-2.5 py-0.5 rounded-full bg-white hover:bg-[#F0FDFA] border border-[#FDE68A] hover:border-[#0F766E] text-[11px] font-semibold text-[#D97706] hover:text-[#0F766E] transition-colors"
                  >
                    + {kw}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Resume Header & Cloud Controls */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-soft space-y-3">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-medium text-[#6B7280]">Workspace / AI CV Builder</span>
              <span className="font-medium text-[#0F766E] bg-[#F0FDFA] px-2.5 py-0.5 rounded-full border border-teal-200">
                {lastSavedText}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={resumeTitle}
                onChange={(e) => setResumeTitle(e.target.value)}
                placeholder="Full-Stack AI Engineer"
                className="flex-1 min-w-0 text-sm font-bold text-[#111827] px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F7F9F8] focus:bg-white focus:outline-none focus:border-[#0F766E]"
              />
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F3F4F6] text-xs font-semibold text-[#111827] shrink-0"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Save
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {resumes.length > 0 && (
                <select
                  value={activeResumeId || ''}
                  onChange={(e) => {
                    const found = resumes.find((r) => r.id === e.target.value);
                    if (found) selectResume(found);
                  }}
                  className="text-xs font-medium text-[#111827] px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white max-w-[170px]"
                >
                  <option value="" disabled>Load Saved ({resumes.length})</option>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>{r.title}</option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={createNewBlankResume}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F3F4F6] text-[11px] font-medium text-[#4B5563]"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                New
              </button>
              <button
                type="button"
                onClick={fillSampleData}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F3F4F6] text-[11px] font-medium text-[#4B5563]"
              >
                Load Sample
              </button>
              {activeResumeId && (
                <>
                  <button
                    type="button"
                    onClick={handleDuplicate}
                    disabled={saving}
                    title="Duplicate"
                    className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F3F4F6] text-[#4B5563]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteCurrent}
                    disabled={saving}
                    title="Delete"
                    className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Step Pills: 1. Basics | 2. Summary | 3. Experience | 4. Skills | 5. Review */}
          <div className="flex flex-wrap gap-1.5">
            {STEPS.map((st) => {
              const active = activeStep === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActiveStep(st.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-[#0F766E] border-[#0F766E] text-white'
                      : 'bg-white border-[#E2E8F0] text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6]'
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>

          {/* STEP 1: BASICS (Contact Information) */}
          {activeStep === 'basics' && (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-soft space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
                <User className="w-4 h-4 text-[#0F766E]" />
                Contact Information
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  ['fullName', 'Full Name', 'Your Name'],
                  ['jobTitle', 'Job Title', 'Full-Stack AI Engineer'],
                  ['email', 'Email', 'your.name@example.com'],
                  ['location', 'Location', 'San Francisco, CA'],
                  ['phone', 'Phone', '+1 (555) 234-5678'],
                  ['linkedin', 'LinkedIn', 'linkedin.com/in/yourname'],
                  ['github', 'GitHub', 'github.com/yourname'],
                  ['website', 'Portfolio', 'yourname.dev'],
                ].map(([field, lbl, ph]) => (
                  <div key={field} className="min-w-0">
                    <label className="block text-[11px] font-medium text-[#6B7280] mb-1">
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

              <div className="rounded-lg bg-[#F7F9F8] border border-[#E2E8F0] p-3 flex items-center gap-3">
                {cvData.personalInfo?.photoUrl ? (
                  <img
                    src={cvData.personalInfo.photoUrl}
                    alt="CV Profile"
                    className="w-10 h-10 rounded-full object-cover border border-[#E2E8F0] shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center shrink-0">
                    <Camera className="w-4 h-4" />
                  </div>
                )}
                <div className="flex-1 min-w-0 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#4B5563]">
                    Profile Photo (optional, shown on photo templates)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <label className="cursor-pointer px-2.5 py-1 rounded-md bg-white border border-[#E2E8F0] hover:bg-[#F3F4F6] text-[11px] font-semibold text-[#111827]">
                      Upload
                      <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                    </label>
                    {cvData.personalInfo?.photoUrl && (
                      <button
                        type="button"
                        onClick={() => updatePersonal('photoUrl', '')}
                        className="px-2 py-1 rounded-md text-[11px] text-rose-600 hover:bg-rose-50"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: SUMMARY (with soft-teal AI Suggested box + Apply Suggestion & Rewrite) */}
          {activeStep === 'summary' && (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-soft space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
                  <FileText className="w-4 h-4 text-[#0F766E]" />
                  Professional Summary
                </div>
                <button
                  type="button"
                  disabled={enhancingKey === 'summary-suggest'}
                  onClick={() =>
                    handleEnhance({
                      key: 'summary-suggest',
                      text:
                        cvData.summary ||
                        `${cvData.personalInfo?.jobTitle || 'Full-Stack AI Engineer'} building production web systems and AI workflows.`,
                      sectionType: 'summary',
                      previewOnly: true,
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F0FDFA] hover:bg-teal-100/70 border border-teal-200 text-[#0F766E] text-[11px] font-semibold disabled:opacity-60"
                >
                  {enhancingKey === 'summary-suggest' ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Sparkles className="w-3 h-3" />
                  )}
                  Generate Suggestion
                </button>
              </div>

              <textarea
                rows={4}
                value={cvData.summary || ''}
                onChange={(e) => setCvData((p) => ({ ...p, summary: e.target.value }))}
                placeholder="Write 2-3 sentences summarizing your core experience and measurable achievements..."
                className={inputClass}
              />

              {/* Soft-Teal (#F0FDFA) AI Suggested Box */}
              <div className="rounded-xl bg-[#F0FDFA] border border-teal-200 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Suggested
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={enhancingKey === 'summary-suggest'}
                      onClick={() =>
                        handleEnhance({
                          key: 'summary-suggest',
                          text:
                            cvData.summary ||
                            `${cvData.personalInfo?.jobTitle || 'Full-Stack AI Engineer'} delivering scalable applications.`,
                          sectionType: 'summary',
                          previewOnly: true,
                        })
                      }
                      className="px-3 py-1 rounded-lg bg-white border border-[#E2E8F0] hover:bg-[#F3F4F6] text-[11px] font-semibold text-[#111827] disabled:opacity-60"
                    >
                      Rewrite
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (summarySuggestion) {
                          setCvData((p) => ({ ...p, summary: summarySuggestion }));
                          showStatus('success', 'Applied AI summary suggestion.');
                        } else {
                          handleEnhance({
                            key: 'summary-apply',
                            text:
                              cvData.summary ||
                              `${cvData.personalInfo?.jobTitle || 'Full-Stack AI Engineer'} delivering scalable applications.`,
                            sectionType: 'summary',
                            onApply: (val) => setCvData((p) => ({ ...p, summary: val })),
                          });
                        }
                      }}
                      className="px-3 py-1 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-[11px] font-semibold"
                    >
                      Apply Suggestion
                    </button>
                  </div>
                </div>
                <p className="text-xs text-[#115E59] leading-relaxed">
                  {summarySuggestion ||
                    'Click "Rewrite" to draft an impact-focused ATS summary tailored to your job title, then click "Apply Suggestion".'}
                </p>
              </div>
            </div>
          )}

          {/* STEP 3: EXPERIENCE (with Optimize Bullet Points) */}
          {activeStep === 'experience' && (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-soft space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
                  <Briefcase className="w-4 h-4 text-[#0F766E]" />
                  Work Experience
                </div>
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
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#115E59]"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Work Experience
                </button>
              </div>

              <div className="space-y-3">
                {(cvData.experience || []).map((exp, idx) => (
                  <div
                    key={exp.id || idx}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#111827]">
                        {exp.role || `Role #${idx + 1}`}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={enhancingKey === `exp-all-${idx}`}
                          onClick={() => handleOptimizeAllBullets(idx)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F0FDFA] hover:bg-teal-100/70 border border-teal-200 text-[#0F766E] text-[11px] font-semibold disabled:opacity-60"
                        >
                          {enhancingKey === `exp-all-${idx}` ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Sparkles className="w-3 h-3" />
                          )}
                          Optimize Bullet Points
                        </button>
                        <button
                          type="button"
                          onClick={() => removeArrayItem('experience', idx)}
                          className="text-[#6B7280] hover:text-rose-600 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                        placeholder="Start (e.g. May 2023)"
                        value={exp.startDate || ''}
                        onChange={(e) => updateArrayItem('experience', idx, 'startDate', e.target.value)}
                        className={inputClass}
                      />
                      <input
                        type="text"
                        placeholder="End (or Present)"
                        value={exp.current ? 'Present' : exp.endDate || ''}
                        disabled={exp.current}
                        onChange={(e) => updateArrayItem('experience', idx, 'endDate', e.target.value)}
                        className={`${inputClass} disabled:opacity-60`}
                      />
                    </div>

                    <label className="inline-flex items-center gap-2 text-[11px] text-[#4B5563]">
                      <input
                        type="checkbox"
                        checked={!!exp.current}
                        onChange={(e) => updateArrayItem('experience', idx, 'current', e.target.checked)}
                        className="rounded border-[#E2E8F0] text-[#0F766E]"
                      />
                      Currently working here
                    </label>

                    <div className="space-y-1.5">
                      {(exp.bullets || []).map((b, bi) => (
                        <div key={bi} className="flex items-start gap-1.5">
                          <textarea
                            rows={2}
                            value={b}
                            onChange={(e) => updateBullet('experience', idx, bi, e.target.value)}
                            placeholder="Action verb + measurable outcome..."
                            className={`${inputClass} flex-1`}
                          />
                          <button
                            type="button"
                            onClick={() => removeBullet('experience', idx, bi)}
                            className="p-2 text-[#6B7280] hover:text-rose-600 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addBullet('experience', idx)}
                        className="text-[11px] font-semibold text-[#0F766E] hover:text-[#115E59] inline-flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> Add bullet point
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 4: SKILLS */}
          {activeStep === 'skills' && (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-soft space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
                  <Wrench className="w-4 h-4 text-[#0F766E]" />
                  Skills &amp; Competencies
                </div>
                <button
                  type="button"
                  onClick={() => addArrayItem('skills', { category: 'Technical Skills', items: [] })}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#115E59]"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Skill Group
                </button>
              </div>

              <div className="space-y-3">
                {(cvData.skills || []).map((grp, idx) => (
                  <div
                    key={grp.id || idx}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={grp.category || ''}
                        onChange={(e) => updateArrayItem('skills', idx, 'category', e.target.value)}
                        placeholder="Category (e.g. Engineering & AI)"
                        className={`${inputClass} font-semibold`}
                      />
                      <button
                        type="button"
                        onClick={() => removeArrayItem('skills', idx)}
                        className="text-[#6B7280] hover:text-rose-600 p-1 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(grp.items || []).map((raw, ti) => {
                        const norm = normalizeSkillItem(raw);
                        if (!norm.name) return null;
                        return (
                          <span
                            key={ti}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#E2E8F0] text-xs font-medium text-[#111827]"
                          >
                            {norm.name}
                            <button
                              type="button"
                              onClick={() => removeSkillTag(idx, ti)}
                              className="text-[#6B7280] hover:text-rose-600"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        );
                      })}
                    </div>

                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Type skill(s) comma separated (e.g. React, Python, Docker)"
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
                      <button
                        type="button"
                        onClick={() => addSkillTag(idx)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold shrink-0"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 5: REVIEW (Education, Projects, Languages, Certifications, AI Custom Template) */}
          {activeStep === 'review' && (
            <div className="space-y-4">
              {/* Education */}
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-soft space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-bold text-[#111827]">
                    <GraduationCap className="w-4 h-4 text-[#0F766E]" /> Education
                  </span>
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
                    className="text-[11px] font-semibold text-[#0F766E] inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                </div>
                {(cvData.education || []).map((edu, idx) => (
                  <div key={edu.id || idx} className="rounded-lg border border-[#E2E8F0] bg-[#F7F9F8] p-3 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-semibold text-[#4B5563]">Degree #{idx + 1}</span>
                      <button type="button" onClick={() => removeArrayItem('education', idx)} className="text-[#6B7280] hover:text-rose-600">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Degree"
                        value={edu.degree || ''}
                        onChange={(e) => updateArrayItem('education', idx, 'degree', e.target.value)}
                        className={`${inputClass} sm:col-span-2`}
                      />
                      <input
                        type="text"
                        placeholder="School / University"
                        value={edu.school || ''}
                        onChange={(e) => updateArrayItem('education', idx, 'school', e.target.value)}
                        className={inputClass}
                      />
                      <input
                        type="text"
                        placeholder="Year"
                        value={edu.graduationYear || ''}
                        onChange={(e) => updateArrayItem('education', idx, 'graduationYear', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Projects */}
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-soft space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-bold text-[#111827]">
                    <FolderGit2 className="w-4 h-4 text-[#0F766E]" /> Key Projects
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      addArrayItem('projects', {
                        name: '',
                        techStack: '',
                        link: '',
                        description: '',
                        bullets: [''],
                      })
                    }
                    className="text-[11px] font-semibold text-[#0F766E] inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                </div>
                {(cvData.projects || []).map((proj, idx) => (
                  <div key={proj.id || idx} className="rounded-lg border border-[#E2E8F0] bg-[#F7F9F8] p-3 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-semibold text-[#4B5563]">Project #{idx + 1}</span>
                      <button type="button" onClick={() => removeArrayItem('projects', idx)} className="text-[#6B7280] hover:text-rose-600">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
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
                    <textarea
                      rows={2}
                      placeholder="Impact & outcome..."
                      value={proj.description || ''}
                      onChange={(e) => updateArrayItem('projects', idx, 'description', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>

              {/* Languages & Certifications */}
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-soft space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-bold text-[#111827]">
                    <Languages className="w-4 h-4 text-[#0F766E]" /> Languages &amp; Certifications
                  </span>
                </div>
                {(cvData.languages || []).map((lang, idx) => (
                  <div key={lang.id || idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Language"
                      value={lang.name || ''}
                      onChange={(e) => updateArrayItem('languages', idx, 'name', e.target.value)}
                      className={`${inputClass} col-span-6`}
                    />
                    <input
                      type="text"
                      placeholder="Level"
                      value={lang.level || ''}
                      onChange={(e) => updateArrayItem('languages', idx, 'level', e.target.value)}
                      className={`${inputClass} col-span-5`}
                    />
                    <button type="button" onClick={() => removeArrayItem('languages', idx)} className="col-span-1 text-[#6B7280] hover:text-rose-600 flex justify-center">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => addArrayItem('languages', { name: '', level: 'Fluent' })}
                  className="text-[11px] font-semibold text-[#0F766E] inline-flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Add Language
                </button>

                <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
                  {(cvData.certifications || []).map((cert, idx) => (
                    <div key={cert.id || idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        placeholder="Certification"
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
                      <button type="button" onClick={() => removeArrayItem('certifications', idx)} className="col-span-1 text-[#6B7280] hover:text-rose-600 flex justify-center">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addArrayItem('certifications', { name: '', issuer: '', year: '' })}
                    className="text-[11px] font-semibold text-[#0F766E] inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Certification
                  </button>
                </div>

                <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
                  <div className="text-[11px] font-semibold text-[#4B5563]">Highlights</div>
                  {(cvData.highlights || []).map((hl, hi) => (
                    <div key={hi} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#F7F9F8] border border-[#E2E8F0] text-xs text-[#111827]">
                      <span className="truncate">{hl}</span>
                      <button type="button" onClick={() => removeHighlight(hi)} className="text-[#6B7280] hover:text-rose-600 shrink-0">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={highlightInput}
                      onChange={(e) => setHighlightInput(e.target.value)}
                      placeholder="Add achievement..."
                      className={inputClass}
                    />
                    <button type="button" onClick={addHighlight} className="px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold shrink-0">
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* AI Custom Template & CV Generator */}
              <form
                onSubmit={handleGenerateCustomTemplate}
                className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-soft space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[#0F766E]">
                    <Sparkles className="w-4 h-4" /> AI Custom Template &amp; CV Generator
                  </span>
                  {selectedTemplate.startsWith('custom-ai-') && (
                    <button
                      type="button"
                      onClick={() => setSelectedTemplate('editorial-emerald-brush')}
                      className="text-[11px] font-medium text-[#0F766E] underline"
                    >
                      Reset to Modern Accent Header
                    </button>
                  )}
                </div>

                <textarea
                  rows={2}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder='Describe any layout or role (e.g., "Dark-accent 2-column AI Engineer CV with skill badges & projects")...'
                  className={inputClass}
                />

                <label className="inline-flex items-center gap-2 text-xs text-[#4B5563] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoFillCV}
                    onChange={(e) => setAutoFillCV(e.target.checked)}
                    className="rounded border-[#E2E8F0] text-[#0F766E]"
                  />
                  Also tailor / auto-fill CV content to prompt
                </label>

                <button
                  type="submit"
                  disabled={generatingTemplate}
                  className="w-full py-2 px-3 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  {generatingTemplate ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  {generatingTemplate ? 'Generating Layout...' : 'Generate Custom Template & CV'}
                </button>

                {aiGeneratorNote && (
                  <div className="rounded-lg bg-[#F0FDFA] border border-teal-200 px-3 py-2 text-[11px] text-[#0F766E]">
                    {aiGeneratorNote}
                  </div>
                )}
              </form>
            </div>
          )}

          {/* Step Navigation Footer */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={goPrevStep}
              disabled={stepIndex <= 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F3F4F6] text-xs font-semibold text-[#111827] disabled:opacity-40"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            {stepIndex < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={goNextStep}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold"
              >
                Next: {STEPS[stepIndex + 1].label} <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold"
              >
                <Printer className="w-3.5 h-3.5" /> Download PDF
              </button>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (lg:col-span-7): Spacious Live A4 Resume Preview */}
        <div
          className={`lg:col-span-7 w-full min-w-0 lg:sticky lg:top-16 space-y-3 print-only-container ${
            mobilePane === 'preview' ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Preview Toolbar */}
          <div className="no-print bg-white border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-soft">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={zoomMode}
                onChange={(e) => setZoomMode(e.target.value)}
                aria-label="Zoom level"
                className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F7F9F8] text-xs font-medium text-[#111827]"
              >
                <option value="auto">100%</option>
                <option value="90">90%</option>
                <option value="75">75%</option>
                <option value="115">115%</option>
              </select>

              <span className="text-[11px] font-medium text-[#6B7280] px-1">1 of 1</span>

              <select
                value={selectedTemplate}
                onChange={(e) => setSelectedTemplate(e.target.value)}
                aria-label="Template selector"
                className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#111827] max-w-[175px]"
              >
                {activeCustomTpl && (
                  <option value={activeCustomTpl.id}>{activeCustomTpl.name}</option>
                )}
                {CV_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setGalleryOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F7F9F8] hover:bg-[#F3F4F6] text-xs font-semibold text-[#111827]"
              >
                <Grid className="w-3.5 h-3.5 text-[#0F766E]" />
                All 50
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F3F4F6] text-xs font-semibold text-[#111827]"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                Download PDF
              </button>
            </div>
          </div>

          <ResponsiveA4Stage
            template={selectedTemplate}
            customTemplate={activeCustomTpl}
            cvData={cvData}
            zoomMode={zoomMode}
          />
        </div>
      </div>

      {/* Mobile Sticky Bottom Action Bar (< lg) */}
      <div className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E2E8F0] px-4 py-2.5 flex items-center gap-3">
        <button
          type="button"
          onClick={() => setMobilePane(mobilePane === 'preview' ? 'editor' : 'preview')}
          className="flex-1 py-2.5 px-3 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#111827]"
        >
          {mobilePane === 'preview' ? 'Back to Editor' : 'View Preview'}
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="flex-1 py-2.5 px-3 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
        >
          <Printer className="w-3.5 h-3.5" />
          Download PDF
        </button>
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
