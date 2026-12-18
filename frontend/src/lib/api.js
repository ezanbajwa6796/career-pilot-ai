import { supabase } from './supabase';

// In development, route through Vite's /api proxy; in production (Vercel), read VITE_API_BASE_URL.
export const API_BASE_URL = (
  import.meta.env.DEV ? '' : import.meta.env.VITE_API_BASE_URL || ''
)
  .trim()
  .replace(/\/+$/, '');

async function getAuthHeaders() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const headers = {};
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }
  return headers;
}

async function handleResponse(res) {
  let body = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    body = await res.json();
  } else {
    body = await res.text();
  }

  if (!res.ok) {
    const detail =
      (body && typeof body === 'object' && (body.detail || body.message)) ||
      (typeof body === 'string' && body) ||
      `Request failed with status ${res.status}`;
    throw new Error(detail);
  }
  return body;
}

export const api = {
  async enhanceCVText(payload) {
    const authHeaders = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/enhance-cv`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async generateCustomTemplate(payload) {
    const authHeaders = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/cv/generate-template`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async analyzeCVPdf(file, jobDescription = '') {
    const authHeaders = await getAuthHeaders();
    const formData = new FormData();
    formData.append('file', file);
    if (jobDescription) {
      formData.append('job_description', jobDescription);
    }
    const res = await fetch(`${API_BASE_URL}/api/analyze-cv`, {
      method: 'POST',
      headers: authHeaders,
      body: formData,
    });
    return handleResponse(res);
  },

  async analyzeSavedCV(payload) {
    const authHeaders = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/analyze-cv`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async searchJobsGet(params) {
    const authHeaders = await getAuthHeaders();
    const qs = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        qs.set(k, String(v));
      }
    });
    const res = await fetch(`${API_BASE_URL}/api/jobs?${qs.toString()}`, {
      method: 'GET',
      headers: authHeaders,
    });
    return handleResponse(res);
  },

  async matchJobs(payload) {
    const authHeaders = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async matchJobsUpload(file, { location = '', remote_only = false, employment_type = '' } = {}) {
    const authHeaders = await getAuthHeaders();
    const formData = new FormData();
    formData.append('file', file);
    if (location) formData.append('location', location);
    formData.append('remote_only', String(Boolean(remote_only)));
    if (employment_type) formData.append('employment_type', employment_type);

    const res = await fetch(`${API_BASE_URL}/api/jobs/match-upload`, {
      method: 'POST',
      headers: authHeaders,
      body: formData,
    });

    if (res.status === 404 && (file?.name || '').toLowerCase().endsWith('.txt')) {
      const cvText = (await file.text()).trim();
      return this.matchJobs({
        mode: 'match',
        cv_text: cvText,
        location,
        remote_only: Boolean(remote_only),
        employment_type,
      });
    }

    return handleResponse(res);
  },

  async generateRoadmap(payload) {
    const authHeaders = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/skill-gap`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async parseRoadmapCV(file) {
    const authHeaders = await getAuthHeaders();
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_BASE_URL}/api/skill-gap/parse-cv`, {
      method: 'POST',
      headers: authHeaders,
      body: formData,
    });
    return handleResponse(res);
  },

  async generateRoadmapFromUpload(file, { target_role, job_description = '' }) {
    const authHeaders = await getAuthHeaders();
    const formData = new FormData();
    formData.append('file', file);
    formData.append('target_role', target_role);
    if (job_description) {
      formData.append('job_description', job_description);
    }
    const res = await fetch(`${API_BASE_URL}/api/skill-gap/upload`, {
      method: 'POST',
      headers: authHeaders,
      body: formData,
    });
    return handleResponse(res);
  },

  async sendChatMessage(payload) {
    const authHeaders = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },
};
