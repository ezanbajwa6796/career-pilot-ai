import { useEffect, useState } from 'react';
import { ClipboardList, Plus, ExternalLink, Trash2 } from 'lucide-react';

const STORAGE_KEY = 'careerpilot_applications_v1';

const STATUS_STYLES = {
  Saved: 'bg-[#F3F4F6] text-[#4B5563]',
  Applied: 'bg-[#EEF2FF] text-[#4338CA]',
  Interview: 'bg-amber-50 text-amber-700 border border-amber-200',
  Offer: 'bg-[#ECFDF5] text-[#059669]',
};

export default function ApplicationsPage() {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [role, setRole] = useState('');
  const [company, setCompany] = useState('');
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState('Applied');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!role.trim() || !company.trim()) return;
    setItems((prev) => [
      {
        id: String(Date.now()),
        role: role.trim(),
        company: company.trim(),
        url: url.trim(),
        status,
        date: new Date().toLocaleDateString(),
      },
      ...prev,
    ]);
    setRole('');
    setCompany('');
    setUrl('');
  };

  const updateStatus = (id, nextStatus) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, status: nextStatus } : it)));
  };

  const removeItem = (id) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  return (
    <div className="w-full max-w-none space-y-6">
      <div className="w-full min-w-0">
        <div className="text-xs font-medium text-[#6B7280] mb-1">Workspace / Applications</div>
        <h1 className="text-2xl font-bold text-[#111827]">Application Tracker</h1>
        <p className="text-sm text-[#4B5563] mt-0.5">
          Track submitted roles, interview stages, and offers alongside your tailored resumes.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="w-full bg-white border border-[#E5E7EB] rounded-xl p-4 shadow-soft grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
      >
        <div className="lg:col-span-4 min-w-0">
          <label className="block text-xs font-medium text-[#111827] mb-1">Role Title</label>
          <input
            type="text"
            required
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Full-Stack AI Engineer"
            className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#4338CA]"
          />
        </div>
        <div className="lg:col-span-3 min-w-0">
          <label className="block text-xs font-medium text-[#111827] mb-1">Company</label>
          <input
            type="text"
            required
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Nexus Tech"
            className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#4338CA]"
          />
        </div>
        <div className="lg:col-span-3 min-w-0">
          <label className="block text-xs font-medium text-[#111827] mb-1">Job Link (Optional)</label>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
            className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#4338CA]"
          />
        </div>
        <div className="lg:col-span-2 flex gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-2.5 py-2 rounded-lg border border-[#E5E7EB] bg-white text-xs font-medium text-[#111827]"
          >
            <option>Saved</option>
            <option>Applied</option>
            <option>Interview</option>
            <option>Offer</option>
          </select>
          <button
            type="submit"
            className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] text-white text-xs font-semibold shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
      </form>

      {items.length > 0 ? (
        <div className="w-full bg-white border border-[#E5E7EB] rounded-xl overflow-hidden shadow-soft">
          <div className="divide-y divide-[#E5E7EB]">
            {items.map((item) => (
              <div
                key={item.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-[#F8F8F6] transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#111827]">{item.role}</div>
                  <div className="text-xs text-[#6B7280] mt-0.5">
                    {item.company} &bull; Added {item.date}
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <select
                    value={item.status}
                    onChange={(e) => updateStatus(item.id, e.target.value)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold focus:outline-none ${
                      STATUS_STYLES[item.status] || STATUS_STYLES.Saved
                    }`}
                  >
                    <option>Saved</option>
                    <option>Applied</option>
                    <option>Interview</option>
                    <option>Offer</option>
                  </select>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#4B5563] hover:text-[#4338CA]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="p-1.5 rounded-lg text-[#6B7280] hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="w-full bg-white border border-dashed border-[#E5E7EB] rounded-xl p-12 text-center">
          <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] text-[#4338CA] flex items-center justify-center mx-auto mb-3">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div className="text-sm font-semibold text-[#111827]">No tracked applications yet</div>
          <p className="text-xs text-[#6B7280] mt-1">
            Add applications above or save jobs directly from Job Finder.
          </p>
        </div>
      )}
    </div>
  );
}
