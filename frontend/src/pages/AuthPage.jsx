import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  FileText,
  Briefcase,
  Check,
  Shield,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';

export default function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signInWithEmail, signUpWithEmail, resetPassword } = useAuth();

  const [mode, setMode] = useState(location.pathname === '/signup' ? 'signup' : 'login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  useEffect(() => {
    setMode(location.pathname === '/signup' ? 'signup' : 'login');
  }, [location.pathname]);

  useEffect(() => {
    if (user) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const toggleMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setInfoMessage('');
    navigate(nextMode === 'signup' ? '/signup' : '/login', { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      if (mode === 'signup') {
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters long.');
        }
        const data = await signUpWithEmail(email.trim(), password, fullName.trim());
        if (data?.session) {
          navigate('/dashboard', { replace: true });
          return;
        }
        try {
          const signInData = await signInWithEmail(email.trim(), password);
          if (signInData?.session) {
            navigate('/dashboard', { replace: true });
            return;
          }
        } catch (loginErr) {
          if (String(loginErr?.message || '').toLowerCase().includes('confirm')) {
            setInfoMessage(
              'Account created! Please confirm your email if required by your Supabase project settings.'
            );
            return;
          }
          throw loginErr;
        }
        navigate('/dashboard', { replace: true });
      } else {
        await signInWithEmail(email.trim(), password);
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setInfoMessage('');
    if (!email.trim()) {
      setError('Enter your email address first to receive a password reset link.');
      return;
    }
    try {
      await resetPassword(email.trim());
      setInfoMessage(`Password reset link sent to ${email.trim()}.`);
    } catch (err) {
      setError(err.message || 'Could not send reset email.');
    }
  };

  const ringRadius = 21;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - 0.94);

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-[#FFFFFF] text-[#111827]">
      {/* LEFT SIDE (50%): Product Showcase on Warm Cool Alabaster + Subtle Architectural Grid */}
      <div className="order-2 lg:order-1 bg-arch-grid border-t lg:border-t-0 lg:border-r border-[#E2E8F0] px-6 py-10 sm:px-12 lg:px-14 xl:px-20 flex flex-col justify-between gap-10">
        <div className="max-w-lg mx-auto lg:mx-0 w-full">
          <div className="mb-10 hidden lg:block">
            <BrandLogo />
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] leading-[1.15]">
            Your career co-pilot, powered by AI.
          </h1>
          <p className="mt-3 text-base text-[#4B5563] leading-relaxed">
            Build ATS-optimized resumes, analyze skill gaps, and land your next role.
          </p>

          {/* Three Stacked White Preview Cards */}
          <div className="mt-9 space-y-4">
            {/* 1. AI CV Builder */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-soft"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#111827] truncate">
                      AI CV Builder — Full-Stack AI Engineer Resume
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#4B5563]">
                      <span className="px-2 py-0.5 rounded-md bg-[#F3F4F6]">Summary</span>
                      <span>&bull;</span>
                      <span className="px-2 py-0.5 rounded-md bg-[#F3F4F6]">Experience</span>
                      <span>&bull;</span>
                      <span className="px-2 py-0.5 rounded-md bg-[#F3F4F6]">Skills</span>
                    </div>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold shrink-0">
                  <Check className="w-3 h-3" />
                  Completed &amp; Formatted
                </span>
              </div>
            </motion.div>

            {/* 2. ATS Match Score (Warm Amber-Gold Ring) */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: 0.06 }}
              className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-soft"
            >
              <div className="flex items-center gap-4">
                <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                  <svg className="w-14 h-14 -rotate-90" viewBox="0 0 52 52">
                    <circle
                      cx="26"
                      cy="26"
                      r={ringRadius}
                      fill="none"
                      stroke="#FEF3C7"
                      strokeWidth="5"
                    />
                    <circle
                      cx="26"
                      cy="26"
                      r={ringRadius}
                      fill="none"
                      stroke="#D97706"
                      strokeWidth="5"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute text-xs font-bold text-[#D97706]">94%</span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-[#111827]">
                      ATS Match Score: 94%
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#D97706] text-[11px] font-semibold">
                      Excellent
                    </span>
                  </div>
                  <p className="text-xs text-[#6B7280] mt-1">
                    +14 Keywords Matched &bull; ATS Approved
                  </p>
                </div>
              </div>
            </motion.div>

            {/* 3. AI Job Finder */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: 0.12 }}
              className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-soft"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#F3F4F6] text-[#111827] flex items-center justify-center shrink-0 mt-0.5">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#6B7280]">
                      AI Job Finder: 12 Matches Found
                    </div>
                    <div className="text-sm font-semibold text-[#111827] mt-0.5 flex flex-wrap items-center gap-2">
                      <span>AI Engineer — Nexus Tech</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#D97706] text-[11px] font-semibold">
                        96% Match
                      </span>
                    </div>
                  </div>
                </div>

                <span className="px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold shrink-0">
                  Apply Now
                </span>
              </div>
            </motion.div>
          </div>
        </div>

        <div className="max-w-lg mx-auto lg:mx-0 w-full text-xs text-[#6B7280]">
          CareerPilot AI Workspace &bull; Precision tools for resume authoring and job matching
        </div>
      </div>

      {/* RIGHT SIDE (50%): Clean White Authentication Card */}
      <div className="order-1 lg:order-2 bg-[#FFFFFF] px-6 py-10 sm:px-12 flex flex-col items-center justify-center">
        <div className="w-full max-w-md mb-6 lg:hidden">
          <BrandLogo />
        </div>

        <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-xl p-7 sm:p-8 shadow-soft">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-[#111827] tracking-tight">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="text-sm text-[#6B7280] mt-1">
              {mode === 'login'
                ? 'Sign in to your CareerPilot workspace'
                : 'Start building ATS-ready resumes in your workspace'}
            </p>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-teal-200 bg-[#F0FDFA] px-3.5 py-2.5 text-xs text-[#0F766E]">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#0F766E]" />
              <span>{infoMessage}</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.form
              key={mode}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14 }}
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-medium text-[#111827] mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your Name"
                      className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E2E8F0] bg-white text-sm text-[#111827] placeholder:text-[#6B7280]/70 focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 transition-all"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E2E8F0] bg-white text-sm text-[#111827] placeholder:text-[#6B7280]/70 focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-[#111827]">
                    Password
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-xs font-medium text-[#0F766E] hover:text-[#115E59]"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-[#E2E8F0] bg-white text-sm text-[#111827] placeholder:text-[#6B7280]/70 focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[#4B5563] cursor-pointer pt-0.5">
                <input
                  type="checkbox"
                  checked={keepSignedIn}
                  onChange={(e) => setKeepSignedIn(e.target.checked)}
                  className="rounded border-[#E2E8F0] text-[#0F766E] focus:ring-[#0F766E]"
                />
                Keep me signed in on this device
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                  </>
                ) : (
                  <>
                    {mode === 'login' ? 'Sign in to Workspace' : 'Create Workspace Account'}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </motion.form>
          </AnimatePresence>

          <div className="mt-6 pt-5 border-t border-[#E2E8F0] text-center space-y-3">
            <div className="text-xs text-[#4B5563]">
              {mode === 'login' ? (
                <>
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => toggleMode('signup')}
                    className="font-semibold text-[#0F766E] hover:text-[#115E59]"
                  >
                    Sign up for free
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => toggleMode('login')}
                    className="font-semibold text-[#0F766E] hover:text-[#115E59]"
                  >
                    Sign in to Workspace
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#6B7280]">
              <Shield className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>Secure authentication powered by Supabase Auth &bull; End-to-end encrypted</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
