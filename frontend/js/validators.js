/**
 * validators.js
 * Client-side field validation. Mirrors backend/middleware/validation.js
 * rules (register/login/askQuestion patterns) so users see the same
 * constraints before hitting the API, but the backend remains the
 * source of truth — server-side validation errors always win and are
 * rendered via Validators.applyServerErrors().
 */
(function (window) {
  'use strict';

  // Matches backend PATTERNS.EMAIL / PATTERNS.PASSWORD in utils/constants.js
  const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

  const rules = {
    required: (value) => (value !== undefined && value !== null && String(value).trim().length > 0) || 'This field is required',
    email: (value) => EMAIL_PATTERN.test(value || '') || 'Enter a valid email address',
    minLength: (min) => (value) => (String(value || '').length >= min) || `Must be at least ${min} characters`,
    maxLength: (max) => (value) => (String(value || '').length <= max) || `Must be under ${max} characters`,
    strongPassword: (value) => PASSWORD_PATTERN.test(value || '') ||
      'Use 8+ characters with uppercase, lowercase, a number, and a symbol',
    matches: (otherValueFn, label) => (value) => (value === otherValueFn()) || `Must match ${label || 'the previous field'}`
  };

  /**
   * Validate a single field element against a list of rule functions.
   * Each rule returns `true` or an error message string.
   * Shows/hides the sibling .form-error element automatically.
   */
  function validateField(inputEl, fieldRules) {
    const value = inputEl.value;
    for (const rule of fieldRules) {
      const result = rule(value);
      if (result !== true) {
        setFieldError(inputEl, result);
        return false;
      }
    }
    clearFieldError(inputEl);
    return true;
  }

  function setFieldError(inputEl, message) {
    inputEl.classList.add('is-invalid');
    inputEl.classList.remove('is-valid');
    const errorEl = findErrorEl(inputEl);
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.classList.add('is-visible');
    }
  }

  function clearFieldError(inputEl) {
    inputEl.classList.remove('is-invalid');
    inputEl.classList.add('is-valid');
    const errorEl = findErrorEl(inputEl);
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.classList.remove('is-visible');
    }
  }

  function findErrorEl(inputEl) {
    const group = inputEl.closest('.form-group');
    return group ? group.querySelector('.form-error') : null;
  }

  /**
   * Map backend validation errors (from ApiResponse.validationError,
   * shape: [{ field, message, value }]) onto matching form fields by
   * `name` attribute. Called from api.js's 422 handler.
   */
  function applyServerErrors(formEl, errors) {
    (errors || []).forEach((err) => {
      const input = formEl.querySelector(`[name="${err.field}"]`);
      if (input) setFieldError(input, err.message);
    });
  }

  window.Validators = { rules, validateField, setFieldError, clearFieldError, applyServerErrors };
})(window);
