import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileText,
  Target,
  Briefcase,
  Map,
  ArrowRight,
  Sparkles,
  ExternalLink,
  Loader2,
  CheckCircle2,
  Camera,
  Search,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useCareer } from '../context/CareerContext';
import { CV_TEMPLATES } from '../components/cv/templateCatalog';
import { DEMO_CV_DATA } from '../components/cv/demoCV';
import CVPreviewRenderer from '../components/cv/CVTemplates';

export default function OverviewPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    latestAtsResult,
    activeRoadmap,
    cvData,
    setSelectedTemplate,
    targetRole,
  } = useCareer();

  const firstName =
    (user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Pilot').split(' ')[0];

  const [quickRole, setQuickRole] = useState(targetRole || cvData.personalInfo?.jobTitle || '');
  const [liveJobs, setLiveJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [jobPromptError, setJobPromptError] = useState('');

  const handleDashboardJobFetch = async (e) => {
    if (e) e.preventDefault();
    setJobPromptError('');
    const q = quickRole.trim();
    if (!q) {
      setJobPromptError('Enter a target role/field or use Match by CV in Live Job Finder.');
      return;
    }
    setJobsLoading(true);
    try {
      const res = await api.searchJobsGet({ query: q, mode: 'custom' });
      setLiveJobs((res.jobs || []).slice(0, 4));
    } catch (err) {
      setJobPromptError(err.message || 'Could not fetch live jobs.');
    } finally {
      setJobsLoading(false);
    }
  };

  const atsScore = latestAtsResult?.overall_score ?? 96;
  const isRealAts = Boolean(latestAtsResult);
  const radius = 52;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ - (atsScore / 100) * circ;

  const breakdown = latestAtsResult?.breakdown || {
    keywords: { score: 94 },
    impact: { score: 96 },
    formatting: { score: 98 },
    clarity: { score: 95 },
  };

  const featuredTemplates = CV_TEMPLATES.slice(0, 10);

  return (
    <div className="w-full max-w-none space-y-6">
      {/* Top Hero Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-slate-900/70 backdrop-blur-xl border border-white/10 p-6 sm:p-8 shadow-2xl"
      >
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/25 text-xs font-semibold text-emerald-300 mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              Midnight Aurora Command Center
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Welcome back, {firstName}! Your Career Co-Pilot is Ready.
            </h1>
            <p className="mt-1.5 text-sm text-slate-400 max-w-2xl">
              Build from 50+ designer CV templates, monitor your ATS score, apply directly to live LinkedIn jobs, and execute your weekly skill roadmap.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              onClick={() => navigate('/builder')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 text-xs font-bold shadow-lg shadow-emerald-500/20"
            >
              <FileText className="w-4 h-4" />
              Open CV Builder
            </button>
            <button
              onClick={() => navigate('/analyzer')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white text-xs font-semibold"
            >
              <Target className="w-4 h-4 text-emerald-400" />
              Run ATS Audit
            </button>
            <button
              onClick={() => navigate('/jobs')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white text-xs font-semibold"
            >
              <Briefcase className="w-4 h-4 text-cyan-400" />
              Find LinkedIn Jobs
            </button>
          </div>
        </div>
      </motion.div>

      {/* Bento Grid Row 1: ATS Readiness Score + Live Job Matches */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-3xl bg-slate-900/70 backdrop-blur-xl border border-white/10 p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-white">ATS Readiness Score</h2>
              <p className="text-xs text-slate-400">
                {isRealAts ? 'Based on your latest scanned CV' : 'Benchmark preview — scan your CV to update'}
              </p>
            </div>
            <button
              onClick={() => navigate('/analyzer')}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
            >
              Analyze <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 my-auto">
            <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
              <svg className="w-36 h-36 -rotate-90" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
                <defs>
                  <linearGradient id="atsGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="100%" stopColor="#06B6D4" />
                  </linearGradient>
                </defs>
                <motion.circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="url(#atsGrad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  initial={{ strokeDashoffset: circ }}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={{ duration: 0.9 }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-3xl font-extrabold text-white">{atsScore}</span>
                <span className="text-[10px] font-semibold text-slate-400 uppercase">/ 100</span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-xs font-bold text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {atsScore >= 80 ? 'ATS Ready - Excellent' : atsScore >= 60 ? 'Needs Targeted Polish' : 'Action Required'}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Keywords', val: breakdown.keywords?.score ?? 0 },
                  { label: 'Impact', val: breakdown.impact?.score ?? 0 },
                  { label: 'Formatting', val: breakdown.formatting?.score ?? 0 },
                  { label: 'Clarity', val: breakdown.clarity?.score ?? 0 },
                ].map((m) => (
                  <div key={m.label} className="rounded-xl bg-[#060913]/80 border border-white/10 px-3 py-2">
                    <div className="text-[10.5px] text-slate-400">{m.label}</div>
                    <div className="text-sm font-bold text-white">{m.val}%</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Live Job Matches (Explicit Search — No Random Auto-Fetch) */}
        <div className="lg:col-span-7 rounded-3xl bg-slate-900/70 backdrop-blur-xl border border-white/10 p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Live Job Matches (LinkedIn &amp; More)
              </h2>
              <p className="text-xs text-slate-400">
                Enter your target role below or open Live Job Finder to match by CV
              </p>
            </div>
            <button
              onClick={() => navigate('/jobs')}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 shrink-0"
            >
              Open Job Finder <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <form onSubmit={handleDashboardJobFetch} className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={quickRole}
                onChange={(e) => {
                  setQuickRole(e.target.value);
                  setJobPromptError('');
                }}
                placeholder="Target role (e.g. Embedded Engineer, AI Engineer)"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#060913] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={jobsLoading}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
            >
              {jobsLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Briefcase className="w-3.5 h-3.5" />}
              Find Jobs
            </button>
          </form>

          {jobPromptError && (
            <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-400/25 rounded-xl px-3 py-2">
              {jobPromptError}
            </div>
          )}

          {liveJobs.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {liveJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-2xl bg-[#060913]/80 border border-white/10 hover:border-emerald-400/40 p-4 flex flex-col justify-between gap-3 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      {job.is_linkedin ? (
                        <span className="px-2 py-0.5 rounded bg-[#0A66C2] text-white text-[10px] font-bold">
                          LinkedIn
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-white/10 text-slate-200 text-[10px] font-semibold">
                          {job.source || job.platform}
                        </span>
                      )}
                      {job.match_score && (
                        <span className="text-[11px] font-bold text-emerald-400">
                          {job.match_score}% Match
                        </span>
                      )}
                    </div>
                    <h3 className="text-xs font-bold text-white truncate">{job.title}</h3>
                    <p className="text-[11px] text-slate-400 truncate">
                      {job.company} &bull; {job.location}
                    </p>
                  </div>

                  <a
                    href={job.post_url || job.apply_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[11px] font-bold transition-all ${
                      job.is_linkedin
                        ? 'bg-[#0A66C2] hover:bg-[#0b74de] text-white'
                        : 'bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/10'
                    }`}
                  >
                    {job.is_linkedin ? 'Open LinkedIn Post' : `Open ${job.source || 'Post'}`}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-[#060913]/60 border border-dashed border-white/10 p-6 text-center text-xs text-slate-400 my-auto">
              Enter your target role above and click <strong className="text-white">Find Jobs</strong>, or use{' '}
              <button onClick={() => navigate('/jobs')} className="text-emerald-400 font-semibold hover:underline">
                Match by CV
              </button>{' '}
              in the Job Finder.
            </div>
          )}
        </div>
      </div>

      {/* Bento Grid Row 2: Visual Resume Templates (50+) Carousel */}
      <div className="rounded-3xl bg-slate-900/70 backdrop-blur-xl border border-white/10 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-base font-bold text-white">
              Visual Resume Templates (50+)
            </h2>
            <p className="text-xs text-slate-400">
              Click any miniature template to launch the builder with your CV data
            </p>
          </div>
          <button
            onClick={() => navigate('/builder')}
            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
          >
            See All (50) <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-2">
          {featuredTemplates.map((tpl) => (
            <div
              key={tpl.id}
              onClick={() => {
                setSelectedTemplate(tpl.id);
                navigate('/builder');
              }}
              className="group shrink-0 w-48 cursor-pointer rounded-2xl bg-[#060913]/80 border border-white/10 hover:border-emerald-400/60 overflow-hidden transition-all"
            >
              <div className="relative h-56 overflow-hidden flex justify-center pt-2 bg-slate-950/70">
                <div
                  className="origin-top pointer-events-none select-none"
                  style={{ transform: 'scale(0.19)', width: '210mm', minHeight: '297mm' }}
                >
                  <CVPreviewRenderer template={tpl.id} cvData={DEMO_CV_DATA} id={`dash-tpl-${tpl.id}`} />
                </div>
                {tpl.hasPhoto && (
                  <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500 text-slate-950 text-[9.5px] font-bold">
                    <Camera className="w-2.5 h-2.5" /> Photo
                  </span>
                )}
              </div>
              <div className="p-2.5 border-t border-white/10">
                <div className="text-xs font-bold text-white group-hover:text-emerald-300 truncate">
                  {tpl.name}
                </div>
                <div className="text-[10px] text-slate-400 truncate">{tpl.category}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bento Grid Row 3: Skill Gap & Roadmap Widget */}
      <div className="rounded-3xl bg-slate-900/70 backdrop-blur-xl border border-white/10 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Map className="w-4 h-4 text-emerald-400" />
              Skill Gap &amp; Learning Roadmap
            </h2>
            <p className="text-xs text-slate-400">
              {activeRoadmap
                ? `Target Role: ${activeRoadmap.target_role}`
                : 'Generate a personalized weekly roadmap with real SerpApi courses'}
            </p>
          </div>
          <button
            onClick={() => navigate('/roadmap')}
            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
          >
            {activeRoadmap ? 'Open Full Roadmap' : 'Generate Roadmap'} <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {activeRoadmap ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-2.5">
              <div className="text-xs font-semibold text-slate-300">Priority Missing Skills</div>
              <div className="flex flex-wrap gap-1.5">
                {(activeRoadmap.missing_skills || []).slice(0, 8).map((item, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-semibold"
                  >
                    {typeof item === 'string' ? item : item.skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(activeRoadmap.weekly_plan || []).slice(0, 2).map((wk, idx) => (
                <div key={idx} className="rounded-2xl bg-[#060913]/80 border border-white/10 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500 text-slate-950 text-[10.5px] font-bold">
                      Week {wk.week}
                    </span>
                    <span className="text-[11px] text-slate-400">~{wk.estimated_hours || 10}h</span>
                  </div>
                  <div className="text-xs font-bold text-white">{wk.title}</div>
                  {wk.resources?.[0] && (
                    <a
                      href={wk.resources[0].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-cyan-300 hover:underline truncate max-w-full"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      <span className="truncate">{wk.resources[0].title}</span>
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#060913]/70 border border-dashed border-white/15 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-slate-300">
              Compare your CV skills against any target role (e.g. <strong className="text-white">Full-Stack AI Engineer</strong>) to unlock Week 1 &amp; Week 2 milestones plus live tutorial links.
            </div>
            <button
              onClick={() => navigate('/roadmap')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-xs font-bold shrink-0"
            >
              Build My Roadmap
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
