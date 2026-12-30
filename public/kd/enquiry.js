(function () {
  'use strict';

  var FORM_SELECTOR = 'form.frm-fluent-form';
  var NETWORK_ERROR = 'Could not send your message. Please check your internet or call us.';
  var SUCCESS_TEXT = 'Thank you! Your message has been sent. We will get back to you soon.';
  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var loadedAt = Date.now();

  function field(form, name) {
    var el = form.elements.namedItem(name);
    return el && typeof el.value === 'string' ? el.value.trim() : '';
  }

  function buildPayload(form) {
    return {
      firstName: field(form, 'names[first_name]'),
      lastName: field(form, 'names[last_name]'),
      email: field(form, 'email'),
      message: field(form, 'message'),
      page: location.pathname,
      hp: field(form, 'kd_hp'),
      elapsedMs: Date.now() - loadedAt
    };
  }

  function validate(payload) {
    if (!payload.firstName) return 'Please enter your first name.';
    if (!payload.email) return 'Please enter your email address.';
    if (!EMAIL_PATTERN.test(payload.email)) return 'Please enter a valid email address.';
    if (!payload.message) return 'Please enter your message.';
    return '';
  }

  function errorBox(form) {
    var box = form.nextElementSibling;
    if (!box || !box.classList.contains('ff-errors-in-stack')) {
      box = document.createElement('div');
      box.className = 'ff-errors-in-stack';
      form.parentNode.insertBefore(box, form.nextSibling);
    }
    return box;
  }

  function clearError(form) {
    var box = form.nextElementSibling;
    if (box && box.classList.contains('ff-errors-in-stack')) {
      box.textContent = '';
      box.style.display = 'none';
    }
  }

  function showError(form, message) {
    var box = errorBox(form);
    box.textContent = '';
    var line = document.createElement('div');
    line.className = 'error text-danger';
    line.textContent = message;
    box.appendChild(line);
    box.style.display = 'block';
  }

  function setButton(button, text, disabled) {
    if (!button) return;
    button.textContent = text;
    button.disabled = disabled;
  }

  function showSuccess(form) {
    clearError(form);
    var done = document.createElement('div');
    done.className = 'ff-message-success';
    done.textContent = SUCCESS_TEXT;
    form.parentNode.replaceChild(done, form);
  }

  function submitForm(form) {
    clearError(form);
    var payload = buildPayload(form);
    var problem = validate(payload);
    if (problem) {
      showError(form, problem);
      return;
    }

    var button = form.querySelector('button[type="submit"]');
    var label = button ? button.textContent : '';
    setButton(button, 'Sending...', true);

    fetch('/api/enquiry/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        return res.json().catch(function () { return null; });
      })
      .then(function (body) {
        if (body && body.ok) {
          showSuccess(form);
          return;
        }
        setButton(button, label, false);
        showError(form, (body && body.error) || NETWORK_ERROR);
      }, function () {
        setButton(button, label, false);
        showError(form, NETWORK_ERROR);
      });
  }

  function onSubmit(event) {
    var form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.matches(FORM_SELECTOR)) return;
    // Capture on window so this runs before Fluent's jQuery submit handler.
    event.preventDefault();
    event.stopImmediatePropagation();
    event.stopPropagation();
    submitForm(form);
  }

  function prepare(form) {
    form.classList.remove('ff-form-loading');
    var honeypot = document.createElement('input');
    honeypot.setAttribute('type', 'text');
    honeypot.setAttribute('name', 'kd_hp');
    honeypot.setAttribute('tabindex', '-1');
    honeypot.setAttribute('autocomplete', 'off');
    honeypot.setAttribute('aria-hidden', 'true');
    honeypot.setAttribute('style', 'position:absolute;left:-9999px');
    form.appendChild(honeypot);
  }

  function init() {
    var forms = document.querySelectorAll(FORM_SELECTOR);
    if (!forms.length) return;
    for (var i = 0; i < forms.length; i++) prepare(forms[i]);
    window.addEventListener('submit', onSubmit, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
