/**
 * notifications.js
 * Lightweight toast system (bottom-right stack). SweetAlert2 is reserved
 * for blocking confirmations (delete, logout, destructive actions);
 * toasts are for passive success/error/warning/info feedback so they
 * never block the page. Requires #toast-stack container in the DOM
 * (injected by layout partial in app-shell pages, or present statically
 * on auth pages).
 */
(function (window) {
  'use strict';

  const ICONS = {
    success: 'fa-solid fa-circle-check',
    danger: 'fa-solid fa-circle-exclamation',
    warning: 'fa-solid fa-triangle-exclamation',
    info: 'fa-solid fa-circle-info'
  };

  const DEFAULT_DURATION = 4500;

  function getStack() {
    let stack = document.getElementById('toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'toast-stack';
      stack.className = 'toast-stack';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    return stack;
  }

  function show(type, title, message, duration) {
    const stack = getStack();
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
      <i class="${ICONS[type] || ICONS.info} toast__icon"></i>
      <div class="toast__body">
        <div class="toast__title"></div>
        ${message ? '<div class="toast__message"></div>' : ''}
      </div>
      <button type="button" class="toast__close" aria-label="Dismiss notification">
        <i class="fa-solid fa-xmark"></i>
      </button>
    `;
    toast.querySelector('.toast__title').textContent = title;
    if (message) toast.querySelector('.toast__message').textContent = message;

    stack.appendChild(toast);

    const remove = () => {
      toast.classList.add('is-leaving');
      setTimeout(() => toast.remove(), 150);
    };

    toast.querySelector('.toast__close').addEventListener('click', remove);
    const timer = setTimeout(remove, duration || DEFAULT_DURATION);
    toast.addEventListener('mouseenter', () => clearTimeout(timer));

    return { remove };
  }

  window.Toast = {
    success: (title, message, duration) => show('success', title, message, duration),
    error: (title, message, duration) => show('danger', title, message, duration),
    warning: (title, message, duration) => show('warning', title, message, duration),
    info: (title, message, duration) => show('info', title, message, duration)
  };

  /**
   * Convenience wrapper around SweetAlert2 for destructive confirmations,
   * used by every "Delete" button across Documents, Policies, Compliance,
   * Chats, Bookmarks. Falls back to window.confirm if SweetAlert2 isn't
   * loaded on a given page.
   */
  window.confirmAction = async function confirmAction(options) {
    options = options || {};
    if (window.Swal) {
      const result = await Swal.fire({
        title: options.title || 'Are you sure?',
        text: options.text || 'This action cannot be undone.',
        icon: options.icon || 'warning',
        showCancelButton: true,
        confirmButtonText: options.confirmText || 'Confirm',
        cancelButtonText: options.cancelText || 'Cancel',
        confirmButtonColor: options.danger === false ? '#0F766E' : '#B91C1C',
        cancelButtonColor: '#6B7280',
        reverseButtons: true,
        focusCancel: true
      });
      return result.isConfirmed;
    }
    return window.confirm(options.text || options.title || 'Are you sure?');
  };
})(window);
