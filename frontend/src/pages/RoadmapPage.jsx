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
      <Youtube className="w-3.5 h-3.5 text-rose-400 shrink-0" />
    ) : res.type === 'docs' ? (
      <FileCode2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
    ) : (
      <BookOpen className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
    );

  return (
    <a
      href={res.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-start justify-between gap-2.5 rounded-xl border border-white/10 bg-[#090D16]/70 hover:border-emerald-400/50 hover:bg-emerald-500/10 p-3 transition-all"
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <div className="mt-0.5">{icon}</div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-white group-hover:text-emerald-300 truncate">
            {res.title}
          </div>
          <div className="text-[10.5px] text-slate-400 truncate">
            {res.source} &bull; {res.type}
          </div>
        </div>
      </div>
      <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-300 shrink-0 mt-0.5" />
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
          <h1 className="font-display text-2xl font-bold text-white">
            Skill Gap Analyzer &amp; Learning Roadmap
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Compare your CV against any target role and get a week-by-week timeline with live SerpApi tutorials &amp; docs.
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
              className="px-3 py-2 rounded-xl border border-white/10 bg-[#111827] text-xs font-semibold text-white"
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
                className="p-2 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      <form
        onSubmit={handleGenerate}
        className="rounded-2xl bg-[#111827]/75 backdrop-blur-xl border border-white/10 p-5 space-y-4"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Target Job Role
              </label>
              <input
                type="text"
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value)}
                placeholder="e.g. Full-Stack AI Engineer, Cloud Architect"
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#090D16] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="rounded-xl bg-[#090D16] border border-white/10 p-3">
              <div className="text-[11px] font-semibold text-slate-300 mb-1.5">
                Detected CV Skills ({currentSkills.length})
              </div>
              {currentSkills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {currentSkills.slice(0, 12).map((sk, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-[10.5px] font-medium text-slate-200"
                    >
                      {sk}
                    </span>
                  ))}
                  {currentSkills.length > 12 && (
                    <span className="text-[10.5px] text-slate-500">
                      +{currentSkills.length - 12} more
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-[11px] text-slate-500">
                  Add skills in the CV Builder or enter your target role to benchmark from scratch.
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Paste Target Job Description (Optional)
              </label>
              <textarea
                rows={4}
                value={jdInput}
                onChange={(e) => setJdInput(e.target.value)}
                placeholder="Paste a real job posting to tailor the skill-gap comparison and weekly projects..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#090D16] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              {activeRoadmap && !activeRoadmap.id && (
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-white text-xs font-semibold transition-colors disabled:opacity-60"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  Save Roadmap to Cloud
                </button>
              )}
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 text-xs font-bold shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-60"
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
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {saveToast && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 flex items-center gap-2 text-xs font-medium text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {saveToast}
        </div>
      )}

      {loading ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-32 rounded-2xl bg-[#111827]/75 border border-white/10 p-6" />
          <div className="h-48 rounded-2xl bg-[#111827]/75 border border-white/10 p-6" />
        </div>
      ) : activeRoadmap ? (
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#111827]/75 backdrop-blur-xl border border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Role Readiness Assessment
              </div>
              <h2 className="font-display text-xl font-bold text-white mt-0.5">
                {activeRoadmap.target_role}
              </h2>
              {activeRoadmap.summary && (
                <p className="text-xs sm:text-sm text-slate-300 mt-1.5 max-w-3xl leading-relaxed">
                  {activeRoadmap.summary}
                </p>
              )}
            </div>
            {activeRoadmap.readiness_score !== undefined && (
              <div className="px-5 py-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-center shrink-0">
                <div className="font-display text-2xl font-extrabold text-emerald-300">
                  {activeRoadmap.readiness_score}%
                </div>
                <div className="text-[11px] font-semibold text-emerald-200">Current Fit</div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-[#111827]/75 border border-white/10 p-6">
              <h3 className="font-display text-sm font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2 mb-4">
                <CheckCircle2 className="w-4 h-4" />
                Matched Skills ({matchedSkills.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {matchedSkills.length > 0 ? (
                  matchedSkills.map((sk, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold"
                    >
                      {sk}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">
                    No matching skills detected yet — follow Week 1 below to build your foundation.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-[#111827]/75 border border-white/10 p-6">
              <h3 className="font-display text-sm font-bold text-rose-400 uppercase tracking-wider flex items-center gap-2 mb-4">
                <AlertTriangle className="w-4 h-4" />
                Missing Skills / Skill Gap ({(activeRoadmap.missing_skills || []).length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {(activeRoadmap.missing_skills || []).map((item, idx) => {
                  const skillName = typeof item === 'string' ? item : item.skill;
                  const priority = typeof item === 'string' ? 'high' : item.priority;
                  const pillClass =
                    priority === 'critical'
                      ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                      : 'bg-amber-500/15 border-amber-500/30 text-amber-300';
                  return (
                    <span
                      key={idx}
                      title={typeof item === 'object' ? item.reason : ''}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold ${pillClass}`}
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
            <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Map className="w-5 h-5 text-emerald-400" />
              Interactive Weekly Learning Timeline
            </h3>

            <div className="relative space-y-4 border-l-2 border-emerald-500/30 pl-5 ml-2">
              {(activeRoadmap.weekly_plan || []).map((step, idx) => (
                <div
                  key={idx}
                  className="relative rounded-2xl bg-[#111827]/75 backdrop-blur-xl border border-white/10 p-6 space-y-4"
                >
                  <span className="w-3.5 h-3.5 rounded-full bg-emerald-400 ring-4 ring-[#090D16] absolute -left-[28px] top-7" />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-display text-xs font-bold">
                        Week {step.week}
                      </span>
                      <h4 className="font-display text-base font-bold text-white">{step.title}</h4>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 bg-[#090D16] border border-white/10 px-3 py-1 rounded-full">
                      <Clock className="w-3.5 h-3.5 text-emerald-400" />
                      ~{step.estimated_hours || 10} hrs
                    </span>
                  </div>

                  {step.focus_skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {step.focus_skills.map((fs, fsi) => (
                        <span
                          key={fsi}
                          className="px-2.5 py-0.5 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-400/25 text-[11px] font-semibold"
                        >
                          {fs}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-6 space-y-3">
                      <div>
                        <div className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                          Topics to Master
                        </div>
                        <ul className="list-disc pl-4 space-y-1 text-xs text-slate-400">
                          {(step.topics || []).map((t, ti) => (
                            <li key={ti}>{t}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-xl bg-[#090D16] border border-white/10 p-3.5">
                        <div className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5 mb-1">
                          <Rocket className="w-3.5 h-3.5" />
                          Hands-On Mini Project
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">{step.mini_project}</p>
                      </div>
                    </div>

                    <div className="lg:col-span-6 space-y-2">
                      <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                        Live Curated Resources (SerpApi)
                      </div>
                      {step.resources?.length > 0 ? (
                        <div className="space-y-2">
                          {step.resources.map((res, ri) => (
                            <ResourceBadge key={ri} res={res} />
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-white/15 p-4 text-xs text-slate-500">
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
        <div className="rounded-2xl bg-[#111827]/40 border border-dashed border-white/15 p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 flex items-center justify-center mx-auto mb-3">
            <Map className="w-6 h-6" />
          </div>
          <h3 className="font-display text-base font-bold text-white">
            Generate Your Personalized Skill Roadmap
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
            Enter a target job role above to compare against your CV skills, identify missing competencies, and receive weekly milestones with real learning links.
          </p>
        </div>
      )}
    </div>
  );
}
