/**
 * api.js
 * Single point of contact with the backend. Every other JS file calls
 * through window.Api — never raw fetch().
 */
(function (window) {
  'use strict';

  const API_BASE = window.APP_CONFIG?.apiBaseUrl || 'http://localhost:5000/api/v1';
  const TOKEN_KEY = 'cla_token';
  const REFRESH_KEY = 'cla_refresh_token';
  const USER_KEY = 'cla_user';

  let isRefreshing = false;
  let refreshQueue = [];

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function setSession({ token, refreshToken, user }) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function getCurrentUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  class ApiError extends Error {
    constructor(message, statusCode, errors) {
      super(message);
      this.name = 'ApiError';
      this.statusCode = statusCode;
      this.errors = errors || null;
    }
  }

  async function request(path, options) {
    options = options || {};
    const method = options.method || 'GET';
    let url = `${API_BASE}${path}`;

    if (options.params) {
      const query = new URLSearchParams(
        Object.entries(options.params).filter(([, v]) => v !== undefined && v !== null && v !== '')
      ).toString();
      if (query) url += `?${query}`;
    }

    const headers = {};
    if (!options.isForm) headers['Content-Type'] = 'application/json';

    if (!options.skipAuth) {
      const token = getToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
    }

    const fetchOptions = { method, headers };
    if (options.body !== undefined) {
      fetchOptions.body = options.isForm ? options.body : JSON.stringify(options.body);
    }

    let response;
    try {
      response = await fetch(url, fetchOptions);
    } catch (networkErr) {
      throw new ApiError('Unable to reach the server. Check your connection and try again.', 0);
    }

    if (options.rawResponse) {
      if (!response.ok) throw new ApiError('Export failed', response.status);
      return response;
    }

    let payload;
    try {
      payload = await response.json();
    } catch (e) {
      payload = null;
    }

    if (response.status === 401 && !options.skipAuth && !options._isRetry) {
      const refreshed = await tryRefreshToken();
      if (refreshed) {
        return request(path, { ...options, _isRetry: true });
      }
      clearSession();
      if (!window.location.pathname.endsWith('login.html')) {
        window.location.href = `login.html?expired=1&next=${encodeURIComponent(window.location.pathname)}`;
      }
      throw new ApiError('Session expired', 401);
    }

    if (!response.ok || (payload && payload.success === false)) {
      const message = (payload && payload.message) || `Request failed (${response.status})`;
      throw new ApiError(message, response.status, payload && payload.errors);
    }

    return payload;
  }

  async function tryRefreshToken() {
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    if (!refreshToken) return false;

    if (isRefreshing) {
      return new Promise((resolve) => refreshQueue.push(resolve));
    }

    isRefreshing = true;
    try {
      const result = await request('/auth/refresh', {
        method: 'POST',
        body: { refreshToken },
        skipAuth: true
      });
      const data = result && result.data;
      if (data && data.accessToken) {
        setSession({ token: data.accessToken, refreshToken: data.refreshToken });
        refreshQueue.forEach((resolve) => resolve(true));
        refreshQueue = [];
        return true;
      }
      throw new Error('No accessToken in refresh response');
    } catch (e) {
      refreshQueue.forEach((resolve) => resolve(false));
      refreshQueue = [];
      return false;
    } finally {
      isRefreshing = false;
    }
  }

  const Api = {
    ApiError,
    get: (path, params) => request(path, { method: 'GET', params }),
    post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
    put: (path, body) => request(path, { method: 'PUT', body }),
    del: (path, body) => request(path, { method: 'DELETE', body }),
    upload: (path, formData) => request(path, { method: 'POST', body: formData, isForm: true }),
    download: (path, params) => request(path, { method: 'GET', params, rawResponse: true }),

    // ---- Auth ----
    auth: {
      login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password }, skipAuth: true }),
      register: (data) => request('/auth/register', { method: 'POST', body: data, skipAuth: true }),
      logout: () => request('/auth/logout', { method: 'POST' }).catch(() => null),
      forgotPassword: (email) => request('/auth/forgot-password', { method: 'POST', body: { email }, skipAuth: true }),
      resetPassword: (token, password) => request('/auth/reset-password', { method: 'POST', body: { token, password }, skipAuth: true }),
      refresh: (refreshToken) => request('/auth/refresh', { method: 'POST', body: { refreshToken }, skipAuth: true }),
      verify: () => request('/auth/verify', { method: 'GET' })
    },

    // ---- Chats ----
    chats: {
      getStats: () => request('/chats/stats'),
      list: (params) => request('/chats', { params }),
      get: (id) => request(`/chats/${id}`),
      create: (title) => request('/chats', { method: 'POST', body: title ? { title } : {} }),
      sendMessage: (id, question) => request(`/chats/${id}/messages`, { method: 'POST', body: { question } }),
      updateTitle: (id, title) => request(`/chats/${id}/title`, { method: 'PUT', body: { title } }),
      togglePin: (id) => request(`/chats/${id}/pin`, { method: 'PUT' }),
      toggleArchive: (id) => request(`/chats/${id}/archive`, { method: 'PUT' }),
      delete: (id) => request(`/chats/${id}`, { method: 'DELETE' }),
      export: (id) => request(`/chats/${id}/export`, { rawResponse: true }),
      search: (query) => request(`/chats/search/${encodeURIComponent(query)}`)
    },

    // ---- Questions ----
    questions: {
      suggestions: (question, chatHistory) => request('/questions/suggestions', { method: 'POST', body: { question, chatHistory } })
    },

    // ---- Bookmarks ----
    bookmarks: {
      list: (params) => request('/bookmarks', { params }),
      get: (id) => request(`/bookmarks/${id}`),
      create: (payload) => request('/bookmarks', { method: 'POST', body: payload }),
      update: (id, payload) => request(`/bookmarks/${id}`, { method: 'PUT', body: payload }),
      delete: (id) => request(`/bookmarks/${id}`, { method: 'DELETE' }),
      deleteAll: () => request('/bookmarks', { method: 'DELETE' }),
      toggle: (payload) => request('/bookmarks/toggle', { method: 'POST', body: payload }),
      search: (params) => request('/bookmarks/search', { params }),
      getStats: () => request('/bookmarks/stats'),
      getByAct: (actName) => request(`/bookmarks/act/${encodeURIComponent(actName)}`),
      export: (params) => request('/bookmarks/export', { params, rawResponse: true })
    },

    // ---- Documents ----
    documents: {
      getStatistics: () => request('/documents/statistics', { skipAuth: true }),
      list: (params) => request('/documents', { params, skipAuth: true }),
      get: (id) => request(`/documents/${id}`, { skipAuth: true }),
      getTypes: () => request('/documents/types', { skipAuth: true }),
      getActs: () => request('/documents/acts', { skipAuth: true }),
      getByAct: (actName) => request(`/documents/acts/${encodeURIComponent(actName)}`, { skipAuth: true }),
      getBySection: (actName, section) => request(`/documents/acts/${encodeURIComponent(actName)}/sections/${encodeURIComponent(section)}`, { skipAuth: true }),
      ingest: (filePath) => request('/documents/ingest', { method: 'POST', body: { filePath } }),
      delete: (documentId) => request(`/documents/${documentId}`, { method: 'DELETE' })
    },

    // ---- Search ----
    search: {
      query: (params) => request('/search', { params, skipAuth: true }),
      suggestions: (query) => request(`/search/suggestions/${encodeURIComponent(query)}`, { skipAuth: true }),
      filters: (q) => request('/search/filters', { params: { q }, skipAuth: true }),
      advanced: (filters) => request('/search/advanced', { method: 'POST', body: filters, skipAuth: true }),
      byAct: (actName) => request(`/search/act/${encodeURIComponent(actName)}`, { skipAuth: true }),
      bySection: (actName, section) => request(`/search/section/${encodeURIComponent(actName)}/${encodeURIComponent(section)}`, { skipAuth: true }),
      byKeyword: (keyword) => request(`/search/keyword/${encodeURIComponent(keyword)}`, { skipAuth: true })
    },

    // ---- Policies ----
    policies: {
      getTemplates: () => request('/policies/templates'),
      getTemplate: (type) => request(`/policies/templates/${type}`),
      list: (params) => request('/policies', { params }),
      get: (id) => request(`/policies/${id}`),
      generate: (payload) => request('/policies/generate', { method: 'POST', body: payload }),
      update: (id, data) => request(`/policies/${id}`, { method: 'PUT', body: data }),
      updateSection: (id, index, data) => request(`/policies/${id}/sections/${index}`, { method: 'PUT', body: data }),
      addSection: (id, data) => request(`/policies/${id}/sections`, { method: 'POST', body: data }),
      removeSection: (id, index) => request(`/policies/${id}/sections/${index}`, { method: 'DELETE' }),
      delete: (id) => request(`/policies/${id}`, { method: 'DELETE' }),
      export: (id, format) => request(`/policies/${id}/export`, { params: { format }, rawResponse: true })
    },

    // ---- Compliance ----
    compliance: {
      getTypes: () => request('/compliance/types'),
      list: (params) => request('/compliance', { params }),
      get: (id) => request(`/compliance/${id}`),
      generate: (payload) => request('/compliance/generate', { method: 'POST', body: payload }),
      updateItem: (id, itemId, status, notes) => request(`/compliance/${id}/items/${itemId}`, { method: 'PUT', body: { status, notes } }),
      addItem: (id, data) => request(`/compliance/${id}/items`, { method: 'POST', body: data }),
      removeItem: (id, itemId) => request(`/compliance/${id}/items/${itemId}`, { method: 'DELETE' }),
      delete: (id) => request(`/compliance/${id}`, { method: 'DELETE' }),
      export: (id, format) => request(`/compliance/${id}/export`, { params: { format }, rawResponse: true })
    },

    // ---- Case Law ----

