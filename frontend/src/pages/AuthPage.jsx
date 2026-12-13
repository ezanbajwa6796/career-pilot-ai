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
  ShieldCheck,
  Sparkles,
  ExternalLink,
  Bot,
  LayoutTemplate,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';
import { DEMO_CV_DATA } from '../components/cv/demoCV';
import CVPreviewRenderer from '../components/cv/CVTemplates';

export default function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signInWithEmail, signUpWithEmail, signInWithGoogle, signInWithGithub, resetPassword } = useAuth();

  const [mode, setMode] = useState(location.pathname === '/signup' ? 'signup' : 'login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState('');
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
        // Fallback: if Supabase created the user with email confirmation disabled, sign in immediately
        try {
          const signInData = await signInWithEmail(email.trim(), password);
          if (signInData?.session) {
            navigate('/dashboard', { replace: true });
            return;
          }
        } catch (loginErr) {
          if (String(loginErr?.message || '').toLowerCase().includes('confirm')) {
            setInfoMessage('Account created! Please confirm your email if required by your Supabase project settings.');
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

  const handleOAuth = async (provider) => {
    setError('');
    setOauthLoading(provider);
    try {
      if (provider === 'google') await signInWithGoogle();
      else await signInWithGithub();
    } catch (err) {
      setError(err.message || `${provider} sign-in could not be started.`);
      setOauthLoading('');
    }
  };

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 relative overflow-hidden grid grid-cols-1 lg:grid-cols-12">
      {/* Midnight Aurora Glows & Geometric Constellation Mesh */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-36 -left-36 w-[560px] h-[560px] rounded-full bg-emerald-500/15 blur-[140px]" />
        <div className="absolute bottom-0 right-1/4 w-[540px] h-[540px] rounded-full bg-indigo-600/15 blur-[150px]" />
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.22) 1px, transparent 0)',
            backgroundSize: '30px 30px',
          }}
        />
        <svg className="absolute inset-0 w-full h-full opacity-15" viewBox="0 0 1200 800" fill="none">
          <path d="M90 140 L310 210 L480 95 L720 260" stroke="url(#auroraLine)" strokeWidth="1" strokeDasharray="4 6" />
          <path d="M140 620 L380 510 L620 650" stroke="url(#auroraLine)" strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="310" cy="210" r="3" fill="#10B981" />
          <circle cx="480" cy="95" r="3" fill="#6366F1" />
          <circle cx="380" cy="510" r="3" fill="#06B6D4" />
          <defs>
            <linearGradient id="auroraLine" x1="0" y1="0" x2="800" y2="600">
              <stop stopColor="#10B981" />
              <stop offset="1" stopColor="#6366F1" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* LEFT SIDE (lg:col-span-7): Interactive Product Showcase */}
      <div className="hidden lg:flex lg:col-span-7 relative z-10 flex-col justify-between p-10 xl:p-14 border-r border-white/10">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/25 text-xs font-semibold text-emerald-300 mb-5">
            <Sparkles className="w-3.5 h-3.5" />
            Midnight Aurora &amp; Glass Studio
          </div>
          <h1 className="font-display text-4xl xl:text-5xl font-extrabold tracking-tight text-white leading-[1.12]">
            The All-in-One{' '}
            <span className="bg-gradient-to-r from-emerald-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
              AI Career Engine.
            </span>
          </h1>
          <p className="mt-4 text-sm xl:text-base text-slate-300 leading-relaxed max-w-xl">
            Craft resumes from 50+ bespoke templates, scan ATS compatibility, track real-time LinkedIn opportunities, and bridge skill gaps in one workspace.
          </p>
        </div>

        {/* 4 Floating Glassmorphic Bento Preview Cards */}
        <div className="my-auto py-6 grid grid-cols-12 gap-4">
          {/* Card 1: 50+ Designer Templates */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="col-span-12 xl:col-span-7 rounded-2xl bg-slate-900/65 backdrop-blur-xl border border-white/10 p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <LayoutTemplate className="w-4 h-4 text-emerald-400" />
                50+ Designer Templates
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-[10px] font-semibold text-emerald-300">
                50 Unique Designs &bull; Photo &amp; ATS Compatible
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {['editorial-emerald-brush', 'modern', 'creative'].map((tplId) => (
                <div
                  key={tplId}
                  className="h-32 rounded-xl overflow-hidden bg-slate-950/70 border border-white/10 flex justify-center pt-1.5 relative"
                >
                  <div
                    className="origin-top pointer-events-none select-none"
                    style={{ transform: 'scale(0.14)', width: '210mm', minHeight: '297mm' }}
                  >
                    <CVPreviewRenderer template={tplId} cvData={DEMO_CV_DATA} id={`auth-mini-${tplId}`} />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Card 2: ATS Optimizer */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="col-span-12 xl:col-span-5 rounded-2xl bg-slate-900/65 backdrop-blur-xl border border-white/10 p-4 shadow-2xl flex flex-col justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60">
                  <circle cx="30" cy="30" r="24" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="5" />
                  <circle
                    cx="30"
                    cy="30"
                    r="24"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="5"
                    strokeDasharray={150.8}
                    strokeDashoffset={150.8 * 0.04}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute text-xs font-extrabold text-white">96%</span>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                  ATS Optimizer
                </div>
                <div className="text-sm font-bold text-white">96% ATS Score</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 mt-3">
              {['Keywords', 'Formatting', 'Impact', 'Experience'].map((item) => (
                <div key={item} className="flex items-center gap-1.5 text-[11px] text-slate-300 bg-white/[0.04] rounded-lg px-2 py-1 border border-white/5">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Card 3: Live LinkedIn Job Match */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="col-span-12 xl:col-span-7 rounded-2xl bg-slate-900/65 backdrop-blur-xl border border-white/10 p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#0A66C2] text-white text-[10px] font-bold">
                in LinkedIn
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[11px] font-bold text-emerald-300">
                94% Match
              </span>
            </div>
            <div className="text-sm font-bold text-white">
              Senior Full-Stack AI Engineer
            </div>
            <div className="flex items-center justify-between gap-2 mt-2.5">
              <div className="flex flex-wrap gap-1.5">
                {['PyTorch', 'TypeScript', 'FastAPI'].map((tag) => (
                  <span key={tag} className="px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-[10px] text-slate-300">
                    {tag}
                  </span>
                ))}
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 shrink-0">
                Apply directly on LinkedIn <ExternalLink className="w-3 h-3" />
              </span>
            </div>
          </motion.div>

          {/* Card 4: AI Career Copilot */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.26 }}
            className="col-span-12 xl:col-span-5 rounded-2xl bg-slate-900/65 backdrop-blur-xl border border-white/10 p-4 shadow-2xl flex flex-col justify-between"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-300 mb-2">
              <Bot className="w-4 h-4 text-emerald-400" />
              AI Career Copilot
            </div>
            <div className="rounded-xl bg-[#060913]/80 border border-white/10 p-2.5 text-[11px] text-slate-300 leading-relaxed">
              <span className="text-emerald-400 font-semibold">AI Rewrite:</span> &ldquo;Architected FastAPI microservices cutting p99 latency by 62% across 1M+ users.&rdquo;
            </div>
          </motion.div>
        </div>

        <div className="text-xs text-slate-500 flex items-center gap-4">
          <span>Groq Real-Time Inference</span>
          <span>&bull;</span>
          <span>SerpApi LinkedIn + Google Jobs</span>
          <span>&bull;</span>
          <span>Supabase Cloud Sync</span>
        </div>
      </div>

      {/* RIGHT SIDE (lg:col-span-5): Glassmorphic Auth Card */}
      <div className="lg:col-span-5 relative z-10 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-slate-900/70 backdrop-blur-xl border border-white/10 rounded-2xl p-7 sm:p-8 shadow-2xl">
          <div className="mb-6">
            <BrandLogo />
            <h2 className="font-display text-2xl font-bold text-white mt-5">
              {mode === 'login' ? 'Welcome Back' : 'Create Your Account'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {mode === 'login'
                ? 'Sign in to continue to your AI Career Workspace.'
                : 'Launch your CareerPilot AI workspace in seconds.'}
            </p>
          </div>

          {/* Pill Tab Switcher */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#060913] border border-white/10 mb-5">
            <button
              type="button"
              onClick={() => toggleMode('login')}
              className={`py-2 text-xs font-bold rounded-lg transition-all ${
                mode === 'login'
                  ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => toggleMode('signup')}
              className={`py-2 text-xs font-bold rounded-lg transition-all ${
                mode === 'signup'
                  ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />
              <span>{infoMessage}</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.form
              key={mode}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Mohib Ullah"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/10 bg-[#060913]/90 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/10 bg-[#060913]/90 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-white/10 bg-[#060913]/90 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepSignedIn}
                    onChange={(e) => setKeepSignedIn(e.target.checked)}
                    className="rounded border-white/20 bg-[#060913] text-emerald-500"
                  />
                  Keep me signed in
                </label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-emerald-400 hover:text-emerald-300 font-medium"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading || !!oauthLoading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 text-sm font-bold shadow-lg shadow-emerald-500/25 transition-all disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                  </>
                ) : (
                  <>
                    {mode === 'login' ? 'Sign In with AI Precision' : 'Create Account with AI Precision'}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </motion.form>
          </AnimatePresence>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">or continue with</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleOAuth('google')}
              disabled={!!oauthLoading || loading}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-white transition-all disabled:opacity-60"
            >
              {oauthLoading === 'google' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
              )}
              Google
            </button>

            <button
              type="button"
              onClick={() => handleOAuth('github')}
              disabled={!!oauthLoading || loading}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-white transition-all disabled:opacity-60"
            >
              {oauthLoading === 'github' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
                </svg>
              )}
              GitHub
            </button>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-center gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Protected by Supabase Auth &amp; AES-256
          </div>
        </div>
      </div>
    </div>
  );
}
