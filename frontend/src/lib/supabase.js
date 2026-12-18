import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabasePublishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

if (!supabaseUrl || !supabasePublishableKey) {
  console.warn('Supabase credentials are missing in frontend/.env');
}

const KEEP_SIGNED_IN_KEY = 'careerpilot_keep_signed_in';

export function setKeepSignedInPreference(keepSignedIn) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEEP_SIGNED_IN_KEY, keepSignedIn ? 'true' : 'false');
    if (!keepSignedIn) {
      Object.keys(window.localStorage).forEach((k) => {
        if (k.startsWith('sb-')) {
          window.sessionStorage.setItem(k, window.localStorage.getItem(k) || '');
          window.localStorage.removeItem(k);
        }
      });
    }
  } catch {
    // Ignore storage access errors in restricted browsers
  }
}

const adaptiveStorage = {
  getItem: (key) => {
    if (typeof window === 'undefined') return null;
    const preferLocal = window.localStorage.getItem(KEEP_SIGNED_IN_KEY) !== 'false';
    return (preferLocal ? window.localStorage.getItem(key) : window.sessionStorage.getItem(key)) ??
      window.localStorage.getItem(key) ??
      window.sessionStorage.getItem(key);
  },
  setItem: (key, value) => {
    if (typeof window === 'undefined') return;
    const preferLocal = window.localStorage.getItem(KEEP_SIGNED_IN_KEY) !== 'false';
    if (preferLocal) {
      window.localStorage.setItem(key, value);
    } else {
      window.sessionStorage.setItem(key, value);
    }
  },
  removeItem: (key) => {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
  },
};

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: adaptiveStorage,
  },
});