// ---- Case Law ----
caseLaw: {
  search: (params = {}) =>
    request('/caselaws', {
      params,
      skipAuth: true
    }),

  get: (id) =>
    request(`/caselaws/${encodeURIComponent(id)}`, {
      skipAuth: true
    }),

  getByAct: (actName, params = {}) =>
    request(`/caselaws/act/${encodeURIComponent(actName)}`, {
      params,
      skipAuth: true
    }),

  getBySection: (section, params = {}) =>
    request(`/caselaws/section/${encodeURIComponent(section)}`, {
      params,
      skipAuth: true
    }),

  getByCourt: (court, params = {}) =>
    request(`/caselaws/court/${encodeURIComponent(court)}`, {
      params,
      skipAuth: true
    }),

  getByCategory: (category, params = {}) =>
    request(`/caselaws/category/${encodeURIComponent(category)}`, {
      params,
      skipAuth: true
    }),

  getRecent: (params = {}) =>
    request('/caselaws/recent', {
      params,
      skipAuth: true
    }),

  getLandmark: (params = {}) =>
    request('/caselaws/landmark', {
      params,
      skipAuth: true
    }),

  getStats: () =>
    request('/caselaws/stats', {
      skipAuth: true
    }),

  getRelated: (id) =>
    request(`/caselaws/${encodeURIComponent(id)}/related`, {
      skipAuth: true
    })
},

    // ---- Users ----
    users: {
      getProfile: () => request('/users/me'),
      updateProfile: (data) => request('/users/me', { method: 'PUT', body: data }),
      changePassword: (currentPassword, newPassword) => request('/users/me/password', { method: 'PUT', body: { currentPassword, newPassword } }),
      getPreferences: () => request('/users/me/preferences'),
      updatePreferences: (preferences) => request('/users/me/preferences', { method: 'PUT', body: { preferences } }),
      deleteAccount: () => request('/users/me', { method: 'DELETE' })
    },

    // ---- Admin ----
    admin: {
      getStats: () => request('/admin/stats'),
      getUsers: (params) => request('/admin/users', { params }),
      updateUserRole: (id, role) => request(`/admin/users/${id}/role`, { method: 'PUT', body: { role } }),
      updateUserStatus: (id, isActive) => request(`/admin/users/${id}/status`, { method: 'PUT', body: { isActive } }),
      deleteUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE' }),
      getAllDocuments: (params) => request('/admin/documents', { params }),
      deleteDocument: (id) => request(`/admin/documents/${id}`, { method: 'DELETE' }),
      uploadDocument: (formData) => request('/admin/documents/upload', { method: 'POST', body: formData, isForm: true }),
      rebuildIndex: () => request('/admin/rebuild-index', { method: 'POST' }),
      getSettings: () => request('/admin/settings'),
      updateSettings: (settings) => request('/admin/settings', { method: 'PUT', body: settings }),
      getLogs: (params) => request('/admin/logs', { params })
    },

    // ---- INCIDENT MANAGEMENT ----
    incidents: {
      list: (params) => request('/incidents', { params }),
      create: (payload) => request('/incidents', { method: 'POST', body: payload }),
      get: (id) => request(`/incidents/${id}`),
      getByCaseId: (caseId) => request(`/incidents/case/${caseId}`),
      update: (id, payload) => request(`/incidents/${id}`, { method: 'PUT', body: payload }),
      delete: (id) => request(`/incidents/${id}`, { method: 'DELETE' }),
      updateStatus: (id, status, notes) => request(`/incidents/${id}/status`, { method: 'PUT', body: { status, notes } }),
      updateSeverity: (id, severity) => request(`/incidents/${id}/severity`, { method: 'PUT', body: { severity } }),
      assign: (id, assignedTo) => request(`/incidents/${id}/assign`, { method: 'PUT', body: { assignedTo } }),
      addTeamMember: (id, userId, role) => request(`/incidents/${id}/team`, { method: 'POST', body: { userId, role } }),
      removeTeamMember: (id, userId) => request(`/incidents/${id}/team/${userId}`, { method: 'DELETE' }),
      getTimeline: (id) => request(`/incidents/${id}/timeline`),
      getStats: () => request('/incidents/stats')
    },

    // ---- EVIDENCE MANAGEMENT ----
    evidence: {
      list: (incidentId, params) => request(`/evidence/incident/${incidentId}`, { params }),
      get: (id) => request(`/evidence/${id}`),
      getByEvidenceId: (evidenceId) => request(`/evidence/evid/${evidenceId}`),
      update: (id, payload) => request(`/evidence/${id}`, { method: 'PUT', body: payload }),
      delete: (id) => request(`/evidence/${id}`, { method: 'DELETE' }),
      permanentDelete: (id) => request(`/evidence/${id}/permanent`, { method: 'DELETE' }),
      upload: (formData) => request('/evidence', { method: 'POST', body: formData, isForm: true }),
      verify: (id) => request(`/evidence/${id}/verify`),
      download: (id) => request(`/evidence/${id}/download`, { rawResponse: true }),
      transfer: (id, toUserId, reason, notes) => request(`/evidence/${id}/transfer`, { 
        method: 'POST', 
        body: { toUserId, reason, notes } 
      }),
      getTypes: () => request('/evidence/types'),
      getStats: (incidentId) => request(`/evidence/incident/${incidentId}/stats`)
    },

    // ---- CHAIN OF CUSTODY ----
    custody: {
      history: (evidenceId, params) => request(`/custody/evidence/${evidenceId}`, { params }),
      timeline: (evidenceId) => request(`/custody/evidence/${evidenceId}/timeline`),
      stats: (evidenceId) => request(`/custody/evidence/${evidenceId}/stats`),
      verify: (evidenceId) => request(`/custody/evidence/${evidenceId}/verify`),
      export: (evidenceId, format) => request(`/custody/evidence/${evidenceId}/export`, { 
        params: { format }, 
        rawResponse: true 
      }),
      createViewEvent: (evidenceId, reason) => request(`/custody/evidence/${evidenceId}/view`, { 
        method: 'POST', 
        body: { reason } 
      }),
      getEvent: (eventId) => request(`/custody/event/${eventId}`),
      getIssues: () => request('/custody/issues')
    },

    // ---- LEGAL ANALYSIS ----
    analysis: {
      run: (incidentId, options) => request(`/analysis/${incidentId}`, { 
        method: 'POST', 
        body: options || {} 
      }),
      get: (incidentId) => request(`/analysis/${incidentId}`),
      getById: (id) => request(`/analysis/id/${id}`),
      getCitations: (id) => request(`/analysis/${id}/citations`),
      export: (id, format) => request(`/analysis/${id}/export`, { 
        params: { format }, 
        rawResponse: true 
      }),
      search: (params) => request('/analysis/search', { params }),
      compare: (id1, id2) => request(`/analysis/compare/${id1}/${id2}`)
    },

    // ---- RISK ASSESSMENT ----
    risk: {
      create: (incidentId, payload) => request(`/risk/${incidentId}`, { method: 'POST', body: payload }),
      getByIncident: (incidentId) => request(`/risk/${incidentId}`),
      getById: (id) => request(`/risk/id/${id}`),
      update: (id, payload) => request(`/risk/${id}`, { method: 'PUT', body: payload }),
      review: (id, notes) => request(`/risk/${id}/review`, { method: 'PUT', body: { notes } }),
      approve: (id, notes) => request(`/risk/${id}/approve`, { method: 'PUT', body: { notes } }),
      archive: (id) => request(`/risk/${id}/archive`, { method: 'PUT' }),
      delete: (id) => request(`/risk/${id}`, { method: 'DELETE' }),
      getStats: () => request('/risk/stats'),
      getRecommendations: (incidentId) => request(`/risk/${incidentId}/recommendations`),
      updateRecommendation: (assessmentId, recommendationId, status) => 
        request(`/risk/${assessmentId}/recommendations/${recommendationId}`, { 
          method: 'PUT', 
          body: { status } 
        }),
      calculate: (incidentId) => request(`/risk/${incidentId}/calculate`)
    },

    // ---- System health ----
    health: () => fetch(API_BASE.replace(/\/api\/v1$/, '/health')).then((r) => r.json()),

    // ---- Session management ----
    session: { 
      getToken, 
      setSession, 
      clearSession, 
      getCurrentUser 
    }
  };

  window.Api = Api;
})(window);