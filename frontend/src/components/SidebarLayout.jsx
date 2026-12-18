import { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LogOut,
  Menu,
  X,
  Search,
  Bell,
  ChevronDown,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCareer } from '../context/CareerContext';
import BrandLogo from './BrandLogo';
import FloatingChatWidget from './FloatingChatWidget';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/builder', label: 'AI CV Builder' },
  { to: '/analyzer', label: 'ATS Resume Analyzer' },
  { to: '/roadmap', label: 'Skill Gap Analyzer' },
  { to: '/jobs', label: 'Job Finder' },
  { to: '/chat', label: 'AI Career Chatbot' },
  { to: '/settings', label: 'Settings' },
];

export default function SidebarLayout() {
  const { user, signOut } = useAuth();
  const { latestAtsResult, dbError } = useCareer();
  const navigate = useNavigate();
  const location = useLocation();

  // Desktop smoothly collapses between 240px text sidebar and collapsed (0px) full-canvas width; Mobile uses slide drawer
  const [sidebarExpanded, setSidebarExpanded] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);

  const displayName = user?.user_metadata?.full_name?.trim() || 'Your Name';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleToggleSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileOpen((prev) => !prev);
    } else {
      setSidebarExpanded((prev) => !prev);
    }
  };

  const handleNavClick = () => {
    setMobileOpen(false);
    // Auto-collapse desktop sidebar on nav selection to maximize workspace canvas width
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      setSidebarExpanded(false);
    }
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await signOut();
    navigate('/login');
  };

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = globalSearch.trim();
    if (!q) return;
    navigate(`/jobs?q=${encodeURIComponent(q)}`);
    setGlobalSearch('');
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F7F9F8] text-[#111827] relative overflow-x-clip">
      {/* Top Utility Bar */}
      <header className="no-print sticky top-0 z-40 h-14 bg-[#FFFFFF] border-b border-[#E2E8F0] px-3 sm:px-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={handleToggleSidebar}
            aria-label="Toggle navigation sidebar"
            title="Toggle sidebar"
            className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>

          <BrandLogo compact={false} />

          <form
            onSubmit={handleGlobalSearch}
            className="relative max-w-xs w-full hidden md:block ml-3"
          >
            <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search jobs (e.g. Full-Stack AI Engineer)..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#F3F4F6] border border-transparent focus:border-[#0F766E] focus:bg-white text-xs text-[#111827] placeholder:text-[#6B7280] focus:outline-none transition-all"
            />
          </form>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Notification Bell */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((p) => !p)}
              aria-label="Notifications"
              className="p-2 rounded-lg border border-[#E2E8F0] bg-white text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors relative"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#D97706]" />
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl bg-white border border-[#E2E8F0] shadow-card p-3 z-50 space-y-2">
                <div className="text-xs font-semibold text-[#111827]">Workspace Activity</div>
                <div className="text-xs text-[#4B5563] rounded-lg bg-[#F7F9F8] border border-[#E2E8F0] p-2.5">
                  {latestAtsResult
                    ? `Latest ATS Scan: ${latestAtsResult.overall_score}% (${latestAtsResult.grade || 'Reviewed'})`
                    : 'Run an ATS scan or update your CV in AI CV Builder to refresh keyword insights.'}
                </div>
              </div>
            )}
          </div>

          {/* User Pill Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((p) => !p)}
              className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border border-[#E2E8F0] bg-white hover:bg-[#F3F4F6] text-xs transition-colors"
            >
              <div className="w-6 h-6 rounded-full bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center text-[10px] font-bold">
                {initials}
              </div>
              <span className="font-medium text-[#111827] max-w-[110px] truncate">
                {displayName}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#6B7280] hidden sm:block" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl bg-white border border-[#E2E8F0] shadow-card py-1.5 z-50">
                <div className="px-3.5 py-2 border-b border-[#E2E8F0]">
                  <div className="text-xs font-semibold text-[#111827] truncate">{displayName}</div>
                  <div className="text-[11px] text-[#6B7280] truncate">{user?.email || 'your.name@example.com'}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/builder');
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                >
                  AI CV Builder
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/settings');
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                >
                  Settings
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left px-3.5 py-2 text-xs text-rose-600 hover:bg-rose-50"
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 flex min-w-0 relative">
        {/* Mobile Backdrop */}
        {mobileOpen && (
          <div
            className="no-print fixed inset-0 z-40 bg-[#111827]/30 backdrop-blur-[1px] lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* Collapsible Left Navigation Sidebar (Text-Only Items, No Badge, User Footer Only) */}
        <aside
          className={`no-print fixed lg:sticky top-14 left-0 z-50 lg:z-20 h-[calc(100vh-3.5rem)] shrink-0 bg-[#FFFFFF] flex flex-col justify-between transition-all duration-200 ease-out overflow-hidden ${
            mobileOpen
              ? 'translate-x-0 w-[240px] border-r border-[#E2E8F0]'
              : '-translate-x-full lg:translate-x-0'
          } ${
            sidebarExpanded
              ? 'lg:w-[240px] lg:border-r lg:border-[#E2E8F0]'
              : 'lg:w-0 lg:border-r-0 lg:pointer-events-none'
          }`}
        >
          <div className="w-[240px]">
            <div className="lg:hidden h-12 px-4 flex items-center justify-between border-b border-[#E2E8F0]">
              <span className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                Navigation
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1 rounded-md text-[#6B7280] hover:text-[#111827]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={handleNavClick}
                  className={({ isActive }) =>
                    `block w-full px-3.5 py-2.5 rounded-lg text-[13.5px] transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#F0FDFA] text-[#0F766E] font-semibold'
                        : 'text-[#4B5563] font-medium hover:text-[#111827] hover:bg-[#F3F4F6]'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Bottom User Profile Card */}
          <div className="w-[240px] p-3 border-t border-[#E2E8F0]">
            <div className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-[#F7F9F8] border border-[#E2E8F0]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  title={`${displayName} — User Workspace`}
                  className="w-7 h-7 rounded-full bg-[#F0FDFA] border border-teal-200 text-[#0F766E] flex items-center justify-center text-[11px] font-bold shrink-0"
                >
                  {initials}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#111827] truncate">{displayName}</div>
                  <div className="text-[10.5px] text-[#6B7280] truncate">User Workspace</div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="p-1 rounded-md text-[#6B7280] hover:text-rose-600 hover:bg-white transition-colors shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <main className="flex-1 w-full max-w-none min-w-0 px-3 sm:px-5 lg:px-6 py-5">
          {dbError && (
            <div className="no-print mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex items-start gap-3 text-xs text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Database setup notice:</span> {dbError} — Paste and run{' '}
                <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono">schema.sql</code> in your Supabase SQL Editor to enable cloud persistence.
              </div>
            </div>
          )}
          <Outlet />
        </main>
      </div>

      <FloatingChatWidget />
    </div>
  );
}
