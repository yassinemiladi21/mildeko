/* MILDEKO — page panier & commande */
(function () {
  'use strict';

  const { api, t, loc, escapeHtml, formatPrice, icon } = window.MILDEKO;
  const Cart = window.MILDEKO.Cart;

  let zones = [];
  let freeFrom = 350;
  let me = null;
  let deliveryMode = 'livraison';
  let gov = '';
  let formState = { name: '', phone: '', email: '', address: '', note: '' };
  let submitting = false;

  const page = () => document.getElementById('cartContent');

  function captureForm() {
    const form = document.getElementById('checkoutForm');
    if (!form) return;
    formState = {
      name: (form.querySelector('[name="name"]') || {}).value || '',
      phone: (form.querySelector('[name="phone"]') || {}).value || '',
      email: (form.querySelector('[name="email"]') || {}).value || '',
      address: (form.querySelector('[name="address"]') || {}).value || '',
      note: (form.querySelector('[name="note"]') || {}).value || ''
    };
  }

  function currentCalc() {
    const subtotal = Cart.subtotal();
    const zone = zones.find((z) => z.id === gov);
    const shipping = deliveryMode === 'livraison' && zone
      ? (subtotal >= freeFrom ? 0 : zone.fee)
      : 0;
    return { subtotal, zone, shipping, total: subtotal + shipping };
  }

  function renderEmpty() {
    page().innerHTML = `
      <div class="cart-empty">
        <div class="empty-icon">${icon('cart')}</div>
        <h1>${escapeHtml(t('cart.empty.title'))}</h1>
        <p>${escapeHtml(t('cart.empty.text'))}</p>
        <a class="btn btn--primary" href="/articles">${escapeHtml(t('cart.empty.cta'))}</a>
      </div>`;
  }

  function renderItems() {
    const items = Cart.read();
    const mount = document.getElementById('cartItems');
    if (!mount) return;
    mount.innerHTML = items.map((item) => {
      const name = loc(item.name);
      return `
        <article class="cart-item" data-slug="${escapeHtml(item.slug)}">
          <a class="cart-item-media" href="/article?slug=${encodeURIComponent(item.slug)}">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(name)}">
          </a>
          <div class="cart-item-info">
            <h3><a href="/article?slug=${encodeURIComponent(item.slug)}">${escapeHtml(name)}</a></h3>
            <span class="unit">${escapeHtml(t('cart.unitPrice'))} : ${formatPrice(item.price)}</span>
            <span class="cart-mobile-price">${formatPrice(item.price * item.qty)}</span>
          </div>
          <div class="qty-control">
            <button type="button" data-dec aria-label="−">${icon('minus')}</button>
            <input type="number" value="${item.qty}" min="1" max="99" inputmode="numeric" data-qty aria-label="${escapeHtml(t('common.quantity'))}">
            <button type="button" data-inc aria-label="+">${icon('plus')}</button>
          </div>
          <div class="cart-line-total">${formatPrice(item.price * item.qty)}</div>
          <button class="cart-remove" type="button" data-remove aria-label="${escapeHtml(t('common.remove'))}">${icon('trash')}</button>
        </article>`;
    }).join('');

    mount.querySelectorAll('.cart-item').forEach((row) => {
      const slug = row.getAttribute('data-slug');
      const input = row.querySelector('[data-qty]');
      row.querySelector('[data-dec]').addEventListener('click', () => changeQty(slug, Number(input.value) - 1));
      row.querySelector('[data-inc]').addEventListener('click', () => changeQty(slug, Number(input.value) + 1));
      input.addEventListener('change', () => changeQty(slug, parseInt(input.value, 10) || 1));
      row.querySelector('[data-remove]').addEventListener('click', () => {
        Cart.remove(slug);
        if (!Cart.read().length) renderPage();
        else {
          renderItems();
          updateSummary();
        }
      });
    });
  }

  function changeQty(slug, qty) {
    if (qty <= 0) Cart.remove(slug);
    else Cart.setQty(slug, qty);
    if (!Cart.read().length) {
      renderPage();
      return;
    }
    renderItems();
    updateSummary();
  }

  function updateSummary() {
    const calc = currentCalc();
    const items = Cart.read();
    const subtotalEl = document.getElementById('sumSubtotal');
    const shippingEl = document.getElementById('sumShipping');
    const totalEl = document.getElementById('sumTotal');
    if (!subtotalEl) return;

    subtotalEl.textContent = formatPrice(calc.subtotal);
    shippingEl.textContent = deliveryMode === 'retrait'
      ? t('cart.pickupFree').split('—')[0].trim()
      : (calc.zone ? formatPrice(calc.shipping) : '—');
    totalEl.textContent = formatPrice(calc.total);

    const freeWrap = document.getElementById('freeShip');
    if (freeWrap) {
      if (deliveryMode === 'livraison') {
        freeWrap.classList.remove('hidden');
        const bar = document.getElementById('freeShipBar');
        const label = document.getElementById('freeShipLabel');
        if (calc.subtotal >= freeFrom) {
          label.textContent = t('cart.freeReached');
          bar.style.width = '100%';
          bar.parentElement.classList.add('is-complete');
        } else {
          label.textContent = t('cart.freeProgress', { n: formatPrice(freeFrom - calc.subtotal) });
          bar.style.width = `${Math.min(100, (calc.subtotal / freeFrom) * 100)}%`;
          bar.parentElement.classList.remove('is-complete');
        }
      } else {
        freeWrap.classList.add('hidden');
      }
    }

    const btn = document.getElementById('placeOrderBtn');
    if (btn) btn.disabled = submitting || !items.length;
  }

  function renderPage() {
    if (!Cart.read().length) {
      renderEmpty();
      return;
    }

    const user = me;
    const name = formState.name || (user ? user.name : '');
    const phone = formState.phone || (user ? user.phone : '');
    const email = formState.email || (user ? user.email : '');
    const address = formState.address || (user ? user.address : '');

    page().innerHTML = `
      <div class="cart-layout">
        <div>
          <div class="cart-items" id="cartItems"></div>

          <div class="checkout-panel">
            <div class="checkout-card">
              <h2>${escapeHtml(t('cart.form.title'))}</h2>
              <p>${escapeHtml(t('cart.deliveryMode'))} · ${escapeHtml(t('cart.pickupFree'))}</p>
              ${user
                ? `<div class="checkout-login-hint">${icon('check')}<span>${escapeHtml(t('auth.welcome'))}, <strong>${escapeHtml(user.name)}</strong></span></div>`
                : `<div class="checkout-login-hint">${icon('user')}<span>${escapeHtml(t('cart.loginHint'))}</span><a href="/connexion?next=/panier">${escapeHtml(t('common.login'))}</a></div>`}
              <form id="checkoutForm" class="form-grid" novalidate>
                <div class="field">
                  <label for="coName">${escapeHtml(t('cart.fullName'))} *</label>
                  <input class="input" id="coName" name="name" required minlength="2" value="${escapeHtml(name)}" autocomplete="name">
                </div>
                <div class="field">
                  <label for="coPhone">${escapeHtml(t('cart.phone'))} *</label>
                  <input class="input" id="coPhone" name="phone" required minlength="8" value="${escapeHtml(phone)}" autocomplete="tel" inputmode="tel">
                </div>
                <div class="field field--full">
                  <label for="coEmail">${escapeHtml(t('cart.email'))}</label>
                  <input class="input" id="coEmail" name="email" type="email" value="${escapeHtml(email)}" autocomplete="email">
                </div>
                <div class="field field--full" id="addressField">
                  <label for="coAddress">${escapeHtml(t('cart.address'))} *</label>
                  <input class="input" id="coAddress" name="address" minlength="8" value="${escapeHtml(address)}" autocomplete="street-address">
                </div>
                <div class="field field--full">
                  <label for="coNote">${escapeHtml(t('cart.note'))} <span class="hint">(${escapeHtml(t('common.optional'))})</span></label>
                  <textarea class="textarea" id="coNote" name="note" rows="3">${escapeHtml(formState.note || '')}</textarea>
                </div>
                <div class="field field--full" id="orderError" hidden></div>
              </form>
            </div>
          </div>
        </div>

        <aside class="cart-summary">
          <h2>${escapeHtml(t('cart.summary'))}</h2>

          <div class="delivery-options">
            <label class="delivery-option${deliveryMode === 'livraison' ? ' is-checked' : ''}">
              <input type="radio" name="deliveryMode" value="livraison" ${deliveryMode === 'livraison' ? 'checked' : ''}>
              <span class="label">${escapeHtml(t('cart.deliveryHome'))}<small>${escapeHtml(t('cart.freeFrom', { n: formatPrice(freeFrom) }))}</small></span>
            </label>
            <label class="delivery-option${deliveryMode === 'retrait' ? ' is-checked' : ''}">
              <input type="radio" name="deliveryMode" value="retrait" ${deliveryMode === 'retrait' ? 'checked' : ''}>
              <span class="label">${escapeHtml(t('cart.pickup'))}<small>${escapeHtml(t('cart.pickupFree'))}</small></span>
              <span class="price">${escapeHtml(t('cart.pickupFree').split('—')[0].trim())}</span>
            </label>
          </div>

          <div id="govWrap" class="${deliveryMode === 'livraison' ? '' : 'hidden'}">
            <select class="select" id="govSelect" aria-label="${escapeHtml(t('cart.governorate'))}">
              <option value="">${escapeHtml(t('cart.chooseGov'))}</option>
              ${zones.map((zone) => `<option value="${escapeHtml(zone.id)}" ${zone.id === gov ? 'selected' : ''}>${escapeHtml(loc(zone))} — ${formatPrice(zone.fee)}</option>`).join('')}
            </select>
          </div>

          <div class="free-ship" id="freeShip">
            <p id="freeShipLabel"></p>
            <div class="bar"><span id="freeShipBar" style="width:0%"></span></div>
          </div>

          <div class="summary-row"><span>${escapeHtml(t('cart.subtotal'))}</span><strong id="sumSubtotal">—</strong></div>
          <div class="summary-row"><span>${escapeHtml(t('cart.shipping'))}</span><strong id="sumShipping">—</strong></div>
          <div class="summary-row summary-total"><span>${escapeHtml(t('cart.total'))}</span><strong id="sumTotal">—</strong></div>

          <button class="btn btn--primary btn--block" type="button" id="placeOrderBtn">${escapeHtml(t('cart.checkout'))}</button>
          <p class="cart-security">${icon('shield')}<span>${escapeHtml(t('cart.pickupFree'))}</span></p>
        </aside>
      </div>`;

    renderItems();
    updateSummary();

    document.querySelectorAll('input[name="deliveryMode"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        deliveryMode = radio.value;
        document.querySelectorAll('.delivery-option').forEach((label) => {
          label.classList.toggle('is-checked', label.querySelector('input').checked);
        });
        document.getElementById('govWrap').classList.toggle('hidden', deliveryMode !== 'livraison');
        const addressField = document.getElementById('addressField');
        if (addressField) {
          addressField.querySelector('label').textContent = `${t('cart.address')}${deliveryMode === 'livraison' ? ' *' : ''}`;
        }
        updateSummary();
      });
    });

    const govSelect = document.getElementById('govSelect');
    if (govSelect) {
      govSelect.addEventListener('change', () => {
        gov = govSelect.value;
        updateSummary();
      });
    }

    const form = document.getElementById('checkoutForm');
    form.querySelectorAll('input, textarea').forEach((el) => {
      el.addEventListener('input', captureForm);
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitOrder();
    });

    const placeBtn = document.getElementById('placeOrderBtn');
    if (placeBtn) {
      placeBtn.addEventListener('click', () => {
        if (!form.reportValidity()) {
          const first = form.querySelector(':invalid');
          if (first) first.focus();
          return;
        }
        submitOrder();
      });
    }
  }

  function showError(message) {
    const box = document.getElementById('orderError');
    if (box) {
      box.hidden = false;
      box.className = 'field field--full form-error';
      box.textContent = message;
    }
    window.MILDEKO.toast(message, 'error');
  }

  async function submitOrder() {
    if (submitting) return;
    captureForm();
    const errorBox = document.getElementById('orderError');
    if (errorBox) errorBox.hidden = true;

    if (!formState.name.trim() || !formState.phone.trim()) {
      showError(t('common.error'));
      return;
    }
    if (deliveryMode === 'livraison') {
      if (!gov) { showError(t('cart.chooseGov')); document.getElementById('govSelect').focus(); return; }
      if (formState.address.trim().length < 8) { showError(t('cart.address')); document.getElementById('coAddress').focus(); return; }
    }

    submitting = true;
    const btn = document.getElementById('placeOrderBtn');
    const oldLabel = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.textContent = t('common.sending'); }

    try {
      const payload = {
        items: Cart.read().map((item) => ({ slug: item.slug, qty: item.qty })),
        customer: {
          name: formState.name,
          phone: formState.phone,
          email: formState.email,
          address: deliveryMode === 'livraison' ? formState.address : '',
          note: formState.note
        },
        deliveryMode,
        governorate: deliveryMode === 'livraison' ? gov : ''
      };
      const { order } = await api('/api/orders', { method: 'POST', body: payload });
      Cart.clear();
      renderSuccess(order);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      showError(err.message);
      submitting = false;
      if (btn) { btn.disabled = false; btn.innerHTML = oldLabel; }
    }
  }

  function renderSuccess(order) {
    page().innerHTML = `
      <div class="order-success">
        <div class="success-mark">${icon('check')}</div>
        <h1>${escapeHtml(t('cart.success.title'))}</h1>
        <p>${escapeHtml(t('cart.success.text'))}</p>
        <div class="order-number">
          <span>${escapeHtml(t('cart.orderNumber'))}</span>
          <strong>${escapeHtml(order.number)}</strong>
        </div>
        <div style="display:flex;gap:.7rem;flex-wrap:wrap;justify-content:center;">
          <a class="btn btn--primary" href="/articles">${escapeHtml(t('cart.continue'))}</a>
          <a class="btn btn--ghost" href="/compte">${escapeHtml(t('account.title'))}</a>
        </div>
      </div>`;
  }

  async function init() {
    if (!page()) return;
    try {
      const [zonesRes, user] = await Promise.all([
        api('/api/delivery-zones'),
        window.MILDEKO.getMe().catch(() => null)
      ]);
      zones = zonesRes.zones || [];
      freeFrom = zonesRes.freeShippingFrom || 350;
      me = user;
      if (me) {
        formState.name = formState.name || me.name || '';
        formState.phone = formState.phone || me.phone || '';
        formState.email = formState.email || me.email || '';
        formState.address = formState.address || me.address || '';
      }
    } catch (_) {
      zones = [];
    }
    renderPage();
  }

  document.addEventListener('DOMContentLoaded', init);
  document.addEventListener('langchange', () => {
    captureForm();
    renderPage();
  });
})();
