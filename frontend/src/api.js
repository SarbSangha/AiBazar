const BASE = import.meta.env.VITE_API_BASE || '';

async function request(path, options) {
  const res = await fetch(`${BASE}${path}`, options);
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (typeof body.detail === 'string') detail = body.detail;
    } catch { /* not JSON */ }
    throw new Error(detail);
  }
  return res.status === 204 ? null : res.json();
}

/** Prefix backend-relative media URLs when the API lives on another origin. */
export const mediaUrl = (url) => (url && url.startsWith('/') ? `${BASE}${url}` : url);

export const api = {
  images: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([k, v]) =>
        // An empty `codes` list is meaningful (empty cart → no results), so keep it.
        v !== undefined && v !== null && v !== 'all' && (v !== '' || k === 'codes')),
    );
    return request(`/api/images?${qs}`);
  },
  image: (code) => request(`/api/images/${encodeURIComponent(code)}`),
  categories: () => request('/api/categories'),
  collections: () => request('/api/collections'),
  subscribe: (email) =>
    request('/api/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    }),
};

export const formatINR = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
export const formatCount = (n) => Number(n).toLocaleString('en-IN');
