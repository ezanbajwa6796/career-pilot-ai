import { useState } from 'react';
import { Mail, Sparkles, Copy, Check, Loader2, AlertCircle } from 'lucide-react';
import { api } from '../lib/api';
import { useCareer } from '../context/CareerContext';

export default function CoverLettersPage() {
  const { cvData, targetRole } = useCareer();

  const [role, setRole] = useState(targetRole || cvData.personalInfo?.jobTitle || 'Full-Stack AI Engineer');
  const [company, setCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [tone, setTone] = useState('Concise & Executive');
  const [letter, setLetter] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!role.trim()) {
      setError('Please enter a target job role.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const prompt = `Write a tailored, human-sounding cover letter for the role "${role.trim()}"${
        company.trim() ? ` at "${company.trim()}"` : ''
      } in a ${tone} tone. Use only facts and skills from the candidate's active CV context. Do not use generic cliches. Keep it 3-4 concise paragraphs.${
        jobDescription.trim() ? `\n\nJob Description:\n${jobDescription.trim()}` : ''
      }`;
      const res = await api.sendChatMessage({
        message: prompt,
        history: [],
        context: {
          cv_data: cvData,
          target_role: role.trim(),
        },
        session_id: 'cover-letter',
      });
      setLetter(res.reply || '');
    } catch (err) {
      setError(err.message || 'Could not generate cover letter right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!letter) return;
    navigator.clipboard.writeText(letter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full max-w-none space-y-6">
      <div className="w-full min-w-0">
        <div className="text-xs font-medium text-[#6B7280] mb-1">Workspace / Cover Letters</div>
        <h1 className="text-2xl font-bold text-[#111827]">AI Cover Letter Studio</h1>
        <p className="text-sm text-[#4B5563] mt-0.5">
          Draft role-specific cover letters grounded directly in your active CV experience and target job description.
        </p>
      </div>

      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 w-full min-w-0 bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-4 shadow-soft"
        >
          <div>
            <label className="block text-xs font-medium text-[#111827] mb-1.5">Target Role</label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Full-Stack AI Engineer"
              className="w-full px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#4338CA]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">Company Name</label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Nexus Tech"
                className="w-full px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#4338CA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">Tone</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#4338CA]"
              >
                <option>Concise &amp; Executive</option>
                <option>Technical &amp; Direct</option>
                <option>Warm &amp; Collaborative</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#111827] mb-1.5">
              Job Description (Optional)
            </label>
            <textarea
              rows={5}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job posting requirements to tailor your cover letter..."
              className="w-full px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#4338CA]"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 flex items-start gap-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? 'Drafting Cover Letter...' : 'Generate Tailored Cover Letter'}
          </button>
        </form>

        <div className="lg:col-span-7 w-full min-w-0 bg-white border border-[#E5E7EB] rounded-xl p-6 shadow-soft min-h-[420px] flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E5E7EB]">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#4338CA]" />
              <span className="text-sm font-semibold text-[#111827]">Generated Cover Letter</span>
            </div>
            {letter && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-xs font-semibold text-[#111827]"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Text'}
              </button>
            )}
          </div>

          {letter ? (
            <textarea
              value={letter}
              onChange={(e) => setLetter(e.target.value)}
              rows={15}
              className="flex-1 w-full mt-4 text-sm text-[#111827] leading-relaxed bg-transparent focus:outline-none resize-none"
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] text-[#4338CA] flex items-center justify-center mb-3">
                <Mail className="w-5 h-5" />
              </div>
              <div className="text-sm font-semibold text-[#111827]">No cover letter generated yet</div>
              <p className="text-xs text-[#6B7280] mt-1 max-w-sm">
                Enter your target role and optional job posting on the left to draft a tailored letter using your active CV.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
