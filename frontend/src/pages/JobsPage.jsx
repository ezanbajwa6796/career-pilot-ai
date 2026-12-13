import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
} from 'lucide-react';
import { api } from '../lib/api';
import { useCareer } from '../context/CareerContext';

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
  const { cvData } = useCareer();
  const [searchParams] = useSearchParams();

  const [mode, setMode] = useState('match');
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [employmentType, setEmploymentType] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all'); // 'all' | 'linkedin' | 'other'

  const [jobs, setJobs] = useState([]);
  const [inferredQuery, setInferredQuery] = useState('');
  const [inferredSkills, setInferredSkills] = useState([]);
  const [sourcesUsed, setSourcesUsed] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const runSearch = async ({ overrideMode, overrideQuery } = {}) => {
    const activeMode = overrideMode || mode;
    const activeQuery = (overrideQuery ?? query).trim();

    setError('');
    setLoading(true);
    setHasSearched(true);

    try {
      let res;
      if (activeMode === 'match') {
        res = await api.matchJobs({
          mode: 'match',
          cv_data: cvData,
          location,
          remote_only: remoteOnly,
          employment_type: employmentType,
        });
      } else {
        if (!activeQuery) {
          throw new Error('Please enter a job title or keyword.');
        }
        res = await api.searchJobsGet({
          query: activeQuery,
          location,
          remote_only: remoteOnly,
          employment_type: employmentType,
          mode: 'custom',
        });
      }
      setJobs(res.jobs || []);
      setInferredQuery(res.inferred_query || '');
      setInferredSkills(res.inferred_skills || []);
      setSourcesUsed(res.sources_used || []);
      setSourceFilter('all');
    } catch (err) {
      setError(err.message || 'Unable to fetch live jobs right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const urlQ = searchParams.get('q');
    if (urlQ && urlQ.trim()) {
      setMode('custom');
      setQuery(urlQ.trim());
      runSearch({ overrideMode: 'custom', overrideQuery: urlQ.trim() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    runSearch();
  };

  const linkedinCount = useMemo(() => jobs.filter((j) => j.is_linkedin).length, [jobs]);
  const otherCount = useMemo(() => jobs.filter((j) => !j.is_linkedin).length, [jobs]);

  const filteredJobs = useMemo(() => {
    if (sourceFilter === 'linkedin') return jobs.filter((j) => j.is_linkedin);
    if (sourceFilter === 'other') return jobs.filter((j) => !j.is_linkedin);
    return jobs;
  }, [jobs, sourceFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          Live LinkedIn &amp; Multi-Platform Job Finder
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Real-time LinkedIn postings, Google Jobs &amp; JSearch opportunities with direct Apply links and AI CV Match %.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-slate-900/70 backdrop-blur-xl border border-white/10 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-[#060913] border border-white/10">
            <button
              type="button"
              onClick={() => setMode('match')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                mode === 'match'
                  ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Match My CV
            </button>
            <button
              type="button"
              onClick={() => setMode('custom')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                mode === 'custom'
                  ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              Custom Search
            </button>
          </div>

          {sourcesUsed.length > 0 && (
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 rounded-full">
              <Wifi className="w-3 h-3" />
              Live feed: {sourcesUsed.join(' + ')}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          {mode === 'custom' ? (
            <div className="lg:col-span-4 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Job title (e.g. Software Engineer, Product Designer)"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-white/10 bg-[#060913] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          ) : (
            <div className="lg:col-span-4 rounded-xl bg-emerald-500/10 border border-emerald-400/25 px-3.5 py-2.5 flex items-center gap-2 text-xs text-emerald-200">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">
                Auto-matching from CV:{' '}
                <strong className="text-white">
                  {cvData.personalInfo?.jobTitle || cvData.personalInfo?.fullName || 'Active CV'}
                </strong>
              </span>
            </div>
          )}

          <div className="lg:col-span-3 relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (e.g. New York, London)"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-white/10 bg-[#060913] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="lg:col-span-2">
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

          <label className="lg:col-span-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-white/10 bg-[#060913] text-xs font-medium text-slate-300 cursor-pointer hover:bg-white/[0.06]">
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
            {mode === 'match' ? 'Find & Rank' : 'Search Jobs'}
          </button>
        </div>

        {/* Source Filter Tabs + Inferred Query */}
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
            {hasSearched ? 'No jobs matched this filter' : 'Ready to search LinkedIn & global job boards'}
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
            {hasSearched
              ? 'Try switching to "All Sources" or broadening your search terms.'
              : 'Use "Match My CV" to automatically discover & rank live openings tailored to your resume, or run a Custom Search.'}
          </p>
        </div>
      )}
    </div>
  );
}
