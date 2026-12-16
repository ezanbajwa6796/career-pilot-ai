import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Upload,
  FileText,
  Target,
  CheckCircle2,
  AlertTriangle,
  Wrench,
  Sparkles,
  Loader2,
  Copy,
  Check,
  AlertCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import { useCareer } from '../context/CareerContext';

function RadialScoreGauge({ score = 0, grade = '' }) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  const color =
    clamped >= 75 ? 'text-[#D97706]' : clamped >= 55 ? 'text-[#0F766E]' : 'text-amber-600';

  return (
    <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
      <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#FEF3C7"
          strokeWidth="11"
        />
        <motion.circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
          className={color}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-[#111827]">{clamped}%</span>
        <span className="text-[10px] font-medium text-[#6B7280] uppercase tracking-wider">
          ATS Score
        </span>
        {grade && (
          <span className="mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FEF3C7] text-[#D97706]">
            Grade {grade}
          </span>
        )}
      </div>
    </div>
  );
}

export default function AnalyzerPage() {
  const { resumes, cvData, latestAtsResult, saveAtsToActiveResume, selectResume } = useCareer();

  const [sourceMode, setSourceMode] = useState('saved');
  const [selectedFile, setSelectedFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(latestAtsResult);
  const [copiedIdx, setCopiedIdx] = useState(null);

  const handleAnalyze = async () => {
    setError('');
    setLoading(true);
    try {
      let analysis;
      if (sourceMode === 'pdf') {
        if (!selectedFile) {
          throw new Error('Please choose a PDF resume file to analyze.');
        }
        analysis = await api.analyzeCVPdf(selectedFile, jobDescription);
      } else {
        analysis = await api.analyzeSavedCV({
          cv_data: cvData,
          job_description: jobDescription,
        });
      }
      setResult(analysis);
      await saveAtsToActiveResume(analysis);
    } catch (err) {
      setError(err.message || 'ATS analysis failed. Please check your input.');
    } finally {
      setLoading(false);
    }
  };

  const copyFix = (idx, text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const breakdownList = result?.breakdown
    ? [
        { key: 'impact', label: 'Impact & Metrics', data: result.breakdown.impact },
        { key: 'keywords', label: 'Keyword Relevance', data: result.breakdown.keywords },
        { key: 'formatting', label: 'ATS Formatting', data: result.breakdown.formatting },
        { key: 'clarity', label: 'Clarity & Conciseness', data: result.breakdown.clarity },
      ]
    : [];

  return (
    <div className="w-full max-w-none space-y-6">
      <div className="w-full min-w-0">
        <div className="text-xs font-medium text-[#6B7280] mb-1">Workspace / ATS Resume Analyzer</div>
        <h1 className="text-2xl font-bold text-[#111827]">ATS Resume Analyzer</h1>
        <p className="text-sm text-[#4B5563] mt-0.5">
          Benchmark your resume against Applicant Tracking System criteria and receive concrete section rewrites.
        </p>
      </div>

      {/* Top Row: Input Panel + ATS Score & Section Breakdown */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 w-full min-w-0 rounded-xl bg-white border border-[#E2E8F0] p-5 shadow-soft flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="inline-flex p-1 rounded-lg bg-[#F3F4F6] w-full">
              <button
                type="button"
                onClick={() => setSourceMode('saved')}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-all flex items-center justify-center gap-1.5 ${
                  sourceMode === 'saved'
                    ? 'bg-white text-[#0F766E] shadow-soft'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Saved CV
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('pdf')}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-all flex items-center justify-center gap-1.5 ${
                  sourceMode === 'pdf'
                    ? 'bg-white text-[#0F766E] shadow-soft'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                Upload PDF
              </button>
            </div>

            {sourceMode === 'saved' ? (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#111827]">Selected Resume</label>
                {resumes.length > 0 ? (
                  <select
                    onChange={(e) => {
                      const found = resumes.find((r) => r.id === e.target.value);
                      if (found) selectResume(found);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs font-medium bg-white text-[#111827]"
                  >
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="rounded-lg bg-[#F7F9F8] border border-[#E2E8F0] p-3 text-xs text-[#4B5563]">
                    Using your current CV draft ({cvData.personalInfo?.fullName || 'Your Name'}).
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Upload PDF Resume
                </label>
                <label className="flex flex-col items-center justify-center border border-dashed border-[#E2E8F0] hover:border-[#0F766E] rounded-xl p-5 cursor-pointer bg-[#F7F9F8] hover:bg-[#F0FDFA]/40 transition-colors text-center">
                  <Upload className="w-5 h-5 text-[#0F766E] mb-2" />
                  <span className="text-xs font-semibold text-[#111827] truncate max-w-full">
                    {selectedFile ? selectedFile.name : 'Click to choose a .pdf resume'}
                  </span>
                  <span className="text-[11px] text-[#6B7280] mt-1">Text-based PDF up to 10MB</span>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Target Job Description (Optional)
              </label>
              <textarea
                rows={4}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste target job description for keyword gap & role-fit scoring..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] text-xs leading-relaxed bg-white text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            {error && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 flex items-start gap-2 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Running ATS Audit...
              </>
            ) : (
              <>
                <Target className="w-4 h-4" />
                Analyze CV Now
              </>
            )}
          </button>
        </div>

        {/* Top Right Summary + Breakdown */}
        <div className="lg:col-span-7 w-full min-w-0 flex flex-col gap-6">
          {loading ? (
            <div className="flex-1 rounded-xl bg-white border border-[#E2E8F0] p-8 space-y-5 animate-pulse shadow-soft">
              <div className="h-6 bg-[#F3F4F6] rounded w-1/3" />
              <div className="grid grid-cols-2 gap-4">
                <div className="h-28 bg-[#F7F9F8] rounded-xl" />
                <div className="h-28 bg-[#F7F9F8] rounded-xl" />
                <div className="h-28 bg-[#F7F9F8] rounded-xl" />
                <div className="h-28 bg-[#F7F9F8] rounded-xl" />
              </div>
            </div>
          ) : result ? (
            <>
              <div className="w-full min-w-0 rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-soft flex flex-col sm:flex-row items-center gap-6">
                <RadialScoreGauge score={result.overall_score} grade={result.grade} />
                <div className="flex-1 min-w-0 text-center sm:text-left break-words">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D97706] mb-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    ATS Executive Verdict
                  </div>
                  <h2 className="text-xl font-bold text-[#111827]">
                    {result.overall_score >= 80
                      ? 'Excellent — Strong ATS-Ready Profile'
                      : result.overall_score >= 60
                      ? 'Solid Foundation — Needs Targeted Polish'
                      : 'High Risk of ATS Filtering'}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#4B5563] leading-relaxed">
                    {result.summary}
                  </p>
                </div>
              </div>

              <div className="w-full rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-soft flex-1">
                <h3 className="text-xs font-bold text-[#111827] uppercase tracking-wider mb-4">
                  Section-by-Section Breakdown
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {breakdownList.map(({ key, label, data }) => {
                    const s = data?.score ?? 0;
                    const barColor =
                      s >= 80 ? 'bg-[#D97706]' : s >= 60 ? 'bg-[#0F766E]' : 'bg-amber-500';
                    return (
                      <div key={key} className="min-w-0 rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] p-4">
                        <div className="flex items-center justify-between text-xs font-semibold text-[#111827] mb-2">
                          <span>{label}</span>
                          <span className="text-[#D97706] font-bold">{s}/100</span>
                        </div>
                        <div className="h-2 rounded-full bg-white border border-[#E2E8F0] overflow-hidden mb-2.5">
                          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${s}%` }} />
                        </div>
                        <p className="text-[11.5px] text-[#4B5563] leading-relaxed">
                          {data?.feedback}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 rounded-xl bg-white border border-dashed border-[#E2E8F0] p-12 flex flex-col items-center justify-center text-center shadow-soft">
              <div className="w-11 h-11 rounded-xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center mx-auto mb-3">
                <Target className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-[#111827]">No ATS Audit Run Yet</h3>
              <p className="text-xs text-[#6B7280] mt-1">
                Select your saved CV or upload a PDF on the left to get an instant score breakdown, keyword audit, and concrete rewrites.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Strengths & Weaknesses */}
      {result && !loading && (
        <>
          <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="w-full min-w-0 rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-soft space-y-3">
              <h3 className="text-xs font-bold text-[#D97706] uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                Strengths
              </h3>
              <div className="space-y-2.5">
                {(result.strengths || []).map((st, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#FEF3C7] border border-[#FDE68A] p-3.5"
                  >
                    <div className="text-xs font-bold text-[#D97706]">{st.title}</div>
                    <p className="text-xs text-[#111827]/80 mt-1 leading-relaxed">{st.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="w-full min-w-0 rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-soft space-y-3">
              <h3 className="text-xs font-bold text-rose-600 uppercase tracking-wider flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Weaknesses &amp; Red Flags
              </h3>
              <div className="space-y-2.5">
                {(result.weaknesses || []).map((wk, idx) => {
                  const high = wk.severity === 'high';
                  return (
                    <div
                      key={idx}
                      className={`rounded-xl border p-3.5 ${
                        high ? 'bg-rose-50 border-rose-200' : 'bg-amber-50 border-amber-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-bold ${high ? 'text-rose-700' : 'text-amber-800'}`}>
                          {wk.title}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            high ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {wk.severity || 'medium'}
                        </span>
                      </div>
                      <p className="text-xs mt-1 leading-relaxed text-[#4B5563]">{wk.detail}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Full-Width 3-Column Grid: Actionable Fixes */}
          <div className="w-full rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-soft space-y-4">
            <h3 className="text-xs font-bold text-[#111827] uppercase tracking-wider flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#0F766E]" />
              Actionable Fixes &amp; One-Click Suggestions
            </h3>
            <div className="w-full grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {(result.actionable_fixes || []).map((fix, idx) => (
                <div
                  key={idx}
                  className="min-w-0 rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] p-4 flex flex-col justify-between gap-3 break-words"
                >
                  <div>
                    <span className="inline-block px-2 py-0.5 rounded-md bg-[#F0FDFA] text-[#0F766E] text-[10px] font-bold uppercase tracking-wider mb-2">
                      {fix.section}
                    </span>
                    <div className="text-xs font-bold text-[#111827]">{fix.issue}</div>
                    <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">{fix.suggestion}</p>
                    {fix.example_rewrite && (
                      <div className="mt-2.5 rounded-lg bg-white border border-[#E2E8F0] p-2.5 text-[11px] text-[#111827] italic">
                        &ldquo;{fix.example_rewrite}&rdquo;
                      </div>
                    )}
                  </div>
                  {fix.example_rewrite && (
                    <button
                      type="button"
                      onClick={() => copyFix(idx, fix.example_rewrite)}
                      className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] hover:border-[#0F766E] text-[11px] font-semibold text-[#0F766E] transition-colors"
                    >
                      {copiedIdx === idx ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#D97706]" />
                          Copied Rewrite
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Suggested Rewrite
                        </>
                      )}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
