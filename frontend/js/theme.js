/**
 * theme.js
 * Applies the persisted theme immediately (see the inline snippet each
 * page's <head> should include, below) and wires up any .theme-toggle
 * button present on the page. Also emits a `themechange` event on
 * window so chart.js instances (added in later modules) can restyle.
 */
(function (window) {
  'use strict';

  const KEY = 'cla_theme';

  function getStoredTheme() {
    return localStorage.getItem(KEY);
  }

  function getPreferredTheme() {
    const stored = getStoredTheme();
    if (stored === 'light' || stored === 'dark') return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(KEY, theme);
    window.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
  }

  function toggle() {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  function initToggleButtons() {
    window.Utils.qsa('.theme-toggle').forEach((btn) => {
      btn.addEventListener('click', toggle);
    });
  }

  // Apply immediately on script load (this file is loaded in <head>,
  // before body paint, specifically to avoid a flash of the wrong theme).
  applyTheme(getPreferredTheme());

  document.addEventListener('DOMContentLoaded', initToggleButtons);

  window.Theme = { applyTheme, toggle, getPreferredTheme };
})(window);
