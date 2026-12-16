/* MILDEKO — demandes de création sur mesure */
(function () {
  'use strict';

  const { api, t, loc, escapeHtml, icon } = window.MILDEKO;

  let me = null;
  let products = [];
  let submitted = false;
  let lastRequest = null;
  let errorMessage = '';
  let file = null;
  let fileName = '';

  const refParam = new URLSearchParams(window.location.search).get('ref') || '';
  const state = { title: '', reference: refParam, dimensions: '', wood: '', budget: '', deadline: '', description: '' };
  const WOODS = [
    { value: 'Chêne', key: 'custom.essence.chene' },
    { value: 'Noyer', key: 'custom.essence.noyer' },
    { value: 'Olivier', key: 'custom.essence.olivier' },
    { value: 'Frêne', key: 'custom.essence.frene' }
  ];

  function render() {
    const mount = document.getElementById('customMount');
    if (!mount) return;

    if (!me) {
      mount.innerHTML = `
        <div class="custom-form-card">
          <h2>${escapeHtml(t('custom.form.title'))}</h2>
          <div class="login-gate">
            ${icon('user')}
            <h3>${escapeHtml(t('account.loginRequired'))}</h3>
            <p>${escapeHtml(t('custom.form.loginRequired'))}</p>
            <a class="btn btn--primary" href="/connexion?next=/sur-mesure">${escapeHtml(t('account.loginRequired'))}</a>
          </div>
        </div>`;
      return;
    }

    if (submitted) {
      mount.innerHTML = `
        <div class="custom-form-card">
          <div class="custom-success">
            <div class="icon">${icon('check')}</div>
            <h3>${escapeHtml(t('custom.form.successTitle'))}</h3>
            <p>${escapeHtml(t('custom.form.success'))}</p>
            ${lastRequest ? `<p class="muted small">${escapeHtml(t('cart.orderNumber'))} : <strong>${escapeHtml(lastRequest.id.slice(-6).toUpperCase())}</strong></p>` : ''}
            <div style="display:flex;gap:.7rem;justify-content:center;flex-wrap:wrap;margin-top:1rem">
              <a class="btn btn--primary" href="/compte#requests">${escapeHtml(t('account.requests.title'))}</a>
              <button class="btn btn--ghost" type="button" id="newRequest">${escapeHtml(t('custom.form.another'))}</button>
            </div>
          </div>
        </div>`;
      const again = document.getElementById('newRequest');
      if (again) {
        again.addEventListener('click', () => {
          submitted = false;
          lastRequest = null;
          file = null;
          fileName = '';
          Object.assign(state, { title: '', dimensions: '', wood: '', budget: '', deadline: '', description: '' });
          render();
        });
      }
      return;
    }

    mount.innerHTML = `
      <div class="custom-form-card">
        <h2>${escapeHtml(t('custom.form.title'))}</h2>
        <p>${escapeHtml(t('custom.hero.text'))}</p>

        <form class="custom-form" id="customForm" novalidate>
          <div class="field field--full">
            <label for="cfTitle">${escapeHtml(t('custom.form.titleField'))} *</label>
            <input class="input" id="cfTitle" name="title" required minlength="3" value="${escapeHtml(state.title)}" placeholder="${escapeHtml(t('custom.form.titlePlaceholder'))}">
          </div>
          <div class="field">
            <label for="cfRef">${escapeHtml(t('custom.form.reference'))}</label>
            <select class="select" id="cfRef" name="reference">
              <option value="">${escapeHtml(t('custom.form.referenceNone'))}</option>
              ${products.map((product) => `<option value="${escapeHtml(product.slug)}" ${state.reference === product.slug ? 'selected' : ''}>${escapeHtml(loc(product.name))}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="cfDimensions">${escapeHtml(t('custom.form.dimensions'))}</label>
            <input class="input" id="cfDimensions" name="dimensions" value="${escapeHtml(state.dimensions)}" placeholder="${escapeHtml(t('custom.form.dimensionsPlaceholder'))}">
          </div>
          <div class="field">
            <label for="cfWood">${escapeHtml(t('custom.form.wood'))}</label>
            <select class="select" id="cfWood" name="wood">
              <option value="">${escapeHtml(t('custom.form.woodAny'))}</option>
              ${WOODS.map((wood) => `<option value="${escapeHtml(wood.value)}" ${state.wood === wood.value ? 'selected' : ''}>${escapeHtml(t(wood.key))}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="cfBudget">${escapeHtml(t('custom.form.budget'))}</label>
            <input class="input" id="cfBudget" name="budget" type="number" min="0" step="10" value="${escapeHtml(state.budget)}" placeholder="650">
          </div>
          <div class="field">
            <label for="cfDeadline">${escapeHtml(t('custom.form.deadline'))}</label>
            <input class="input" id="cfDeadline" name="deadline" type="date" min="${new Date().toISOString().slice(0, 10)}" value="${escapeHtml(state.deadline)}">
          </div>
          <div class="field">
            <label for="cfImage">${escapeHtml(t('custom.form.image'))}</label>
            <input class="input" id="cfImage" name="image" type="file" accept="image/jpeg,image/png,image/webp">
            <span class="hint">${escapeHtml(t('custom.form.imageHint'))}${fileName ? ' — ' + escapeHtml(fileName) : ''}</span>
          </div>
          <div class="field field--full">
            <label for="cfDescription">${escapeHtml(t('custom.form.description'))} *</label>
            <textarea class="textarea" id="cfDescription" name="description" required minlength="15" placeholder="${escapeHtml(t('custom.form.descriptionPlaceholder'))}">${escapeHtml(state.description)}</textarea>
          </div>
          <div class="field field--full form-error" id="customError" ${errorMessage ? '' : 'hidden'}>${escapeHtml(errorMessage)}</div>
          <button class="btn btn--primary" type="submit" id="customSubmit">${escapeHtml(t('custom.form.submit'))}</button>
        </form>
      </div>`;

    const form = document.getElementById('customForm');
    if (!form) return;

    form.querySelectorAll('input, textarea, select').forEach((el) => {
      el.addEventListener('input', () => {
        if (el.name === 'image') return;
        if (el.name in state) state[el.name] = el.value;
      });
      el.addEventListener('change', () => {
        if (el.name in state && el.name !== 'image') state[el.name] = el.value;
      });
    });

    const imageInput = document.getElementById('cfImage');
    if (imageInput) {
      imageInput.addEventListener('change', () => {
        const selected = imageInput.files && imageInput.files[0];
        if (!selected) { file = null; fileName = ''; return; }
        if (selected.size > 5 * 1024 * 1024) {
          errorMessage = t('custom.form.imageHint');
          imageInput.value = '';
          file = null;
          fileName = '';
          const box = document.getElementById('customError');
          if (box) { box.hidden = false; box.textContent = errorMessage; }
          return;
        }
        file = selected;
        fileName = selected.name;
      });
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      errorMessage = '';
      const box = document.getElementById('customError');
      if (box) box.hidden = true;

      const description = document.getElementById('cfDescription').value.trim();
      if (description.length < 15) {
        errorMessage = t('custom.form.descriptionPlaceholder');
        if (box) { box.hidden = false; box.textContent = errorMessage; }
        return;
      }

      const button = document.getElementById('customSubmit');
      const old = button.innerHTML;
      button.disabled = true;
      button.textContent = t('common.sending');

      try {
        let imageUrl = '';
        if (file) {
          const formData = new FormData();
          formData.append('image', file);
          const uploaded = await api('/api/upload', { method: 'POST', body: formData });
          imageUrl = uploaded.url;
        }

        const { request } = await api('/api/custom-requests', {
          method: 'POST',
          body: {
            title: document.getElementById('cfTitle').value.trim(),
            reference: document.getElementById('cfRef').value,
            dimensions: document.getElementById('cfDimensions').value.trim(),
            wood: document.getElementById('cfWood').value,
            budget: Number(document.getElementById('cfBudget').value) || 0,
            deadline: document.getElementById('cfDeadline').value,
            description,
            image: imageUrl
          }
        });
        lastRequest = request;
        submitted = true;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        render();
      } catch (err) {
        errorMessage = err.message;
        if (box) { box.hidden = false; box.textContent = errorMessage; }
        window.MILDEKO.toast(err.message, 'error');
        button.disabled = false;
        button.innerHTML = old;
      }
    });
  }

  async function init() {
    if (!document.getElementById('customMount')) return;
    try {
      const [meRes, productsRes] = await Promise.all([
        api('/api/auth/me').catch(() => ({ user: null })),
        api('/api/products')
      ]);
      me = meRes.user;
      products = productsRes.products || [];
    } catch (_) {
      products = [];
    }
    render();
  }

  document.addEventListener('DOMContentLoaded', init);
  document.addEventListener('langchange', () => {
    if (document.getElementById('customMount')) render();
  });
})();
