import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Map,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Youtube,
  FileCode2,
  ExternalLink,
  Save,
  Trash2,
  Loader2,
  Clock,
  Rocket,
  AlertCircle,
  FileText,
  Upload,
  X,
  RefreshCw,
} from 'lucide-react';
import { api } from '../lib/api';
import { extractFlatSkills } from '../lib/defaultCV';
import { useCareer } from '../context/CareerContext';

function ResourceBadge({ res }) {
  const icon =
    res.type === 'video' ? (
      <Youtube className="w-3.5 h-3.5 text-rose-600 shrink-0" />
    ) : res.type === 'docs' ? (
      <FileCode2 className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
    ) : (
      <BookOpen className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
    );

  return (
    <a
      href={res.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-start justify-between gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F7F9F8] hover:border-[#0F766E] hover:bg-[#F0FDFA]/40 p-3 transition-colors"
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <div className="mt-0.5">{icon}</div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#111827] group-hover:text-[#0F766E] truncate">
            {res.title}
          </div>
          <div className="text-[10.5px] text-[#6B7280] truncate">
            {res.source} &bull; {res.type}
          </div>
        </div>
      </div>
      <ExternalLink className="w-3.5 h-3.5 text-[#6B7280] group-hover:text-[#0F766E] shrink-0 mt-0.5" />
    </a>
  );
}

export default function RoadmapPage() {
  const {
    resumes,
    activeResumeId,
    cvData,
    roadmaps,
    activeRoadmap,
    setActiveRoadmap,
    targetRole,
    setTargetRole,
    saveRoadmapToCloud,
    deleteRoadmap,
  } = useCareer();

  const [cvSource, setCvSource] = useState('built'); // 'built' | 'upload'
  const [selectedBuiltId, setSelectedBuiltId] = useState(() => activeResumeId || '__draft__');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [parsedUpload, setParsedUpload] = useState(null); // { filename, cv_text, detected_role, detected_skills }
  const [parsingUpload, setParsingUpload] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const [roleInput, setRoleInput] = useState(targetRole || '');
  const [jdInput, setJdInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saveToast, setSaveToast] = useState('');

  useEffect(() => {
    if (activeResumeId && selectedBuiltId === '__draft__' && resumes.some((r) => r.id === activeResumeId)) {
      setSelectedBuiltId(activeResumeId);
    }
  }, [activeResumeId, resumes, selectedBuiltId]);

  const selectedBuiltCv = useMemo(() => {
    if (selectedBuiltId === '__draft__') return cvData;
    const found = resumes.find((r) => r.id === selectedBuiltId);
    return found?.cv_data || cvData;
  }, [selectedBuiltId, resumes, cvData]);

  const builtSkills = useMemo(() => extractFlatSkills(selectedBuiltCv), [selectedBuiltCv]);

  const activeSkills =
    cvSource === 'upload' ? parsedUpload?.detected_skills || [] : builtSkills;

  const processSelectedFile = async (file) => {
    if (!file) return;
    const ext = file.name.toLowerCase();
    if (!['.pdf', '.docx', '.doc', '.txt'].some((suffix) => ext.endsWith(suffix))) {
      setError('Unsupported file format. Please upload a .pdf, .docx, .doc, or .txt resume.');
      return;
    }

    setError('');
    setUploadedFile(file);
    setParsingUpload(true);
    try {
      const parsed = await api.parseRoadmapCV(file);
      setParsedUpload(parsed);
      if (!roleInput.trim() && parsed?.detected_role) {
        setRoleInput(parsed.detected_role);
      }
    } catch (err) {
      setParsedUpload(null);
      setError(err.message || 'Could not parse the uploaded CV file.');
    } finally {
      setParsingUpload(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const clearUploadedCV = () => {
    setUploadedFile(null);
    setParsedUpload(null);
    setError('');
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!roleInput.trim()) {
      setError('Please enter a Target Job Role (e.g. Full-Stack AI Engineer).');
      return;
    }
    if (cvSource === 'upload' && !uploadedFile) {
      setError('Please upload your CV file (PDF/DOCX/TXT) or switch to "Use Built CV".');
      return;
    }

    setError('');
    setSaveToast('');
    setLoading(true);
    try {
      let res;
      if (cvSource === 'upload') {
        if (parsedUpload?.cv_text) {
          res = await api.generateRoadmap({
            target_role: roleInput.trim(),
            job_description: jdInput.trim() || null,
            current_skills: parsedUpload.detected_skills || [],
            cv_text: parsedUpload.cv_text,
          });
        } else {
          res = await api.generateRoadmapFromUpload(uploadedFile, {
            target_role: roleInput.trim(),
            job_description: jdInput.trim(),
          });
        }
      } else {
        res = await api.generateRoadmap({
          target_role: roleInput.trim(),
          job_description: jdInput.trim() || null,
          current_skills: builtSkills,
          cv_data: selectedBuiltCv,
        });
      }
      setTargetRole(res.target_role);
      setActiveRoadmap(res);
    } catch (err) {
      setError(err.message || 'Failed to generate skill gap roadmap.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!activeRoadmap) return;
    setSaving(true);
    setError('');
    try {
      await saveRoadmapToCloud(activeRoadmap, jdInput);
      setSaveToast('Roadmap saved to Supabase cloud!');
      setTimeout(() => setSaveToast(''), 3500);
    } catch (err) {
      setError(err.message || 'Could not save roadmap.');
    } finally {
      setSaving(false);
    }
  };

  const matchedSkills = activeRoadmap?.matched_skills || activeRoadmap?.skills_have || [];

  return (
    <div className="w-full max-w-none space-y-6">
      <div className="w-full min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#6B7280] mb-1">Workspace / Skill Gap Analyzer</div>
          <h1 className="text-2xl font-bold text-[#111827]">
            Skill Gap Analyzer &amp; Learning Roadmap
          </h1>
          <p className="text-sm text-[#4B5563] mt-0.5">
            Compare your built or uploaded CV against any target role to uncover missing skills and follow a week-by-week learning plan.
          </p>
        </div>

        {roadmaps.length > 0 && (
          <div className="flex items-center gap-2">
            <select
              value={activeRoadmap?.id || ''}
              onChange={(e) => {
                const found = roadmaps.find((r) => r.id === e.target.value);
                if (found) setActiveRoadmap(found);
              }}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#111827]"
            >
              <option value="" disabled>
                Saved Roadmaps ({roadmaps.length})
              </option>
              {roadmaps.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.target_role}
                </option>
              ))}
            </select>
            {activeRoadmap?.id && (
              <button
                type="button"
                onClick={() => deleteRoadmap(activeRoadmap.id)}
                title="Delete saved roadmap"
                className="p-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      <form
        onSubmit={handleGenerate}
        className="rounded-xl bg-white border border-[#E2E8F0] p-5 shadow-soft space-y-5"
      >
        {/* Dual CV Source Segmented Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
          <div>
            <div className="text-xs font-semibold text-[#111827]">Select Resume Source</div>
            <p className="text-[11px] text-[#6B7280] mt-0.5">
              Analyze skills directly from your CareerPilot AI CV or upload a previously built resume.
            </p>
          </div>
          <div className="inline-flex p-1 rounded-lg bg-[#F3F4F6] border border-[#E2E8F0] shrink-0">
            <button
              type="button"
              onClick={() => {
                setCvSource('built');
                setError('');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-all ${
                cvSource === 'built'
                  ? 'bg-white text-[#0F766E] shadow-soft'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Use Built CV
            </button>
            <button
              type="button"
              onClick={() => {
                setCvSource('upload');
                setError('');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-all ${
                cvSource === 'upload'
                  ? 'bg-white text-[#0F766E] shadow-soft'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Your CV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Selected CV Source + Skills Preview + Target Role */}
          <div className="lg:col-span-5 min-w-0 space-y-4">
            {cvSource === 'built' ? (
              <div className="rounded-lg bg-[#F7F9F8] border border-[#E2E8F0] p-3.5 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                    Choose Built / Saved CV
                  </label>
                  <select
                    value={selectedBuiltId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedBuiltId(nextId);
                      const row = resumes.find((r) => r.id === nextId);
                      const nextTitle = row?.cv_data?.personalInfo?.jobTitle || cvData?.personalInfo?.jobTitle;
                      if (!roleInput.trim() && nextTitle) {
                        setRoleInput(nextTitle);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#111827] focus:outline-none focus:border-[#0F766E]"
                  >
                    <option value="__draft__">
                      Active CV Builder Draft ({cvData?.personalInfo?.jobTitle || 'Current Workspace CV'})
                    </option>
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title || 'Saved CV'}{' '}
                        {r.cv_data?.personalInfo?.jobTitle ? `— ${r.cv_data.personalInfo.jobTitle}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="text-[11px] font-semibold text-[#111827] mb-1.5">
                    Auto-Detected CV Skills ({activeSkills.length})
                  </div>
                  {activeSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {activeSkills.slice(0, 12).map((sk, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-full bg-white border border-[#E2E8F0] text-[10.5px] font-medium text-[#4B5563]"
                        >
                          {sk}
                        </span>
                      ))}
                      {activeSkills.length > 12 && (
                        <span className="text-[10.5px] text-[#6B7280] self-center">
                          +{activeSkills.length - 12} more
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#6B7280]">
                      No skills found on this built CV yet. Add skills in AI CV Builder or upload a resume.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-[#F7F9F8] border border-[#E2E8F0] p-3.5 space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.doc,.txt"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {!uploadedFile ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                    }}
                    className={`cursor-pointer rounded-lg border-2 border-dashed p-5 text-center transition-colors ${
                      isDragging
                        ? 'border-[#0F766E] bg-[#F0FDFA]'
                        : 'border-[#CBD5E1] bg-white hover:border-[#0F766E] hover:bg-[#F0FDFA]/40'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center mx-auto mb-2">
                      <Upload className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-semibold text-[#111827]">
                      Drop your previously built CV here, or click to browse
                    </div>
                    <div className="text-[11px] text-[#6B7280] mt-1">
                      Supports PDF, DOCX, DOC, or TXT files
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg bg-white border border-[#E2E8F0] p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-md bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center shrink-0">
                          {parsingUpload ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <FileText className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#111827] truncate">
                            {uploadedFile.name}
                          </div>
                          <div className="text-[10.5px] text-[#6B7280]">
                            {parsingUpload
                              ? 'Extracting skills and experience...'
                              : `${activeSkills.length} skills extracted`}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          title="Replace CV file"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E2E8F0] bg-[#F7F9F8] hover:bg-[#F3F4F6] text-[11px] font-medium text-[#4B5563]"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={clearUploadedCV}
                          title="Clear uploaded file"
                          aria-label="Clear uploaded file"
                          className="p-1 rounded-md border border-[#E2E8F0] text-[#6B7280] hover:text-rose-600 hover:bg-rose-50"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {!parsingUpload && activeSkills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#E2E8F0]">
                        {activeSkills.slice(0, 12).map((sk, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-full bg-[#F0FDFA] border border-teal-200 text-[10.5px] font-medium text-[#0F766E]"
                          >
                            {sk}
                          </span>
                        ))}
                        {activeSkills.length > 12 && (
                          <span className="text-[10.5px] text-[#6B7280] self-center">
                            +{activeSkills.length - 12} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Target Job Role
              </label>
              <input
                type="text"
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value)}
                placeholder="Full-Stack AI Engineer"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#0F766E]"
              />
            </div>
          </div>

          {/* Right Column: Job Description + Analyze CTA */}
          <div className="lg:col-span-7 min-w-0 flex flex-col justify-between gap-3">
            <div className="flex-1 flex flex-col">
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Paste Target Job Description (Optional)
              </label>
              <textarea
                rows={6}
                value={jdInput}
                onChange={(e) => setJdInput(e.target.value)}
                placeholder="Paste a real job posting to tailor the skill-gap comparison, priority gaps, and weekly learning projects..."
                className="w-full flex-1 px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              {activeRoadmap && !activeRoadmap.id && (
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white hover:bg-[#F3F4F6] border border-[#E2E8F0] text-[#111827] text-xs font-semibold transition-colors disabled:opacity-60"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  Save Roadmap to Cloud
                </button>
              )}
              <button
                type="submit"
                disabled={loading || parsingUpload}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold transition-colors disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Analyzing Gaps &amp; Fetching Resources...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Analyze Skill Gap
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {saveToast && (
        <div className="rounded-lg bg-[#FEF3C7] border border-[#FDE68A] px-4 py-3 flex items-center gap-2 text-xs font-medium text-[#D97706]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {saveToast}
        </div>
      )}

      {loading ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-32 rounded-xl bg-white border border-[#E2E8F0] p-6" />
          <div className="h-48 rounded-xl bg-white border border-[#E2E8F0] p-6" />
        </div>
      ) : activeRoadmap ? (
        <div className="space-y-6">
          <div className="rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#D97706]">
                Role Readiness Assessment
              </div>
              <h2 className="text-xl font-bold text-[#111827] mt-0.5">
                {activeRoadmap.target_role}
              </h2>
              {activeRoadmap.summary && (
                <p className="text-xs sm:text-sm text-[#4B5563] mt-1.5 max-w-3xl leading-relaxed">
                  {activeRoadmap.summary}
                </p>
              )}
            </div>
            {activeRoadmap.readiness_score !== undefined && (
              <div className="px-5 py-3 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-center shrink-0">
                <div className="text-2xl font-bold text-[#D97706]">
                  {activeRoadmap.readiness_score}%
                </div>
                <div className="text-[11px] font-semibold text-[#D97706]">Current Fit</div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-soft">
              <h3 className="text-xs font-bold text-[#0F766E] uppercase tracking-wider flex items-center gap-2 mb-4">
                <CheckCircle2 className="w-4 h-4" />
                Matched Skills ({matchedSkills.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {matchedSkills.length > 0 ? (
                  matchedSkills.map((sk, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-full bg-[#F0FDFA] border border-teal-200 text-[#0F766E] text-xs font-semibold"
                    >
                      {sk}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-[#6B7280]">
                    No matching skills detected yet — follow Week 1 below to build your foundation.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-soft">
              <h3 className="text-xs font-bold text-[#D97706] uppercase tracking-wider flex items-center gap-2 mb-4">
                <AlertTriangle className="w-4 h-4" />
                Missing Critical Skills ({(activeRoadmap.missing_skills || []).length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {(activeRoadmap.missing_skills || []).map((item, idx) => {
                  const skillName = typeof item === 'string' ? item : item.skill;
                  const priority = typeof item === 'string' ? 'high' : item.priority;
                  const pillClass =
                    priority === 'critical'
                      ? 'bg-[#FEF3C7] border-[#FDE68A] text-[#D97706]'
                      : 'bg-[#FEF3C7]/60 border-[#FDE68A] text-[#B45309]';
                  return (
                    <span
                      key={idx}
                      title={typeof item === 'object' ? item.reason : ''}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${pillClass}`}
                    >
                      + {skillName}
                      <span className="text-[10px] uppercase opacity-75">({priority})</span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#111827] flex items-center gap-2">
              <Map className="w-5 h-5 text-[#0F766E]" />
              Recommended Learning Steps
            </h3>

            <div className="relative space-y-4 border-l-2 border-[#E2E8F0] pl-5 ml-2">
              {(activeRoadmap.weekly_plan || []).map((step, idx) => (
                <div
                  key={idx}
                  className="relative rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-soft space-y-4"
                >
                  <span className="w-3 h-3 rounded-full bg-[#0F766E] ring-4 ring-[#F7F9F8] absolute -left-[27px] top-7" />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 rounded-lg bg-[#F0FDFA] text-[#0F766E] text-xs font-bold">
                        Week {step.week}
                      </span>
                      <h4 className="text-base font-bold text-[#111827]">{step.title}</h4>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563] bg-[#F7F9F8] border border-[#E2E8F0] px-3 py-1 rounded-full">
                      <Clock className="w-3.5 h-3.5 text-[#0F766E]" />
                      ~{step.estimated_hours || 10} hrs
                    </span>
                  </div>

                  {step.focus_skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {step.focus_skills.map((fs, fsi) => (
                        <span
                          key={fsi}
                          className="px-2.5 py-0.5 rounded-md bg-[#F3F4F6] text-[#4B5563] text-[11px] font-semibold"
                        >
                          {fs}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-6 space-y-3">
                      <div>
                        <div className="text-xs font-bold text-[#111827] uppercase tracking-wider mb-1.5">
                          Topics to Master
                        </div>
                        <ul className="list-disc pl-4 space-y-1 text-xs text-[#4B5563]">
                          {(step.topics || []).map((t, ti) => (
                            <li key={ti}>{t}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] p-3.5">
                        <div className="text-[11px] font-bold text-[#0F766E] uppercase tracking-wider flex items-center gap-1.5 mb-1">
                          <Rocket className="w-3.5 h-3.5" />
                          Hands-On Mini Project
                        </div>
                        <p className="text-xs text-[#111827] leading-relaxed">{step.mini_project}</p>
                      </div>
                    </div>

                    <div className="lg:col-span-6 space-y-2">
                      <div className="text-xs font-bold text-[#111827] uppercase tracking-wider">
                        Live Curated Resources
                      </div>
                      {step.resources?.length > 0 ? (
                        <div className="space-y-2">
                          {step.resources.map((res, ri) => (
                            <ResourceBadge key={ri} res={res} />
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-lg border border-dashed border-[#E2E8F0] p-4 text-xs text-[#6B7280]">
                          No external links returned for this week&apos;s focus skills.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-white border border-dashed border-[#E2E8F0] p-12 text-center shadow-soft">
          <div className="w-11 h-11 rounded-xl bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center mx-auto mb-3">
            <Map className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-[#111827]">
            Analyze Your Skill Gap
          </h3>
          <p className="text-xs text-[#6B7280] mt-1 max-w-md mx-auto">
            Select your built CV or upload an existing resume above, enter your target role, and click &ldquo;Analyze Skill Gap&rdquo; to uncover missing skills and weekly steps.
          </p>
        </div>
      )}
    </div>
  );
}
