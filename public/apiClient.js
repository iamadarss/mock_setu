/**
 * Mock Setu — API Client
 * Clean wrapper for backend REST endpoints and JWT auth headers.
 */
window.ApiClient = (() => {
  const TOKEN_KEY = 'mocksetu_admin_token';

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  function setToken(token) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  }

  async function request(url, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  return {
    getToken,
    setToken,
    getConfig: () => request('/api/config'),
    getCatalog: () => request('/api/catalog'),
    getQuestions: (file, difficulty = '') => {
      const qs = new URLSearchParams({ file });
      if (difficulty && difficulty !== 'all') qs.set('difficulty', difficulty);
      return request(`/api/questions?${qs.toString()}`);
    },
    getDailyPractice: (category = '', difficulty = '') => {
      const qs = new URLSearchParams();
      if (category) qs.set('category', category);
      if (difficulty) qs.set('difficulty', difficulty);
      return request(`/api/daily-practice?${qs.toString()}`);
    },
    getPyq: () => request('/api/pyq'),
    getStudyMaterial: () => request('/api/study-material'),
    login: (username, password) =>
      request('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
      }),
    verify: () => request('/api/admin/verify'),
    addQuestion: (file, question) =>
      request('/api/admin/questions', {
        method: 'POST',
        body: JSON.stringify({ file, question })
      }),
    updateQuestion: (id, file, question) =>
      request(`/api/admin/questions/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify({ file, question })
      }),
    deleteQuestion: (id, file) =>
      request(`/api/admin/questions/${encodeURIComponent(id)}?file=${encodeURIComponent(file)}`, {
        method: 'DELETE'
      }),
    bulkUpload: (file, questions) =>
      request('/api/admin/questions/bulk', {
        method: 'POST',
        body: JSON.stringify({ file, questions })
      })
  };
})();
