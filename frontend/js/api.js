/**
 * api.js
 * Single point of contact with the backend. Every other JS file calls
 * through window.Api — never raw fetch().
 *
 * RESPONSE ENVELOPE (confirmed from backend/utils/apiResponse.js):
 *   success : { success:true,  statusCode, message, data, timestamp }
 *   paginated: { success:true, statusCode, message, data, pagination:{page,limit,total,totalPages,hasNext,hasPrevious}, timestamp }
 *   error   : { success:false, statusCode, message, errors?, timestamp }
 *
 * ROUTE PREFIX (confirmed from backend/server.js): /api/v1/*
 *
 * AUTH RESPONSE SHAPE (confirmed from backend/services/authService.js):
 *   POST /auth/login, /auth/register -> data: { user: <userModel>, accessToken, refreshToken, expiresIn }
 *   POST /auth/refresh                -> data: { accessToken, refreshToken, expiresIn }
 *   ⚠ Field is `accessToken`, NOT `token` — generateTokens() in authService.js names it that way.
 *
 * ⚠ REMAINING STUB CONTROLLERS — still return `data: null` as of the last
 * check: adminController, bookmarkController, caseLawController,
 * userController.getPreferences (missing a return statement entirely).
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

  /** Custom error class carrying the backend's statusCode + field errors */
  class ApiError extends Error {
    constructor(message, statusCode, errors) {
      super(message);
      this.name = 'ApiError';
      this.statusCode = statusCode;
      this.errors = errors || null;
    }
  }

  /**
   * Core request function.
   * @param {string} path - path relative to API_BASE, e.g. '/chats'
   * @param {object} options - { method, body, isForm, params, skipAuth, rawResponse }
   */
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

    // File download endpoints (export as markdown/json) return raw content, not the JSON envelope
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

  /** Deduplicates concurrent refresh attempts when multiple requests 401 at once */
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
      resetPassword: (token, password) => request('/auth/reset-password', { method: 'POST', body: { token, password }, skipAuth: true })
    },

    // ---- Chats (chatController + chatService — CONFIRMED real shapes) ----
    // GET /chats/stats -> data: { totalChats, totalMessages, lastChatAt }
    //   ⚠ chatService.getStats() has a bug (missing `require('mongoose')`);
    //   until fixed it always returns { totalChats:0, totalMessages:0, lastChatAt:null }.
    // GET /chats       -> data: { chats: [...], pagination: {page,limit,total,totalPages} }
    //   (pagination nested INSIDE data here, unlike /documents below)
    // GET /chats/:id   -> data: <ChatHistory doc> { _id, title, messages:[{role,content,citations,timestamp}], ... }
    // POST /chats      -> data: <new ChatHistory doc>
    // POST /chats/:id/messages -> data: { chatId, message, citations, confidenceScore, disclaimer, chat:{id,title,messageCount,createdAt} }
    //   ⚠ `message.content` is the RAW LLM text, which itself already contains
    //   "Applicable Act / Section / Explanation / Legal Excerpt" as plain text
    //   (see ollamaService.buildPrompt). `citations` is a SEPARATE array from
    //   retrieval — render both; don't assume the answer text has no structure.
    //   ⚠ Citation objects only reliably have: actName, section, title, content,
    //   sourcePage, confidenceScore (documentName/documentId are usually empty —
    //   questionService.formatCitations doesn't set them from Chroma metadata consistently).
    // GET /chats/search/:query -> data: [{ chatId, title, matchingMessages:[{role,content,preview}], matchCount, updatedAt }]
    //   (this is a DIFFERENT shape than the normal list — no pagination, no `chats` wrapper)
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

    // ---- Questions (questionController — real service) ----
    // POST /questions/suggestions -> data: [string, string, string] (canned follow-up templates,
    //   NOT AI-generated — see questionService.getSuggestions, it's static string interpolation)
    questions: {
      suggestions: (question, chatHistory) => request('/questions/suggestions', { method: 'POST', body: { question, chatHistory } })
    },

    // ---- Bookmarks (bookmarkController is currently a stub — data:null) ----
    // ⚠ ASSUMED payload shape for POST /bookmarks since no bookmarkModel.js
    // has been shared: { type, chatId, messageIndex, content, actName, section }.
    // The stub accepts anything without validating, so this won't error, but
    // it also won't actually persist until bookmarkController is implemented.
    bookmarks: {
      list: (params) => request('/bookmarks', { params }),
      create: (payload) => request('/bookmarks', { method: 'POST', body: payload })
    },

    // ---- Documents (documentController + documentService — CONFIRMED real shapes) ----
    // GET /documents/statistics -> data: { total, indexed, unindexed,
    //   byType: { [documentType]: count }, byAct: { [actName]: count } }
    // GET /documents -> uses ApiResponse.paginated(): `data` is the array of
    //   documents directly, `pagination` is a SIBLING key of `data`.
    // ⚠ POST /documents/ingest does NOT accept a file upload — it takes
    //   { filePath } pointing to a JSON knowledge-base file already on the
    //   SERVER's disk (see documentController.ingestKnowledgeBase). There is
    //   no real multipart PDF upload endpoint wired up yet (adminController
    //   .uploadDocument is a stub), even though documentUploadService.js has
    //   real logic for it. The Documents page reflects this honestly rather
    //   than pretending a working upload button exists.
    documents: {
      getStatistics: () => request('/documents/statistics', { skipAuth: true }),
      list: (params) => request('/documents', { params, skipAuth: true }),
      getTypes: () => request('/documents/types', { skipAuth: true }),
      getActs: () => request('/documents/acts', { skipAuth: true }),
      ingest: (filePath) => request('/documents/ingest', { method: 'POST', body: { filePath } }),
      delete: (documentId) => request(`/documents/${documentId}`, { method: 'DELETE' })
    },

    // ---- Search (searchController + searchService — real, but depends on
    // live Ollama embeddings + ChromaDB retrieval at request time; can fail
    // if those services are down even though the route itself is correct) ----
    search: {
      query: (params) => request('/search', { params, skipAuth: true }),
      suggestions: (query) => request(`/search/suggestions/${encodeURIComponent(query)}`, { skipAuth: true }),
      filters: (q) => request('/search/filters', { params: { q }, skipAuth: true }),
      advanced: (filters) => request('/search/advanced', { method: 'POST', body: filters, skipAuth: true })
    },

    // ---- Policy Generator (policyController + policyService — real) ----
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

    // ---- Compliance Checklist (complianceController + complianceService — real) ----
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

    // ---- Case Law (caseLawController is ENTIRELY a stub — every method
    // returns data:null. Routes are wired correctly; nothing persists yet. ----
    caseLaw: {
      search: (params) => request('/caselaws', { params }),
      get: (id) => request(`/caselaws/${id}`),
      getByAct: (actName) => request(`/caselaws/act/${encodeURIComponent(actName)}`),
      getBySection: (section) => request(`/caselaws/section/${encodeURIComponent(section)}`)
    },

    // ---- Users (userController + userService — real) ----
    users: {
      getProfile: () => request('/users/me'),
      updateProfile: (data) => request('/users/me', { method: 'PUT', body: data }),
      changePassword: (currentPassword, newPassword) => request('/users/me/password', { method: 'PUT', body: { currentPassword, newPassword } }),
      getPreferences: () => request('/users/me/preferences'),
      updatePreferences: (preferences) => request('/users/me/preferences', { method: 'PUT', body: { preferences } })
    },

    // ---- Admin (adminController is ENTIRELY a stub — every method returns
    // data:null, even though userService.js already has real, working
    // implementations for getAllUsers/updateUserRole/updateUserStatus/
    // deleteUser/getStats that adminController simply never calls. Wiring
    // adminController's user-management methods to those existing userService
    // functions would make most of this page work immediately. ----
    admin: {
      getStats: () => request('/admin/stats'),
      getUsers: (params) => request('/admin/users', { params }),
      updateUserRole: (id, role) => request(`/admin/users/${id}/role`, { method: 'PUT', body: { role } }),
      updateUserStatus: (id, isActive) => request(`/admin/users/${id}/status`, { method: 'PUT', body: { isActive } }),
      deleteUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE' }),
      getAllDocuments: () => request('/admin/documents'),
      rebuildIndex: () => request('/admin/rebuild-index', { method: 'POST' }),
      getSettings: () => request('/admin/settings'),
      updateSettings: (settings) => request('/admin/settings', { method: 'PUT', body: settings }),
      getLogs: (params) => request('/admin/logs', { params })
    },

    // ---- System health (server.js — public, NOT under /api/v1) ----
    health: () => fetch(API_BASE.replace(/\/api\/v1$/, '/health')).then((r) => r.json()),

    session: { getToken, setSession, clearSession, getCurrentUser }
  };

  window.Api = Api;
})(window);