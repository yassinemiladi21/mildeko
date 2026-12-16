/* MILDEKO — page contact */
(function () {
  'use strict';

  const { api, t, escapeHtml, icon } = window.MILDEKO;

  function init() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const errorBox = document.getElementById('contactError');
    const successBox = document.getElementById('contactSuccess');
    const submit = document.getElementById('contactSubmit');

    function showError(message) {
      if (errorBox) {
        errorBox.hidden = !message;
        errorBox.textContent = message || '';
      }
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      showError('');
      if (successBox) successBox.hidden = true;
      if (!form.reportValidity()) return;

      const payload = {
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        phone: form.phone.value.trim(),
        subject: form.subject.value.trim(),
        message: form.message.value.trim()
      };

      const oldLabel = submit.innerHTML;
      submit.disabled = true;
      submit.textContent = t('common.sending');

      try {
        await api('/api/contact', { method: 'POST', body: payload });
        form.reset();
        if (successBox) {
          successBox.hidden = false;
          successBox.innerHTML = `${icon('check')}<span>${escapeHtml(t('contact.form.success'))}</span>`;
        }
        window.MILDEKO.toast(t('contact.form.success'));
      } catch (err) {
        showError(err.message);
        window.MILDEKO.toast(err.message, 'error');
      } finally {
        submit.disabled = false;
        submit.innerHTML = oldLabel;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
