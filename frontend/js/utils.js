/**
 * utils.js
 * Framework-agnostic helper functions shared across every page.
 * Exposed on window.Utils so plain <script> tags (no bundler) can use it.
 */
(function (window) {
  'use strict';

  /** Shorthand querySelector / querySelectorAll */
  function qs(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function qsa(selector, scope) {
    return Array.from((scope || document).querySelectorAll(selector));
  }

  /** Create a DOM element with attributes + children in one call */
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach((key) => {
      const value = attrs[key];
      if (key === 'class') node.className = value;
      else if (key === 'html') node.innerHTML = value;
      else if (key.startsWith('on') && typeof value === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), value);
      } else if (value === false || value === null || value === undefined) {
        // Boolean HTML attributes (selected, disabled, checked, required...) are
        // presence-based — setAttribute(key, false) would still add them, since
        // the string "false" is truthy for HTML. Omit entirely instead.
      } else if (value === true) {
        node.setAttribute(key, '');
      } else {
        node.setAttribute(key, value);
      }
    });
    (children || []).forEach((child) => {
      if (typeof child === 'string') node.appendChild(document.createTextNode(child));
      else if (child) node.appendChild(child);
    });
    return node;
  }

  /** Debounce — used for search inputs across Search, Chat, History, Bookmarks, tables */
  function debounce(fn, wait) {
    let timer = null;
    return function debounced(...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), wait === undefined ? 300 : wait);
    };
  }

  /** Escape user-provided text before injecting into innerHTML */
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /** Human-friendly relative + absolute date formatting */
  function formatDate(input, style) {
    if (!input) return '—';
    const date = new Date(input);
    if (Number.isNaN(date.getTime())) return '—';

    if (style === 'relative') {
      const diffMs = Date.now() - date.getTime();
      const diffSec = Math.round(diffMs / 1000);
      const diffMin = Math.round(diffSec / 60);
      const diffHr = Math.round(diffMin / 60);
      const diffDay = Math.round(diffHr / 24);

      if (diffSec < 60) return 'just now';
      if (diffMin < 60) return `${diffMin}m ago`;
      if (diffHr < 24) return `${diffHr}h ago`;
      if (diffDay < 7) return `${diffDay}d ago`;
      return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    if (style === 'time') {
      return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    }

    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  /** Initials for avatar circles, e.g. "Hatim Shaikh" -> "HS" */
  function initials(name) {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  /** Human file size */
  function formatBytes(bytes) {
    if (bytes === 0 || bytes === undefined || bytes === null) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
  }

  /** Read a query param from the current URL */
  function getParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  /** Thin wrapper around localStorage that fails silently (private browsing, etc) */
  const storage = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) { /* storage unavailable — ignore */ }
    },
    remove(key) {
      try {
        localStorage.removeItem(key);
      } catch (e) { /* ignore */ }
    }
  };

  /** Copy text to clipboard, returns a promise<boolean> */
  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      return false;
    }
  }

  /** Trigger a browser download for a Blob/string response (used by all "Export" buttons) */
  function downloadBlob(content, filename, mime) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = el('a', { href: url, download: filename });
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  /** Renders prev/next + numbered pagination controls into `container`, calling onChange(page) on click */
  function renderPagination(container, { page, totalPages, total, onChange }) {
    container.innerHTML = '';
    if (!totalPages || totalPages <= 1) {
      container.appendChild(el('span', {}, [total !== undefined ? `${total} result${total === 1 ? '' : 's'}` : '']));
      return;
    }

    const info = el('span', {}, [`Page ${page} of ${totalPages}${total !== undefined ? ` · ${total} results` : ''}`]);
    const controls = el('div', { class: 'data-table-pagination__controls' });

    const makeBtn = (label, targetPage, disabled, active) => {
      const btn = el('button', { type: 'button', class: `data-table-pagination__btn${active ? ' is-active' : ''}` }, [label]);
      if (disabled) btn.disabled = true;
      else btn.addEventListener('click', () => onChange(targetPage));
      return btn;
    };

    controls.appendChild(makeBtn('‹', page - 1, page <= 1));
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, start + 4);
    for (let p = start; p <= end; p++) controls.appendChild(makeBtn(String(p), p, false, p === page));
    controls.appendChild(makeBtn('›', page + 1, page >= totalPages));

    container.appendChild(info);
    container.appendChild(controls);
  }

  window.Utils = {
    qs, qsa, el, debounce, escapeHtml, formatDate, initials,
    formatBytes, getParam, storage, copyToClipboard, downloadBlob, renderPagination
  };
})(window);