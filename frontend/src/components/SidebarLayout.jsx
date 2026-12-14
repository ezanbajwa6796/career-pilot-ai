import { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Target,
  Briefcase,
  Map,
  Settings,
  LogOut,
  Menu,
  X,
  Search,
  Plus,
  ChevronDown,
  Bot,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCareer } from '../context/CareerContext';
import BrandLogo from './BrandLogo';
import FloatingChatWidget from './FloatingChatWidget';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/builder', label: 'AI CV Builder (50+)', icon: FileText },
  { to: '/analyzer', label: 'ATS Analyzer', icon: Target },
  { to: '/jobs', label: 'Live Job Finder', icon: Briefcase },
  { to: '/roadmap', label: 'Skill Gap Roadmap', icon: Map },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function SidebarLayout() {
  const { user, signOut } = useAuth();
  const { latestAtsResult, dbError, createNewBlankResume } = useCareer();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const dropdownRef = useRef(null);

  const displayName =
    user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Career Pilot';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleLogout = async () => {
    setSidebarOpen(false);
    await signOut();
    navigate('/login');
  };

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = globalSearch.trim();
    if (!q) return;
    setSidebarOpen(false);
    navigate(`/jobs?q=${encodeURIComponent(q)}`);
    setGlobalSearch('');
  };

  const handleCreateNewCV = () => {
    setSidebarOpen(false);
    createNewBlankResume();
    navigate('/builder');
  };

  return (
    <div className="min-h-screen w-full flex bg-[#060913] text-slate-100 relative overflow-x-clip">
      {/* Midnight Aurora Ambient Glows */}
      <div className="no-print pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 left-1/4 w-[560px] h-[560px] rounded-full bg-emerald-500/10 blur-[140px]" />
        <div className="absolute bottom-0 right-1/5 w-[520px] h-[520px] rounded-full bg-indigo-600/12 blur-[150px]" />
      </div>

      {/* Mobile/Tablet Sidebar Backdrop (when open) */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-black/75 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Collapsible Auto-Closing Sidebar (0px when collapsed, 260px when open — zero overlap) */}
      <aside
        aria-hidden={!sidebarOpen}
        className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen shrink-0 bg-slate-950/90 backdrop-blur-2xl text-slate-200 flex flex-col overflow-hidden transition-all duration-300 ease-out ${
          sidebarOpen
            ? 'w-[260px] translate-x-0 border-r border-white/10 opacity-100'
            : 'w-[260px] -translate-x-full lg:w-0 lg:translate-x-0 lg:border-r-0 opacity-0 pointer-events-none'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 min-w-[260px]">
          <BrandLogo compact={false} />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3.5 py-5 space-y-1.5 overflow-y-auto min-w-[260px]">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 shadow-lg shadow-emerald-500/10'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}

          <NavLink
            to="/chat"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 shadow-lg shadow-emerald-500/10'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
              }`
            }
          >
            <Bot className="w-4 h-4 shrink-0" />
            <span className="truncate">AI Career Copilot</span>
          </NavLink>
        </nav>

        {/* Bottom ATS Pill & User Card */}
        <div className="p-4 border-t border-white/10 space-y-3 min-w-[260px]">
          {latestAtsResult && (
            <div className="rounded-xl bg-slate-900/70 border border-white/10 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Latest ATS</span>
                <span className="font-bold text-emerald-400">
                  {latestAtsResult.overall_score}/100
                </span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-full"
                  style={{ width: `${latestAtsResult.overall_score}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500/30 to-cyan-500/30 border border-emerald-400/30 text-emerald-300 flex items-center justify-center text-xs font-bold shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">{displayName}</div>
                <div className="text-[10.5px] text-slate-400 truncate">{user?.email}</div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-white/10 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Top Glass Bar */}
        <header className="no-print sticky top-0 z-30 h-16 bg-[#060913]/80 backdrop-blur-xl border-b border-white/10 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
              title={sidebarOpen ? 'Close Sidebar' : 'Open Sidebar Menu'}
              className="p-2 rounded-xl border border-white/10 bg-white/5 text-slate-200 hover:text-emerald-300 hover:border-emerald-400/40 hover:bg-white/10 transition-colors shrink-0"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {!sidebarOpen && (
              <div className="hidden sm:block shrink-0">
                <BrandLogo compact />
              </div>
            )}

            <div className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs font-semibold text-emerald-300 shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              AI Engine Online
            </div>

            <form onSubmit={handleGlobalSearch} className="relative max-w-sm w-full hidden sm:block">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search live LinkedIn & tech jobs..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </form>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={handleCreateNewCV}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-lg shadow-emerald-500/20 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              Create New CV
            </button>

            {/* User Profile Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((p) => !p)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/70 border border-white/10 hover:border-white/20 text-xs transition-colors"
              >
                <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center justify-center text-[11px] font-bold">
                  {initials}
                </div>
                <span className="hidden sm:inline font-semibold text-white max-w-[120px] truncate">
                  {displayName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-white/10 shadow-2xl py-2 z-50">
                  <div className="px-4 py-2 border-b border-white/10">
                    <div className="text-xs font-bold text-white truncate">{displayName}</div>
                    <div className="text-[11px] text-slate-400 truncate">{user?.email}</div>
                  </div>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/builder');
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:bg-white/5 hover:text-white"
                  >
                    AI CV Builder (50+)
                  </button>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings');
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:bg-white/5 hover:text-white"
                  >
                    Account Settings
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-xs text-rose-300 hover:bg-rose-500/10"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {dbError && (
          <div className="no-print mx-4 sm:mx-6 mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex items-start gap-3 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Database setup notice:</span> {dbError} — Paste and run{' '}
              <code className="px-1.5 py-0.5 rounded bg-amber-500/20 font-mono">schema.sql</code> in your Supabase SQL Editor to enable cloud persistence.
            </div>
          </div>
        )}

        <main className="flex-1 w-full max-w-none px-4 sm:px-6 lg:px-8 py-5">
          <Outlet />
        </main>
      </div>

      <FloatingChatWidget />
    </div>
  );
}
