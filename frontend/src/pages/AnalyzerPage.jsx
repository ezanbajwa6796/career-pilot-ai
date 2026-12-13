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
    clamped >= 80
      ? 'text-emerald-400'
      : clamped >= 60
      ? 'text-cyan-400'
      : 'text-amber-400';

  return (
    <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
      <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="11"
          className="text-white/10"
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
          transition={{ duration: 1.0, ease: 'easeOut' }}
          className={color}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-3xl font-extrabold text-white">{clamped}</span>
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
          out of 100
        </span>
        {grade && (
          <span className="mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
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
      <div className="w-full">
        <h1 className="font-display text-2xl font-bold text-white">ATS CV Analyzer</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Benchmark your resume with Groq AI against real Applicant Tracking System criteria.
        </p>
      </div>

      {/* Top Row: Upload/Select Card (lg:col-span-5) + ATS Score & Section Breakdown (lg:col-span-7) */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Input Panel */}
        <div className="lg:col-span-5 w-full min-w-0 rounded-2xl bg-[#111827]/75 backdrop-blur-xl border border-white/10 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="inline-flex p-1 rounded-xl bg-[#090D16] border border-white/10 w-full">
              <button
                type="button"
                onClick={() => setSourceMode('saved')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  sourceMode === 'saved'
                    ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Saved CV
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('pdf')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  sourceMode === 'pdf'
                    ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                Upload PDF
              </button>
            </div>

            {sourceMode === 'saved' ? (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-300">Selected Resume</label>
                {resumes.length > 0 ? (
                  <select
                    onChange={(e) => {
                      const found = resumes.find((r) => r.id === e.target.value);
                      if (found) selectResume(found);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 text-xs font-medium bg-[#090D16] text-white"
                  >
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="rounded-xl bg-[#090D16] border border-white/10 p-3 text-xs text-slate-300">
                    Using your current CV draft ({cvData.personalInfo?.fullName || 'Draft'}).
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Upload PDF Resume (pdfplumber)
                </label>
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-white/15 hover:border-emerald-400/60 rounded-2xl p-5 cursor-pointer bg-[#090D16]/60 hover:bg-emerald-500/10 transition-all text-center">
                  <Upload className="w-6 h-6 text-emerald-400 mb-2" />
                  <span className="text-xs font-semibold text-white truncate max-w-full">
                    {selectedFile ? selectedFile.name : 'Click to choose a .pdf resume'}
                  </span>
                  <span className="text-[11px] text-slate-400 mt-1">Text-based PDF up to 10MB</span>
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
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Target Job Description (Optional)
              </label>
              <textarea
                rows={4}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste target job description for keyword gap & role-fit scoring..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 text-xs leading-relaxed bg-[#090D16] text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 flex items-start gap-2 text-xs text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 text-sm font-bold shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Running Deep ATS Audit...
              </>
            ) : (
              <>
                <Target className="w-4 h-4" />
                Analyze CV Now
              </>
            )}
          </button>
        </div>

        {/* Top Right Summary + Breakdown (lg:col-span-7) */}
        <div className="lg:col-span-7 w-full min-w-0 flex flex-col gap-6">
          {loading ? (
            <div className="flex-1 rounded-2xl bg-[#111827]/75 border border-white/10 p-8 space-y-5 animate-pulse">
              <div className="h-6 bg-white/10 rounded w-1/3" />
              <div className="grid grid-cols-2 gap-4">
                <div className="h-28 bg-white/5 rounded-xl" />
                <div className="h-28 bg-white/5 rounded-xl" />
                <div className="h-28 bg-white/5 rounded-xl" />
                <div className="h-28 bg-white/5 rounded-xl" />
              </div>
            </div>
          ) : result ? (
            <>
              {/* Executive Verdict + Gauge */}
              <div className="w-full min-w-0 rounded-2xl bg-[#111827]/75 backdrop-blur-xl border border-white/10 p-6 flex flex-col sm:flex-row items-center gap-6">
                <RadialScoreGauge score={result.overall_score} grade={result.grade} />
                <div className="flex-1 min-w-0 text-center sm:text-left break-words">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 mb-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    ATS Executive Verdict
                  </div>
                  <h2 className="font-display text-xl font-bold text-white">
                    {result.overall_score >= 80
                      ? 'Strong ATS-Ready Profile'
                      : result.overall_score >= 60
                      ? 'Solid Foundation — Needs Polish'
                      : 'High Risk of ATS Filtering'}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                    {result.summary}
                  </p>
                </div>
              </div>

              {/* Section-by-Section Breakdown */}
              <div className="w-full rounded-2xl bg-[#111827]/75 backdrop-blur-xl border border-white/10 p-6 flex-1">
                <h3 className="font-display text-sm font-bold text-white uppercase tracking-wider mb-4">
                  Section-by-Section Breakdown
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {breakdownList.map(({ key, label, data }) => {
                    const s = data?.score ?? 0;
                    const barColor =
                      s >= 80 ? 'bg-emerald-400' : s >= 60 ? 'bg-cyan-400' : 'bg-amber-400';
                    return (
                      <div key={key} className="rounded-xl border border-white/10 bg-[#090D16]/70 p-4">
                        <div className="flex items-center justify-between text-xs font-bold text-white mb-2">
                          <span>{label}</span>
                          <span className="text-emerald-300">{s}/100</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden mb-2.5">
                          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${s}%` }} />
                        </div>
                        <p className="text-[11.5px] text-slate-400 leading-relaxed">
                          {data?.feedback}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 rounded-2xl bg-[#111827]/40 border border-dashed border-white/15 p-12 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 flex items-center justify-center mx-auto mb-3">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="font-display text-base font-bold text-white">No ATS Audit Run Yet</h3>
              <p className="text-xs text-slate-400 mt-1">
                Select your saved CV or upload a PDF on the left to get an instant score breakdown, keyword audit, and concrete rewrites.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Full-Width Strengths & Weaknesses Row */}
      {result && !loading && (
        <>
          <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="w-full rounded-2xl bg-[#111827]/75 border border-white/10 p-6 space-y-3">
              <h3 className="font-display text-sm font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                Strengths
              </h3>
              <div className="space-y-2.5">
                {(result.strengths || []).map((st, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3.5"
                  >
                    <div className="text-xs font-bold text-emerald-300">{st.title}</div>
                    <p className="text-xs text-emerald-100/80 mt-1 leading-relaxed">{st.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="w-full rounded-2xl bg-[#111827]/75 border border-white/10 p-6 space-y-3">
              <h3 className="font-display text-sm font-bold text-rose-400 uppercase tracking-wider flex items-center gap-2">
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
                        high
                          ? 'bg-rose-500/10 border-rose-500/30'
                          : 'bg-amber-500/10 border-amber-500/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-bold ${high ? 'text-rose-300' : 'text-amber-300'}`}>
                          {wk.title}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            high
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {wk.severity || 'medium'}
                        </span>
                      </div>
                      <p className="text-xs mt-1 leading-relaxed text-slate-300">{wk.detail}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Full-Width 3-Column Grid: Actionable Fixes & One-Click Suggestions */}
          <div className="w-full rounded-2xl bg-[#111827]/75 border border-white/10 p-6 space-y-4">
            <h3 className="font-display text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Wrench className="w-4 h-4 text-cyan-400" />
              Actionable Fixes &amp; One-Click Suggestions
            </h3>
            <div className="w-full grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {(result.actionable_fixes || []).map((fix, idx) => (
                <div
                  key={idx}
                  className="min-w-0 rounded-xl border border-white/10 bg-[#090D16]/70 p-4 flex flex-col justify-between gap-3 break-words"
                >
                  <div>
                    <span className="inline-block px-2 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 text-[10px] font-bold uppercase tracking-wider mb-2">
                      {fix.section}
                    </span>
                    <div className="text-xs font-bold text-white">{fix.issue}</div>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{fix.suggestion}</p>
                    {fix.example_rewrite && (
                      <div className="mt-2.5 rounded-lg bg-black/40 border border-white/10 p-2.5 text-[11px] text-slate-200 italic">
                        &ldquo;{fix.example_rewrite}&rdquo;
                      </div>
                    )}
                  </div>
                  {fix.example_rewrite && (
                    <button
                      type="button"
                      onClick={() => copyFix(idx, fix.example_rewrite)}
                      className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 hover:border-emerald-400/50 text-[11px] font-semibold text-emerald-300 transition-colors"
                    >
                      {copiedIdx === idx ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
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
