import { useState } from 'react';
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
    cvData,
    roadmaps,
    activeRoadmap,
    setActiveRoadmap,
    targetRole,
    setTargetRole,
    saveRoadmapToCloud,
    deleteRoadmap,
  } = useCareer();

  const [roleInput, setRoleInput] = useState(targetRole || '');
  const [jdInput, setJdInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saveToast, setSaveToast] = useState('');

  const currentSkills = extractFlatSkills(cvData);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!roleInput.trim()) {
      setError('Please enter a Target Job Role (e.g. Full-Stack AI Engineer).');
      return;
    }
    setError('');
    setSaveToast('');
    setLoading(true);
    try {
      const res = await api.generateRoadmap({
        target_role: roleInput.trim(),
        job_description: jdInput.trim() || null,
        current_skills: currentSkills,
        cv_data: cvData,
      });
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
          <div className="text-xs font-medium text-[#6B7280] mb-1">Workspace / Skill Roadmap</div>
          <h1 className="text-2xl font-bold text-[#111827]">
            Skill Gap Analyzer &amp; Learning Roadmap
          </h1>
          <p className="text-sm text-[#4B5563] mt-0.5">
            Compare your CV against any target role and get a week-by-week timeline with curated learning resources.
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
        className="rounded-xl bg-white border border-[#E2E8F0] p-5 shadow-soft space-y-4"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 min-w-0 space-y-3">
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

            <div className="rounded-lg bg-[#F7F9F8] border border-[#E2E8F0] p-3">
              <div className="text-[11px] font-semibold text-[#111827] mb-1.5">
                Detected CV Skills ({currentSkills.length})
              </div>
              {currentSkills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {currentSkills.slice(0, 12).map((sk, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-full bg-white border border-[#E2E8F0] text-[10.5px] font-medium text-[#4B5563]"
                    >
                      {sk}
                    </span>
                  ))}
                  {currentSkills.length > 12 && (
                    <span className="text-[10.5px] text-[#6B7280]">
                      +{currentSkills.length - 12} more
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-[11px] text-[#6B7280]">
                  Add skills in the CV Builder or enter your target role to benchmark from scratch.
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 min-w-0 flex flex-col justify-between gap-3">
            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Paste Target Job Description (Optional)
              </label>
              <textarea
                rows={4}
                value={jdInput}
                onChange={(e) => setJdInput(e.target.value)}
                placeholder="Paste a real job posting to tailor the skill-gap comparison and weekly projects..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#0F766E]"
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
                disabled={loading}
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
                    Generate Skill Roadmap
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
              <h3 className="text-xs font-bold text-[#D97706] uppercase tracking-wider flex items-center gap-2 mb-4">
                <CheckCircle2 className="w-4 h-4" />
                Matched Skills ({matchedSkills.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {matchedSkills.length > 0 ? (
                  matchedSkills.map((sk, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[#D97706] text-xs font-semibold"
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
              <h3 className="text-xs font-bold text-amber-700 uppercase tracking-wider flex items-center gap-2 mb-4">
                <AlertTriangle className="w-4 h-4" />
                Missing Skills / Skill Gap ({(activeRoadmap.missing_skills || []).length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {(activeRoadmap.missing_skills || []).map((item, idx) => {
                  const skillName = typeof item === 'string' ? item : item.skill;
                  const priority = typeof item === 'string' ? 'high' : item.priority;
                  const pillClass =
                    priority === 'critical'
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'bg-amber-50 border-amber-200 text-amber-800';
                  return (
                    <span
                      key={idx}
                      title={typeof item === 'object' ? item.reason : ''}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${pillClass}`}
                    >
                      {skillName}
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
              Interactive Weekly Learning Timeline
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
            Generate Your Personalized Skill Roadmap
          </h3>
          <p className="text-xs text-[#6B7280] mt-1 max-w-md mx-auto">
            Enter a target job role above to compare against your CV skills, identify missing competencies, and receive weekly milestones with real learning links.
          </p>
        </div>
      )}
    </div>
  );
}
