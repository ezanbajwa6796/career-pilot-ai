import { useState } from 'react';
import { Settings, User, Briefcase, CheckCircle2, ShieldCheck, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCareer } from '../context/CareerContext';
import { supabase } from '../lib/supabase';

export default function SettingsPage() {
  const { user } = useAuth();
  const { targetRole, setTargetRole } = useCareer();

  const [fullName, setFullName] = useState(user?.user_metadata?.full_name || '');
  const [role, setRole] = useState(targetRole || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      setTargetRole(role.trim());
      if (user) {
        await supabase.auth.updateUser({
          data: { full_name: fullName.trim() },
        });
        await supabase
          .from('profiles')
          .upsert({
            id: user.id,
            email: user.email,
            full_name: fullName.trim(),
            target_role: role.trim(),
          });
      }
      setMessage('Profile & Career preferences saved!');
    } catch (err) {
      setMessage(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-none space-y-6">
      <div className="w-full min-w-0">
        <div className="text-xs font-medium text-[#6B7280] mb-1">Workspace / Settings</div>
        <h1 className="text-2xl font-bold text-[#111827] flex items-center gap-2">
          <Settings className="w-5 h-5 text-[#0F766E]" />
          Workspace Settings
        </h1>
        <p className="text-sm text-[#4B5563] mt-0.5">
          Manage your CareerPilot AI identity, default target role, and account preferences.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="w-full rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-soft space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#111827] mb-1.5 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#0F766E]" />
              Display Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your Name"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#111827] mb-1.5 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-[#D97706]" />
              Default Target Job Role
            </label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Full-Stack AI Engineer"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#0F766E]"
            />
          </div>
        </div>

        <div className="rounded-lg bg-[#F7F9F8] border border-[#E2E8F0] p-4 flex items-center gap-3 text-xs text-[#4B5563]">
          <ShieldCheck className="w-5 h-5 text-[#D97706] shrink-0" />
          <div>
            Signed in as <strong className="text-[#111827]">{user?.email || 'your.name@example.com'}</strong> &bull; Protected by Supabase Auth &amp; Row-Level Security.
          </div>
        </div>

        {message && (
          <div className="rounded-lg bg-[#FEF3C7] border border-[#FDE68A] px-4 py-2.5 text-xs text-[#D97706] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {message}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold disabled:opacity-60 transition-colors"
        >
          {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          Save Preferences
        </button>
      </form>
    </div>
  );
}
