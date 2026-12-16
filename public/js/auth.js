/* MILDEKO — connexion, inscription, téléphone (démo) et Google (démo) */
(function () {
  'use strict';

  const { api, t, escapeHtml } = window.MILDEKO;

  const params = new URLSearchParams(window.location.search);
  const next = params.get('next');
  let tab = 'login';
  let mode = 'email';
  let busy = false;
  let lastOtp = null;

  function safeNext() {
    return next && next.startsWith('/') && !next.startsWith('/connexion') ? next : null;
  }

  function go(user) {
    let target = safeNext();
    if (!target) target = user.role === 'admin' ? '/admin' : '/compte';
    window.location.href = target;
  }

  function showError(message) {
    const box = document.getElementById('authError');
    if (!box) return;
    box.hidden = !message;
    box.textContent = message || '';
  }

  function setBusy(button, isBusy) {
    busy = isBusy;
    if (!button) return;
    if (isBusy) {
      button.dataset.label = button.innerHTML;
      button.disabled = true;
      button.textContent = t('common.sending');
    } else {
      button.disabled = false;
      if (button.dataset.label) button.innerHTML = button.dataset.label;
    }
  }

  function updateCopy() {
    const title = document.getElementById('authTitle');
    const sub = document.getElementById('authSub');
    const switchEl = document.getElementById('authSwitch');
    if (title) title.textContent = t(tab === 'login' ? 'auth.login.title' : 'auth.register.title');
    if (sub) sub.textContent = t(tab === 'login' ? 'auth.login.subtitle' : 'auth.register.subtitle');
    if (switchEl) {
      switchEl.innerHTML = tab === 'login'
        ? `${escapeHtml(t('auth.noAccount'))} <a href="#" data-switch="register">${escapeHtml(t('auth.createAccount'))}</a>`
        : `${escapeHtml(t('auth.haveAccount'))} <a href="#" data-switch="login">${escapeHtml(t('auth.loginLink'))}</a>`;
    }
    if (lastOtp) {
      const note = document.getElementById('otpNote');
      if (note) note.innerHTML = `${escapeHtml(t('auth.otp.codeFor', { code: '' })).replace(':', '')} <strong>${escapeHtml(lastOtp.code)}</strong>`;
    }
  }

  function setTab(nextTab) {
    tab = nextTab;
    document.querySelectorAll('.auth-tab').forEach((btn) => {
      const active = btn.dataset.tab === tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    const login = document.getElementById('paneLogin');
    const register = document.getElementById('paneRegister');
    if (login) login.classList.toggle('hidden', tab !== 'login');
    if (register) register.classList.toggle('hidden', tab !== 'register');
    showError('');
    updateCopy();
  }

  function setMode(nextMode) {
    mode = nextMode;
    document.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.mode === mode);
    });
    const emailForm = document.getElementById('loginForm');
    const phoneForm = document.getElementById('phoneForm');
    if (emailForm) emailForm.classList.toggle('hidden', mode !== 'email');
    if (phoneForm) phoneForm.classList.toggle('hidden', mode !== 'phone');
    showError('');
  }

  function openGoogle() {
    const modal = document.getElementById('googleModal');
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    const emailInput = document.getElementById('googleEmail');
    setTimeout(() => emailInput && emailInput.focus(), 60);
  }

  function closeGoogle() {
    const modal = document.getElementById('googleModal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }

  async function init() {
    const me = await window.MILDEKO.getMe().catch(() => null);
    if (me) {
      go(me);
      return;
    }

    updateCopy();
    setTab('login');

    document.querySelectorAll('.auth-tab').forEach((btn) => {
      btn.addEventListener('click', () => setTab(btn.dataset.tab));
    });

    document.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => setMode(btn.dataset.mode));
    });

    const switchEl = document.getElementById('authSwitch');
    if (switchEl) {
      switchEl.addEventListener('click', (event) => {
        const link = event.target.closest('[data-switch]');
        if (!link) return;
        event.preventDefault();
        setTab(link.dataset.switch);
      });
    }

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (busy) return;
        showError('');
        const email = loginForm.email.value.trim();
        const password = loginForm.password.value;
        if (!email || !password) return showError(t('common.error'));
        try {
          setBusy(loginForm.querySelector('button[type="submit"]'), true);
          const { user } = await api('/api/auth/login', { method: 'POST', body: { email, password } });
          go(user);
        } catch (err) {
          showError(err.message);
          setBusy(loginForm.querySelector('button[type="submit"]'), false);
        }
      });
    }

    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
      registerForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (busy) return;
        showError('');
        const payload = {
          name: registerForm.name.value.trim(),
          email: registerForm.email.value.trim(),
          phone: registerForm.phone.value.trim(),
          password: registerForm.password.value
        };
        try {
          setBusy(registerForm.querySelector('button[type="submit"]'), true);
          const { user } = await api('/api/auth/register', { method: 'POST', body: payload });
          go(user);
        } catch (err) {
          showError(err.message);
          setBusy(registerForm.querySelector('button[type="submit"]'), false);
        }
      });
    }

    const sendBtn = document.getElementById('sendCodeBtn');
    if (sendBtn) {
      sendBtn.addEventListener('click', async () => {
        if (busy) return;
        showError('');
        const phone = document.getElementById('phoneInput').value.trim();
        if (phone.replace(/[^\d]/g, '').length < 8) {
          return showError(t('auth.phone'));
        }
        try {
          setBusy(sendBtn, true);
          const data = await api('/api/auth/phone/request', { method: 'POST', body: { phone } });
          document.getElementById('otpStep').classList.remove('hidden');
          lastOtp = { code: data.demoCode, phone };
          const note = document.getElementById('otpNote');
          note.classList.add('is-visible');
          note.innerHTML = `${escapeHtml(t('auth.otp.sent', { phone }))}<br>${escapeHtml(t('auth.otp.codeFor', { code: '' })).replace(':', '')} <strong>${escapeHtml(data.demoCode || '')}</strong>`;
          document.getElementById('otpInput').focus();
        } catch (err) {
          showError(err.message);
        } finally {
          setBusy(sendBtn, false);
        }
      });
    }

    const verifyBtn = document.getElementById('verifyBtn');
    if (verifyBtn) {
      verifyBtn.addEventListener('click', async () => {
        if (busy) return;
        showError('');
        const phone = document.getElementById('phoneInput').value.trim();
        const code = document.getElementById('otpInput').value.trim();
        if (!code) return showError(t('auth.otp.code'));
        try {
          setBusy(verifyBtn, true);
          const { user } = await api('/api/auth/phone/verify', { method: 'POST', body: { phone, code } });
          go(user);
        } catch (err) {
          showError(err.message);
          setBusy(verifyBtn, false);
        }
      });
    }

    const googleBtn = document.getElementById('googleBtn');
    if (googleBtn) googleBtn.addEventListener('click', openGoogle);

    const googleClose = document.getElementById('googleClose');
    if (googleClose) googleClose.addEventListener('click', closeGoogle);

    const googleModal = document.getElementById('googleModal');
    if (googleModal) {
      googleModal.addEventListener('click', (event) => {
        if (event.target === googleModal) closeGoogle();
      });
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closeGoogle();
      });
    }

    const googleForm = document.getElementById('googleForm');
    if (googleForm) {
      googleForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (busy) return;
        const errorBox = document.getElementById('googleError');
        errorBox.hidden = true;
        try {
          setBusy(googleForm.querySelector('button[type="submit"]'), true);
          const { user } = await api('/api/auth/google-demo', {
            method: 'POST',
            body: {
              name: googleForm.name.value.trim(),
              email: googleForm.email.value.trim()
            }
          });
          go(user);
        } catch (err) {
          errorBox.hidden = false;
          errorBox.textContent = err.message;
          setBusy(googleForm.querySelector('button[type="submit"]'), false);
        }
      });
    }

    document.addEventListener('langchange', updateCopy);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
