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
 * ⚠ ASSUMED CONTRACTS — the following controllers are currently stubs in
 * the backend (authController, adminController, bookmarkController,
 * caseLawController, userController.getPreferences) and return
 * `data: null`. Until they're implemented, this file assumes the shapes
 * below, inferred from the corresponding Mongoose models. Update the
 * relevant method here if the real implementation differs:
 *
 *   POST /auth/login, /auth/register  -> data: { user: <userModel>, token, refreshToken }
 *   POST /auth/refresh                -> data: { token, refreshToken }
 *   GET  /admin/stats                 -> data: { totalDocuments, indexedDocuments, totalUsers,
 *                                                 totalConversations, totalBookmarks, storageUsedBytes }
 *   GET  /bookmarks                   -> data: { items: [<bookmark>], pagination? }
 *   GET  /caselaws                    -> data: { items: [<caseLaw>], pagination? }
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
      if (data && data.token) {
        setSession({ token: data.token, refreshToken: data.refreshToken });
        refreshQueue.forEach((resolve) => resolve(true));
        refreshQueue = [];
        return true;
      }
      throw new Error('No token in refresh response');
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

    // ---- Chats (chatController — real service, confirmed routes) ----
    // ⚠ ASSUMED shape for GET /chats/stats (chatService.getStats isn't visible to
    // the frontend, only the controller). Assumed: { totalChats, totalMessages,
    // questionsThisWeek, dailyActivity: [{ date, count }] }. Adjust renderCharts()
    // in dashboard.js if the real shape differs.
    chats: {
      getStats: () => request('/chats/stats'),
      list: (params) => request('/chats', { params })
    },

    // ---- Documents (documentController — real service, public GETs) ----
    // ⚠ ASSUMED shape for GET /documents/statistics: { totalDocuments,
    // indexedDocuments, storageUsedBytes, byAct: [{ actName, count }],
    // byType: [{ documentType, count }] }.
    documents: {
      getStatistics: () => request('/documents/statistics', { skipAuth: true }),
      list: (params) => request('/documents', { params, skipAuth: true })
    },

    // ---- Bookmarks (bookmarkController is currently a stub — data:null) ----
    bookmarks: {
      list: (params) => request('/bookmarks', { params })
    },

    // ---- Admin (adminController is currently a stub — data:null) ----
    admin: {
      getStats: () => request('/admin/stats')
    },

    session: { getToken, setSession, clearSession, getCurrentUser }
  };

  window.Api = Api;
})(window);