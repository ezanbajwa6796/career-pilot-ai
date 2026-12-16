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
    (user?.user_metadata?.full_name || 'User').split(' ')[0];

  const [quickRole, setQuickRole] = useState(targetRole || cvData.personalInfo?.jobTitle || '');
  const [liveJobs, setLiveJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [jobPromptError, setJobPromptError] = useState('');

  const handleDashboardJobFetch = async (e) => {
    if (e) e.preventDefault();
    setJobPromptError('');
    const q = quickRole.trim();
    if (!q) {
      setJobPromptError('Enter a target role/field or use Search by CV in Job Finder.');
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

  const atsScore = latestAtsResult?.overall_score ?? 94;
  const isRealAts = Boolean(latestAtsResult);
  const radius = 52;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ - (atsScore / 100) * circ;

  const breakdown = latestAtsResult?.breakdown || {
    keywords: { score: 94 },
    impact: { score: 96 },
    formatting: { score: 98 },
    clarity: { score: 92 },
  };

  const featuredTemplates = CV_TEMPLATES.slice(0, 10);

  return (
    <div className="w-full max-w-none space-y-6">
      {/* Top Hero Banner */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-soft"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="text-xs font-medium text-[#6B7280] mb-1">
              Workspace / Dashboard
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight">
              Welcome back{firstName && firstName !== 'User' ? `, ${firstName}` : ''}. Your Career Co-Pilot is Ready.
            </h1>
            <p className="mt-1.5 text-sm text-[#4B5563] max-w-2xl">
              Build from 50+ designer CV templates, monitor your ATS score, apply directly to live jobs, and execute your weekly skill roadmap.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              onClick={() => navigate('/builder')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold transition-colors"
            >
              <FileText className="w-4 h-4" />
              Open CV Builder
            </button>
            <button
              onClick={() => navigate('/analyzer')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-[#F3F4F6] border border-[#E2E8F0] text-[#111827] text-xs font-semibold transition-colors"
            >
              <Target className="w-4 h-4 text-[#D97706]" />
              Run ATS Audit
            </button>
            <button
              onClick={() => navigate('/jobs')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-[#F3F4F6] border border-[#E2E8F0] text-[#111827] text-xs font-semibold transition-colors"
            >
              <Briefcase className="w-4 h-4 text-[#0F766E]" />
              Find Jobs
            </button>
          </div>
        </div>
      </motion.div>

      {/* Bento Grid Row 1: ATS Readiness Score + Live Job Matches */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 min-w-0 rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-soft flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#111827]">ATS Readiness Score</h2>
              <p className="text-xs text-[#6B7280]">
                {isRealAts ? 'Based on your latest scanned CV' : 'Benchmark preview — scan your CV to update'}
              </p>
            </div>
            <button
              onClick={() => navigate('/analyzer')}
              className="text-xs font-semibold text-[#0F766E] hover:text-[#115E59] flex items-center gap-1"
            >
              Analyze <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 my-auto">
            <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
              <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r={radius} fill="none" stroke="#FEF3C7" strokeWidth="10" />
                <motion.circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#D97706"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  initial={{ strokeDashoffset: circ }}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={{ duration: 0.9 }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-[#D97706]">{atsScore}%</span>
                <span className="text-[10px] font-semibold text-[#6B7280] uppercase">ATS Score</span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-xs font-semibold text-[#D97706]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {atsScore >= 80 ? 'Excellent — ATS Ready' : atsScore >= 60 ? 'Needs Targeted Polish' : 'Action Required'}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Keywords', val: breakdown.keywords?.score ?? 0 },
                  { label: 'Impact', val: breakdown.impact?.score ?? 0 },
                  { label: 'Formatting', val: breakdown.formatting?.score ?? 0 },
                  { label: 'Clarity', val: breakdown.clarity?.score ?? 0 },
                ].map((m) => (
                  <div key={m.label} className="rounded-lg bg-[#F7F9F8] border border-[#E2E8F0] px-3 py-2">
                    <div className="text-[10.5px] text-[#6B7280]">{m.label}</div>
                    <div className="text-sm font-bold text-[#111827]">{m.val}%</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Live Job Matches */}
        <div className="lg:col-span-7 min-w-0 rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-soft flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#111827]">Live Job Matches</h2>
              <p className="text-xs text-[#6B7280]">
                Enter your target role below or open Job Finder to match by CV
              </p>
            </div>
            <button
              onClick={() => navigate('/jobs')}
              className="text-xs font-semibold text-[#0F766E] hover:text-[#115E59] flex items-center gap-1 shrink-0"
            >
              Open Job Finder <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <form onSubmit={handleDashboardJobFetch} className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={quickRole}
                onChange={(e) => {
                  setQuickRole(e.target.value);
                  setJobPromptError('');
                }}
                placeholder="Full-Stack AI Engineer"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F7F9F8] border border-[#E2E8F0] text-xs text-[#111827] placeholder:text-[#6B7280] focus:bg-white focus:outline-none focus:border-[#0F766E]"
              />
            </div>
            <button
              type="submit"
              disabled={jobsLoading}
              className="px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
            >
              {jobsLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Briefcase className="w-3.5 h-3.5" />}
              Find Jobs
            </button>
          </form>

          {jobPromptError && (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {jobPromptError}
            </div>
          )}

          {liveJobs.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {liveJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-xl bg-[#F7F9F8] border border-[#E2E8F0] hover:border-[#0F766E]/50 p-4 flex flex-col justify-between gap-3 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="px-2 py-0.5 rounded bg-white border border-[#E2E8F0] text-[#4B5563] text-[10px] font-semibold">
                        {job.is_linkedin ? 'LinkedIn' : job.source || job.platform}
                      </span>
                      {job.match_score && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#D97706] text-[11px] font-bold">
                          {job.match_score}% Match
                        </span>
                      )}
                    </div>
                    <h3 className="text-xs font-bold text-[#111827] truncate">{job.title}</h3>
                    <p className="text-[11px] text-[#6B7280] truncate">
                      {job.company} &bull; {job.location}
                    </p>
                  </div>

                  <a
                    href={job.post_url || job.apply_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-[11px] font-semibold transition-colors"
                  >
                    Apply Now
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl bg-[#F7F9F8] border border-dashed border-[#E2E8F0] p-6 text-center text-xs text-[#6B7280] my-auto">
              Enter your target role above and click <strong className="text-[#111827]">Find Jobs</strong>, or use{' '}
              <button onClick={() => navigate('/jobs')} className="text-[#0F766E] font-semibold hover:underline">
                Search by CV
              </button>{' '}
              in Job Finder.
            </div>
          )}
        </div>
      </div>

      {/* Bento Grid Row 2: Visual Resume Templates (50+) Carousel */}
      <div className="rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-soft">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-[#111827]">
              Visual Resume Templates (50+)
            </h2>
            <p className="text-xs text-[#6B7280]">
              Click any miniature template to launch the builder with your CV data
            </p>
          </div>
          <button
            onClick={() => navigate('/builder')}
            className="text-xs font-semibold text-[#0F766E] hover:text-[#115E59] flex items-center gap-1"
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
              className="group shrink-0 w-48 cursor-pointer rounded-xl bg-[#F7F9F8] border border-[#E2E8F0] hover:border-[#0F766E] overflow-hidden transition-colors"
            >
              <div className="relative h-56 overflow-hidden flex justify-center pt-2 bg-[#F7F9F8]">
                <div
                  className="origin-top pointer-events-none select-none shadow-soft"
                  style={{ transform: 'scale(0.19)', width: '210mm', minHeight: '297mm' }}
                >
                  <CVPreviewRenderer template={tpl.id} cvData={DEMO_CV_DATA} id={`dash-tpl-${tpl.id}`} />
                </div>
                {tpl.hasPhoto && (
                  <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4] text-[9.5px] font-semibold">
                    <Camera className="w-2.5 h-2.5" /> Photo
                  </span>
                )}
              </div>
              <div className="p-2.5 border-t border-[#E2E8F0] bg-white">
                <div className="text-xs font-semibold text-[#111827] group-hover:text-[#0F766E] truncate">
                  {tpl.name}
                </div>
                <div className="text-[10px] text-[#6B7280] truncate">{tpl.category}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bento Grid Row 3: Skill Gap & Roadmap Widget */}
      <div className="rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-soft">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-[#111827] flex items-center gap-2">
              <Map className="w-4 h-4 text-[#0F766E]" />
              Skill Gap &amp; Learning Roadmap
            </h2>
            <p className="text-xs text-[#6B7280]">
              {activeRoadmap
                ? `Target Role: ${activeRoadmap.target_role}`
                : 'Generate a personalized weekly roadmap with curated learning links'}
            </p>
          </div>
          <button
            onClick={() => navigate('/roadmap')}
            className="text-xs font-semibold text-[#0F766E] hover:text-[#115E59] flex items-center gap-1"
          >
            {activeRoadmap ? 'Open Full Roadmap' : 'Generate Roadmap'} <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {activeRoadmap ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-2.5">
              <div className="text-xs font-semibold text-[#4B5563]">Priority Missing Skills</div>
              <div className="flex flex-wrap gap-1.5">
                {(activeRoadmap.missing_skills || []).slice(0, 8).map((item, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold"
                  >
                    {typeof item === 'string' ? item : item.skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(activeRoadmap.weekly_plan || []).slice(0, 2).map((wk, idx) => (
                <div key={idx} className="rounded-xl bg-[#F7F9F8] border border-[#E2E8F0] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-md bg-[#F0FDFA] text-[#0F766E] text-[10.5px] font-semibold">
                      Week {wk.week}
                    </span>
                    <span className="text-[11px] text-[#6B7280]">~{wk.estimated_hours || 10}h</span>
                  </div>
                  <div className="text-xs font-bold text-[#111827]">{wk.title}</div>
                  {wk.resources?.[0] && (
                    <a
                      href={wk.resources[0].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#0F766E] hover:underline truncate max-w-full"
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
          <div className="rounded-xl bg-[#F7F9F8] border border-dashed border-[#E2E8F0] p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-[#4B5563]">
              Compare your CV skills against any target role (e.g. <strong className="text-[#111827]">Full-Stack AI Engineer</strong>) to unlock Week 1 &amp; Week 2 milestones plus live tutorial links.
            </div>
            <button
              onClick={() => navigate('/roadmap')}
              className="px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold shrink-0"
            >
              Build My Roadmap
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
