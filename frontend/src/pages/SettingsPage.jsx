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
        <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-emerald-400" />
          Workspace Settings
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Manage your CareerPilot AI identity, default target role, and security preferences.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-3xl bg-slate-900/70 backdrop-blur-xl border border-white/10 p-6 space-y-5"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-emerald-400" />
            Display Name
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your Name"
            className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#060913] text-sm text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5 text-cyan-400" />
            Default Target Job Role
          </label>
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="e.g. Senior Full-Stack AI Engineer"
            className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#060913] text-sm text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="rounded-2xl bg-[#060913]/80 border border-white/10 p-4 flex items-center gap-3 text-xs text-slate-300">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            Signed in as <strong className="text-white">{user?.email}</strong> &bull; Protected by Supabase Auth &amp; Row-Level Security.
          </div>
        </div>

        {message && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-4 py-2.5 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {message}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 text-xs font-bold shadow-lg shadow-emerald-500/20 disabled:opacity-60"
        >
          {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          Save Preferences
        </button>
      </form>
    </div>
  );
}
