import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Search,
  Sparkles,
  MapPin,
  ExternalLink,
  DollarSign,
  Clock,
  Loader2,
  AlertCircle,
  Wifi,
  Upload,
  FileText,
  Info,
} from 'lucide-react';
import { api } from '../lib/api';
import { useCareer } from '../context/CareerContext';

const QUICK_FIELD_CHIPS = [
  'Embedded Engineer',
  'AI Engineer',
  'Full Stack Developer',
  'Data Analyst',
  'Product Designer',
  'Cloud DevOps Engineer',
];

const EMPTY_SEARCH_PROMPT =
  'Please select your field/role or upload/select your CV to find matching jobs.';

function hasMeaningfulCV(cvData) {
  if (!cvData) return false;
  const p = cvData.personalInfo || {};
  if ((p.jobTitle || '').trim()) return true;
  if ((cvData.summary || '').trim().length > 15) return true;
  if ((cvData.experience || []).some((e) => e.role || e.company || e.bullets?.some(Boolean))) return true;
  if ((cvData.skills || []).some((g) => (g.items || []).length > 0)) return true;
  return false;
}

function CompanyAvatar({ name, logo }) {
  const [imgErr, setImgErr] = useState(false);
  const initials = (name || 'CO')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (logo && !imgErr) {
    return (
      <img
        src={logo}
        alt={name}
        onError={() => setImgErr(true)}
        className="w-11 h-11 rounded-xl object-contain bg-white border border-white/15 p-1 shrink-0"
      />
    );
  }

  return (
    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500/25 to-cyan-500/25 border border-emerald-400/30 text-emerald-300 font-display font-bold text-sm flex items-center justify-center shrink-0">
      {initials}
    </div>
  );
}

