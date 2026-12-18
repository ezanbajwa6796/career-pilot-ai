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
  Check,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { setKeepSignedInPreference } from '../lib/supabase';
import BrandLogo from '../components/BrandLogo';

const LOCAL_WORKSPACE_BG = '/login-bg.jpg';
const FALLBACK_WORKSPACE_BG =
  'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1920&q=80';

const HERO_BULLETS = [
  { title: 'AI CV Builder', desc: 'Full-Stack AI Engineer (Completed & Formatted)' },
  { title: 'ATS Match Score: 94%', desc: 'High compatibility & approval' },
  { title: 'AI Job Finder', desc: '12 matches with immediate application' },
];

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
    setKeepSignedInPreference(keepSignedIn);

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

  return (
    <div className="relative min-h-screen w-full bg-[#1C2422] overflow-hidden flex flex-col">
      {/* Full-Bleed Crisp Daylight Modern Office Photograph */}
      <img
        src={LOCAL_WORKSPACE_BG}
        onError={(e) => {
          if (e.currentTarget.src !== FALLBACK_WORKSPACE_BG) {
            e.currentTarget.src = FALLBACK_WORKSPACE_BG;
          }
        }}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center -scale-x-100 select-none pointer-events-none"
      />

      {/* Subtle Dark Left-Edge Scrim Only (NO green/teal overlay over the background photo) */}
      <div
        aria-hidden="true"
        className="hidden lg:block absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(9, 14, 15, 0.84) 0%, rgba(9, 14, 15, 0.56) 24%, rgba(9, 14, 15, 0.16) 42%, rgba(0, 0, 0, 0) 56%)',
        }}
      />
      <div
        aria-hidden="true"
        className="lg:hidden absolute inset-0 pointer-events-none bg-black/35"
      />

      {/* Page Shell */}
      <div className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-7 lg:py-9 flex flex-col justify-between">
        {/* Top-Left Brand Mark */}
        <div className="flex items-center justify-between">
          <BrandLogo variant="light" />
        </div>

        {/* Split-Screen Content */}
        <div className="my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Hero Section (Desktop Showcase) */}
          <div className="lg:col-span-6 xl:col-span-7 hidden lg:flex flex-col items-start text-white pr-4">
            <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#5EEAD4]">
              AI-POWERED CAREER GROWTH
            </span>

            <h1 className="mt-3 text-4xl xl:text-[46px] font-bold tracking-tight text-white leading-[1.1] max-w-lg">
              Your career partner,
              <br />
              powered by AI.
            </h1>

            <p className="mt-4 text-[15px] text-white/85 leading-relaxed max-w-md">
              Build ATS-optimized resumes, analyze skill gaps, and land your next role.
            </p>

            <ul className="mt-7 space-y-2.5">
              {HERO_BULLETS.map((item) => (
                <li
                  key={item.title}
                  className="flex items-center gap-2.5 text-[13.5px] text-white/90"
                >
                  <Check className="w-4 h-4 text-[#5EEAD4] shrink-0 stroke-[2.5]" />
                  <span>
                    <strong className="font-semibold text-white">{item.title}</strong>
                    <span className="text-white/75"> &mdash; {item.desc}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right Floating Pure White Auth Card (Single Column Centered on Mobile) */}
          <div className="lg:col-span-6 xl:col-span-5 flex justify-center lg:justify-end w-full">
            <div className="w-full max-w-[410px] lg:mr-4 xl:mr-10 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_22px_55px_rgba(15,23,42,0.18)] p-7 sm:p-8 text-[#111827]">
              <div className="mb-5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] text-[#0F766E] text-[10px] font-bold tracking-[0.08em] uppercase">
                  <Sparkles className="w-3 h-3" />
                  {mode === 'login' ? 'WELCOME TO CAREERPILOT AI' : 'GET STARTED'}
                </span>

                <h2 className="mt-3.5 text-[23px] font-bold text-[#111827] tracking-tight leading-snug">
                  {mode === 'login' ? 'Welcome back' : 'Create your CareerPilot account'}
                </h2>
                <p className="text-xs text-[#6B7280] mt-1">
                  {mode === 'login'
                    ? 'Sign in to find your next career leap.'
                    : 'Start building ATS-optimized resumes and roadmaps'}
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
                      <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Your Name"
                          className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#111827] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 transition-all"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#111827] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-[#111827]">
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
                      <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#111827] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#111827]"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs text-[#4B5563] cursor-pointer pt-0.5 select-none">
                    <input
                      type="checkbox"
                      checked={keepSignedIn}
                      onChange={(e) => setKeepSignedIn(e.target.checked)}
                      className="rounded border-[#CBD5E1] text-[#0F766E] accent-[#0F766E] focus:ring-[#0F766E]"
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

              <div className="mt-6 pt-5 border-t border-[#E2E8F0] text-center space-y-2.5">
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

                <div className="flex items-center justify-center gap-1.5 text-[10.5px] leading-snug text-[#6B7280]">
                  <Lock className="w-3 h-3 text-[#94A3B8] shrink-0" />
                  <span>Secure authentication powered by Supabase Auth &bull; End-to-end encrypted</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="hidden lg:block text-[11.5px] text-white/65">
          CareerPilot AI Workspace &bull; Precision tools for career authoring
        </div>
      </div>
    </div>
  );
}
