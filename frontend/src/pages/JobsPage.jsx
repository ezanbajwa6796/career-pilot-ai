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
        className="w-11 h-11 rounded-xl object-contain bg-white border border-[#E2E8F0] p-1 shrink-0"
      />
    );
  }

  return (
    <div className="w-11 h-11 rounded-xl bg-[#F0FDFA] text-[#0F766E] font-bold text-sm flex items-center justify-center shrink-0">
      {initials}
    </div>
  );
}

export default function JobsPage() {
  const { resumes, cvData } = useCareer();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [mode, setMode] = useState('role'); // 'role' | 'cv'
  const [cvSubMode, setCvSubMode] = useState('saved'); // 'saved' | 'upload'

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
        <div className="text-xs font-medium text-[#6B7280] mb-1">Workspace / Job Finder</div>
        <h1 className="text-2xl font-bold text-[#111827] break-words">
          Live LinkedIn &amp; Multi-Platform Job Finder
        </h1>
        <p className="text-sm text-[#4B5563] mt-1 leading-relaxed break-words">
          Search explicitly by target role or field, or match against a saved or uploaded CV — zero random defaults.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="w-full rounded-xl bg-white border border-[#E2E8F0] p-5 shadow-soft space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-lg bg-[#F3F4F6]">
            <button
              type="button"
              onClick={() => {
                setMode('role');
                setHelperWarning('');
                setError('');
              }}
              className={`px-4 py-2 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                mode === 'role'
                  ? 'bg-white text-[#0F766E] shadow-soft'
                  : 'text-[#4B5563] hover:text-[#111827]'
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
              className={`px-4 py-2 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                mode === 'cv'
                  ? 'bg-white text-[#0F766E] shadow-soft'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Search by CV
            </button>
          </div>

          {sourcesUsed.length > 0 && (
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#D97706] bg-[#FEF3C7] border border-[#FDE68A] px-3 py-1 rounded-full">
              <Wifi className="w-3 h-3" />
              Live feed: {sourcesUsed.join(' + ')}
            </div>
          )}
        </div>

        {/* MODE A: Role Chips */}
        {mode === 'role' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-[#6B7280]">Quick fields:</span>
            {QUICK_FIELD_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleChipClick(chip)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                  query.trim().toLowerCase() === chip.toLowerCase()
                    ? 'bg-[#F0FDFA] border-[#0F766E] text-[#0F766E]'
                    : 'bg-[#F7F9F8] border-[#E2E8F0] text-[#4B5563] hover:border-[#0F766E] hover:text-[#111827]'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {/* MODE B: Search by CV (Saved CV vs Upload CV) */}
        {mode === 'cv' && (
          <div className="rounded-xl bg-[#F7F9F8] border border-[#E2E8F0] p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setCvSubMode('saved');
                  setHelperWarning('');
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                  cvSubMode === 'saved'
                    ? 'bg-[#F0FDFA] border-[#0F766E] text-[#0F766E]'
                    : 'bg-white border-[#E2E8F0] text-[#4B5563] hover:text-[#111827]'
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
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                  cvSubMode === 'upload'
                    ? 'bg-[#F0FDFA] border-[#0F766E] text-[#0F766E]'
                    : 'bg-white border-[#E2E8F0] text-[#4B5563] hover:text-[#111827]'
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
                    className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#111827] focus:outline-none focus:border-[#0F766E]"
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
                  <div className="flex-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs text-[#4B5563]">
                    <span>No saved CV found in your workspace yet.</span>
                    <button
                      type="button"
                      onClick={() => navigate('/builder')}
                      className="text-[#0F766E] hover:text-[#115E59] font-semibold"
                    >
                      Build a CV or upload a file →
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <label className="flex flex-col sm:flex-row items-center justify-between gap-3 border border-dashed border-[#E2E8F0] hover:border-[#0F766E] rounded-xl px-4 py-3 cursor-pointer bg-white transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#F0FDFA] flex items-center justify-center text-[#0F766E] shrink-0">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#111827]">
                      {uploadedFile ? uploadedFile.name : 'Choose a PDF, DOC, DOCX, or TXT resume file'}
                    </div>
                    <div className="text-[11px] text-[#6B7280]">
                      Skills and target role are extracted automatically to match live openings
                    </div>
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-lg bg-[#F3F4F6] text-[11px] font-semibold text-[#111827] shrink-0">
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
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (helperWarning) setHelperWarning('');
                }}
                placeholder="Enter role or field (e.g. Full-Stack AI Engineer)"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#0F766E]"
              />
            </div>
          )}

          <div className={`${mode === 'role' ? 'lg:col-span-3' : 'lg:col-span-5'} min-w-0 relative`}>
            <MapPin className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (e.g. San Francisco, Remote)"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          <div className={`${mode === 'role' ? 'lg:col-span-2' : 'lg:col-span-3'} min-w-0`}>
            <select
              value={employmentType}
              onChange={(e) => setEmploymentType(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-[#E2E8F0] text-xs bg-white text-[#111827] focus:outline-none focus:border-[#0F766E]"
            >
              <option value="">Any Type</option>
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Contract">Contract</option>
              <option value="Internship">Internship</option>
            </select>
          </div>

          <label className={`${mode === 'role' ? 'lg:col-span-1' : 'lg:col-span-2'} flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#4B5563] cursor-pointer hover:bg-[#F3F4F6]`}>
            <input
              type="checkbox"
              checked={remoteOnly}
              onChange={(e) => setRemoteOnly(e.target.checked)}
              className="rounded border-[#E2E8F0] text-[#0F766E]"
            />
            Remote
          </label>

          <button
            type="submit"
            disabled={loading}
            className="lg:col-span-2 py-2.5 px-4 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Briefcase className="w-4 h-4" />}
            Find Jobs
          </button>
        </div>

        {helperWarning && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-800">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{helperWarning}</span>
          </div>
        )}

        {(jobs.length > 0 || inferredQuery) && (
          <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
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
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    sourceFilter === tab.id
                      ? 'bg-[#F0FDFA] text-[#0F766E] border-[#0F766E]'
                      : 'bg-[#F3F4F6] text-[#4B5563] border-transparent hover:text-[#111827]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {inferredQuery && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#6B7280]">
                <span>
                  Query: <strong className="text-[#111827]">{inferredQuery}</strong>
                </span>
                {inferredSkills.map((sk, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#4B5563] text-[10.5px] font-medium"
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
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="rounded-xl bg-white border border-[#E2E8F0] p-5 space-y-3 animate-pulse">
              <div className="flex gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#F3F4F6]" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-[#F3F4F6] rounded w-2/3" />
                  <div className="h-3 bg-[#F7F9F8] rounded w-1/3" />
                </div>
              </div>
              <div className="h-3 bg-[#F7F9F8] rounded w-full" />
            </div>
          ))}
        </div>
      ) : filteredJobs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredJobs.map((job) => {
            const matchScore = job.match_score;
            const targetUrl = job.post_url || job.apply_url || '#';
            const displaySource = job.source || job.platform || 'External Portal';

            return (
              <div
                key={job.id}
                className="min-w-0 rounded-xl bg-white border border-[#E2E8F0] p-5 hover:border-[#0F766E]/50 transition-colors shadow-soft flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <CompanyAvatar name={job.company} logo={job.company_logo} />
                      <div className="min-w-0">
                        <h3 className="font-semibold text-sm text-[#111827] truncate">
                          {job.title}
                        </h3>
                        <p className="text-xs font-medium text-[#6B7280] truncate">{job.company}</p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold ${
                          job.is_linkedin
                            ? 'bg-[#0A66C2] text-white'
                            : 'bg-[#F3F4F6] text-[#4B5563]'
                        }`}
                      >
                        {job.is_linkedin ? 'LinkedIn' : displaySource}
                      </span>

                      {matchScore !== null && matchScore !== undefined && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#D97706] text-[11px] font-bold">
                          {matchScore}% ATS Match
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 text-[11px] text-[#4B5563]">
                    <span className="inline-flex items-center gap-1 bg-[#F7F9F8] px-2.5 py-1 rounded-md border border-[#E2E8F0]">
                      <MapPin className="w-3 h-3 text-[#6B7280]" />
                      {job.location}
                    </span>
                    {job.is_remote && (
                      <span className="px-2.5 py-1 rounded-md bg-[#F0FDFA] text-[#0F766E] font-medium">
                        Remote
                      </span>
                    )}
                    {job.salary && (
                      <span className="inline-flex items-center gap-1 bg-[#FEF3C7] text-[#D97706] px-2.5 py-1 rounded-md font-medium">
                        <DollarSign className="w-3 h-3" />
                        {job.salary}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 bg-[#F7F9F8] px-2.5 py-1 rounded-md border border-[#E2E8F0]">
                      <Clock className="w-3 h-3 text-[#6B7280]" />
                      {job.employment_type}
                    </span>
                  </div>

                  {job.match_reason && (
                    <div className="rounded-lg bg-[#FEF3C7] border border-[#FDE68A] px-3 py-2 text-[11.5px] text-[#111827]">
                      <span className="font-semibold text-[#D97706]">Match Insight: </span>
                      {job.match_reason}
                    </div>
                  )}

                  {job.description_snippet && (
                    <p className="text-xs text-[#4B5563] line-clamp-2 leading-relaxed">
                      {job.description_snippet}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
                  <span className="text-[11px] text-[#6B7280]">
                    Posted: {job.posted_at || 'Recent'}
                  </span>
                  <a
                    href={targetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold transition-colors"
                  >
                    Apply Now
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl bg-white border border-dashed border-[#E2E8F0] p-12 text-center shadow-soft">
          <div className="w-11 h-11 rounded-xl bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center mx-auto mb-3">
            <Briefcase className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-[#111827]">
            {hasSearched ? 'No jobs matched this filter' : 'Choose a Search Mode Above to Find Live Jobs'}
          </h3>
          <p className="text-xs text-[#6B7280] mt-1 max-w-md mx-auto">
            {hasSearched
              ? 'Try switching to "All Sources" or adjusting your search query.'
              : 'Enter a role or click a quick field chip in "Search by Role / Field", or switch to "Search by CV" to use your saved or uploaded resume.'}
          </p>
        </div>
      )}
    </div>
  );
}