export default function JobsPage() {
  const { resumes, cvData } = useCareer();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Two primary modes: 'role' (Search by Role / Field) | 'cv' (Match by CV)
  const [mode, setMode] = useState('role');
  // Sub-mode inside 'cv': 'saved' | 'upload'
  const [cvSubMode, setCvSubMode] = useState('saved');

  const [query, setQuery] = useState('');
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [location, setLocation] = useState('');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [employmentType, setEmploymentType] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');

  const [jobs, setJobs] = useState([]);
  const [inferredQuery, setInferredQuery] = useState('');
  const [inferredSkills, setInferredSkills] = useState([]);
  const [sourcesUsed, setSourcesUsed] = useState([]);
  const [loading, setLoading] = useState(false);
  const [helperWarning, setHelperWarning] = useState('');
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  // Sync default selected saved CV ID if resumes exist
  useEffect(() => {
    if (resumes.length > 0 && !selectedResumeId) {
      const primary = resumes.find((r) => r.is_primary) || resumes[0];
      setSelectedResumeId(primary.id);
    }
  }, [resumes, selectedResumeId]);

  const runSearch = async ({ overrideMode, overrideQuery } = {}) => {
    const activeMode = overrideMode || mode;
    const activeQuery = (overrideQuery ?? query).trim();

    setError('');
    setHelperWarning('');

    if (activeMode === 'role') {
      if (!activeQuery) {
        setHelperWarning(EMPTY_SEARCH_PROMPT);
        return;
      }
      setLoading(true);
      setHasSearched(true);
      try {
        const res = await api.searchJobsGet({
          query: activeQuery,
          location,
          remote_only: remoteOnly,
          employment_type: employmentType,
          mode: 'custom',
        });
        setJobs(res.jobs || []);
        setInferredQuery(res.inferred_query || activeQuery);
        setInferredSkills(res.inferred_skills || []);
        setSourcesUsed(res.sources_used || []);
        setSourceFilter('all');
      } catch (err) {
        setError(err.message || 'Unable to fetch live jobs right now.');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Match by CV mode
    if (cvSubMode === 'saved') {
      const chosenRow = resumes.find((r) => r.id === selectedResumeId);
      const targetCvData = chosenRow?.cv_data || (selectedResumeId === '__draft__' ? cvData : null);

      if (!targetCvData || !hasMeaningfulCV(targetCvData)) {
        setHelperWarning(EMPTY_SEARCH_PROMPT);
        return;
      }

      setLoading(true);
      setHasSearched(true);
      try {
        const res = await api.matchJobs({
          mode: 'match',
          cv_data: targetCvData,
          location,
          remote_only: remoteOnly,
          employment_type: employmentType,
        });
        setJobs(res.jobs || []);
        setInferredQuery(res.inferred_query || '');
        setInferredSkills(res.inferred_skills || []);
        setSourcesUsed(res.sources_used || []);
        setSourceFilter('all');
      } catch (err) {
        setError(err.message || 'Unable to match jobs with your saved CV.');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Upload Existing CV sub-mode
    if (!uploadedFile) {
      setHelperWarning(EMPTY_SEARCH_PROMPT);
      return;
    }

    setLoading(true);
    setHasSearched(true);
    try {
      const res = await api.matchJobsUpload(uploadedFile, {
        location,
        remote_only: remoteOnly,
        employment_type: employmentType,
      });
      setJobs(res.jobs || []);
      setInferredQuery(res.inferred_query || '');
      setInferredSkills(res.inferred_skills || []);
      setSourcesUsed(res.sources_used || []);
      setSourceFilter('all');
    } catch (err) {
      setError(err.message || 'Unable to extract skills and match jobs from uploaded CV.');
    } finally {
      setLoading(false);
    }
  };

  // Only auto-search if the user navigated here via the global search bar (?q=...)
  useEffect(() => {
    const urlQ = searchParams.get('q');
    if (urlQ && urlQ.trim()) {
      setMode('role');
      setQuery(urlQ.trim());
      runSearch({ overrideMode: 'role', overrideQuery: urlQ.trim() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    runSearch();
  };

  const handleChipClick = (chip) => {
    setMode('role');
    setQuery(chip);
    setHelperWarning('');
    runSearch({ overrideMode: 'role', overrideQuery: chip });
  };

  const linkedinCount = useMemo(() => jobs.filter((j) => j.is_linkedin).length, [jobs]);
  const otherCount = useMemo(() => jobs.filter((j) => !j.is_linkedin).length, [jobs]);

  const filteredJobs = useMemo(() => {
    if (sourceFilter === 'linkedin') return jobs.filter((j) => j.is_linkedin);
    if (sourceFilter === 'other') return jobs.filter((j) => !j.is_linkedin);
    return jobs;
  }, [jobs, sourceFilter]);

  const draftHasContent = hasMeaningfulCV(cvData);

  return (
    <div className="w-full max-w-none space-y-6">
      <div className="w-full min-w-0">
        <h1 className="font-display text-2xl font-bold text-white break-words">
          Live LinkedIn &amp; Multi-Platform Job Finder
        </h1>
        <p className="text-sm text-slate-400 mt-1 leading-relaxed break-words">
          Search explicitly by target role or field, or match against a saved or uploaded CV — zero random defaults.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-slate-900/70 backdrop-blur-xl border border-white/10 p-5 space-y-4"
      >
        {/* Two Clear Mode Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-[#060913] border border-white/10">
            <button
              type="button"
              onClick={() => {
                setMode('role');
                setHelperWarning('');
                setError('');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                mode === 'role'
                  ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              Search by Role / Field
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('cv');
                setHelperWarning('');
                setError('');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                mode === 'cv'
                  ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Search by CV
            </button>
          </div>

          {sourcesUsed.length > 0 && (
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 rounded-full">
              <Wifi className="w-3 h-3" />
              Live feed: {sourcesUsed.join(' + ')}
            </div>
          )}
        </div>

        {/* MODE A: Search by Role / Field */}
        {mode === 'role' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-400">Quick fields:</span>
              {QUICK_FIELD_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleChipClick(chip)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                    query.trim().toLowerCase() === chip.toLowerCase()
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                      : 'bg-[#060913] border-white/10 text-slate-300 hover:border-emerald-400/40 hover:text-white'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* MODE B: Match by CV (Two Clear Sub-Options) */}
        {mode === 'cv' && (
          <div className="rounded-xl bg-[#060913]/80 border border-white/10 p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setCvSubMode('saved');
                  setHelperWarning('');
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  cvSubMode === 'saved'
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                1. Use Built / Saved CV
              </button>
              <button
                type="button"
                onClick={() => {
                  setCvSubMode('upload');
                  setHelperWarning('');
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  cvSubMode === 'upload'
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                2. Upload Existing CV (PDF / DOCX / TXT)
              </button>
            </div>

            {cvSubMode === 'saved' ? (
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                {resumes.length > 0 || draftHasContent ? (
                  <select
                    value={selectedResumeId || (draftHasContent ? '__draft__' : '')}
                    onChange={(e) => {
                      setSelectedResumeId(e.target.value);
                      setHelperWarning('');
                    }}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#111827] text-xs font-medium text-white focus:outline-none focus:border-emerald-500"
                  >
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} {r.cv_data?.personalInfo?.jobTitle ? `— ${r.cv_data.personalInfo.jobTitle}` : ''}
                      </option>
                    ))}
                    {draftHasContent && (
                      <option value="__draft__">
                        Current Builder Draft ({cvData.personalInfo?.jobTitle || cvData.personalInfo?.fullName || 'Unsaved'})
                      </option>
                    )}
                  </select>
                ) : (
                  <div className="flex-1 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-white/15 px-3.5 py-2.5 text-xs text-slate-400">
                    <span>No saved CV found in your workspace yet.</span>
                    <button
                      type="button"
                      onClick={() => navigate('/builder')}
                      className="text-emerald-400 hover:text-emerald-300 font-semibold"
                    >
                      Build a CV or upload a PDF/DOCX →
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <label className="flex flex-col sm:flex-row items-center justify-between gap-3 border border-dashed border-white/20 hover:border-emerald-400/60 rounded-xl px-4 py-3 cursor-pointer bg-white/[0.02] hover:bg-emerald-500/5 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300 shrink-0">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-white">
                      {uploadedFile ? uploadedFile.name : 'Choose a PDF, DOC, DOCX, or TXT resume file'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Skills and target role are extracted automatically via backend AI
                    </div>
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-lg bg-white/[0.06] border border-white/10 text-[11px] font-semibold text-slate-200 shrink-0">
                  {uploadedFile ? 'Change File' : 'Browse File'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  className="hidden"
                  onChange={(e) => {
                    setUploadedFile(e.target.files?.[0] || null);
                    setHelperWarning('');
                  }}
                />
              </label>
            )}
          </div>
        )}

        {/* Shared Filters + Find Jobs Button */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          {mode === 'role' && (
            <div className="lg:col-span-4 min-w-0 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (helperWarning) setHelperWarning('');
                }}
                placeholder="Enter role or field (e.g. Embedded Engineer)"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-white/10 bg-[#060913] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          )}

          <div className={`${mode === 'role' ? 'lg:col-span-3' : 'lg:col-span-5'} min-w-0 relative`}>
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (e.g. New York, London)"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-white/10 bg-[#060913] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className={`${mode === 'role' ? 'lg:col-span-2' : 'lg:col-span-3'} min-w-0`}>
            <select
              value={employmentType}
              onChange={(e) => setEmploymentType(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-white/10 text-xs bg-[#060913] text-white focus:outline-none"
            >
              <option value="">Any Type</option>
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Contract">Contract</option>
              <option value="Internship">Internship</option>
            </select>
          </div>

          <label className={`${mode === 'role' ? 'lg:col-span-1' : 'lg:col-span-2'} flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-white/10 bg-[#060913] text-xs font-medium text-slate-300 cursor-pointer hover:bg-white/[0.06]`}>
            <input
              type="checkbox"
              checked={remoteOnly}
              onChange={(e) => setRemoteOnly(e.target.checked)}
              className="rounded border-white/20 text-emerald-500"
            />
            Remote
          </label>

          <button
            type="submit"
            disabled={loading}
            className="lg:col-span-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 text-xs font-bold shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-1.5 transition-all disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Briefcase className="w-4 h-4" />}
            Find Jobs
          </button>
        </div>

        {/* Inline Helper Alert when clicking Find Jobs without field/CV */}
        {helperWarning && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-200">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{helperWarning}</span>
          </div>
        )}

        {/* Source Filter Tabs + Inferred Query */}
        {(jobs.length > 0 || inferredQuery) && (
          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: `All Sources (${jobs.length})` },
                { id: 'linkedin', label: `LinkedIn Only (${linkedinCount})` },
                { id: 'other', label: `Other Portals (${otherCount})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSourceFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                    sourceFilter === tab.id
                      ? tab.id === 'linkedin'
                        ? 'bg-[#0A66C2] text-white border-[#0A66C2]'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                      : 'bg-white/[0.04] text-slate-400 border-white/10 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {inferredQuery && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                <span>
                  Query: <strong className="text-white">{inferredQuery}</strong>
                </span>
                {inferredSkills.map((sk, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-slate-300 text-[10.5px]"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </form>

      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="rounded-2xl bg-slate-900/70 border border-white/10 p-5 space-y-3 animate-pulse"
            >
              <div className="flex gap-3">
                <div className="w-11 h-11 rounded-xl bg-white/10" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-white/10 rounded w-2/3" />
                  <div className="h-3 bg-white/5 rounded w-1/3" />
                </div>
              </div>
              <div className="h-3 bg-white/5 rounded w-full" />
            </div>
          ))}
        </div>
      ) : filteredJobs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredJobs.map((job) => {
            const matchScore = job.match_score;
            const matchBadgeColor =
              matchScore >= 80
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : matchScore >= 60
                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/30';

            const targetUrl = job.post_url || job.apply_url || '#';
            const displaySource = job.source || job.platform || 'External Portal';

            return (
              <div
                key={job.id}
                className="rounded-2xl bg-slate-900/70 backdrop-blur-xl border border-white/10 p-5 hover:bg-slate-900/90 hover:border-emerald-500/40 transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <CompanyAvatar name={job.company} logo={job.company_logo} />
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-sm text-white truncate">
                          {job.title}
                        </h3>
                        <p className="text-xs font-medium text-slate-400 truncate">{job.company}</p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      {job.is_linkedin ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#0A66C2] text-white text-[10.5px] font-bold shadow-sm">
                          in LinkedIn
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-md bg-white/[0.08] border border-white/10 text-slate-200 text-[10.5px] font-semibold">
                          {displaySource}
                        </span>
                      )}

                      {matchScore !== null && matchScore !== undefined && (
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${matchBadgeColor}`}
                        >
                          {matchScore}% AI Match
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 text-[11px] text-slate-300">
                    <span className="inline-flex items-center gap-1 bg-[#060913] px-2.5 py-1 rounded-lg border border-white/10">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {job.location}
                    </span>
                    {job.is_remote && (
                      <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 font-medium border border-cyan-400/25">
                        Remote
                      </span>
                    )}
                    {job.salary && (
                      <span className="inline-flex items-center gap-1 bg-emerald-500/15 text-emerald-300 px-2.5 py-1 rounded-lg border border-emerald-500/25 font-medium">
                        <DollarSign className="w-3 h-3" />
                        {job.salary}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 bg-[#060913] px-2.5 py-1 rounded-lg border border-white/10">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {job.employment_type}
                    </span>
                  </div>

                  {job.match_reason && (
                    <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/20 px-3 py-2 text-[11.5px] text-emerald-100">
                      <span className="font-semibold text-emerald-300">AI Fit: </span>
                      {job.match_reason}
                    </div>
                  )}

                  {job.description_snippet && (
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {job.description_snippet}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-slate-500">
                    Posted: {job.posted_at || 'Recent'}
                  </span>
                  <a
                    href={targetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-md ${
                      job.is_linkedin
                        ? 'bg-[#0A66C2] hover:bg-[#0b74de] text-white shadow-[#0A66C2]/25'
                        : 'bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 shadow-emerald-500/15'
                    }`}
                  >
                    {job.is_linkedin
                      ? 'Open LinkedIn Post & Apply'
                      : `Open Original Post (${displaySource})`}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl bg-slate-900/40 border border-dashed border-white/15 p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 flex items-center justify-center mx-auto mb-3">
            <Briefcase className="w-6 h-6" />
          </div>
          <h3 className="font-display text-base font-bold text-white">
            {hasSearched ? 'No jobs matched this filter' : 'Choose a Search Mode Above to Find Live Jobs'}
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
            {hasSearched
              ? 'Try switching to "All Sources" or adjusting your search query.'
              : 'Enter a role or click a quick field chip in "Search by Role / Field", or switch to "Match by CV" to use your saved or uploaded resume.'}
          </p>
        </div>
      )}
    </div>
  );
}
