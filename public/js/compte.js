/* MILDEKO — espace client */
(function () {
  'use strict';

  const { api, t, loc, escapeHtml, formatPrice, formatDate, statusLabel, icon, initials } = window.MILDEKO;

  let me = null;
  let orders = [];
  let requests = [];
  let zones = [];
  let productMap = {};
  let view = 'dashboard';

  const sideEl = () => document.getElementById('accountSide');
  const mainEl = () => document.getElementById('accountMain');

  function deliveryLabel(order) {
    if (order.deliveryMode === 'retrait') return t('cart.pickup');
    const zone = zones.find((z) => z.id === order.governorate);
    return `${t('cart.deliveryHome')}${zone ? ' · ' + loc(zone) : ''}`;
  }

  function itemName(item) {
    const product = productMap[item.slug];
    return product ? loc(product.name) : item.name;
  }

  function renderSide() {
    const side = sideEl();
    if (!side) return;
    const items = [
      ['dashboard', 'grid', t('account.nav.dashboard')],
      ['orders', 'receipt', t('account.nav.orders')],
      ['requests', 'ruler', t('account.nav.requests')],
      ['profile', 'user', t('account.nav.profile')]
    ];
    side.innerHTML = `
      <div class="account-avatar">${escapeHtml(initials(me.name))}</div>
      <div class="account-name">${escapeHtml(me.name)}</div>
      <div class="account-email">${escapeHtml(me.email || me.phone || '')}</div>
      <nav class="account-nav">
        ${items.map(([key, ico, label]) => `<button type="button" data-view="${key}" class="${view === key ? 'is-active' : ''}">${icon(ico)}<span>${escapeHtml(label)}</span></button>`).join('')}
        ${me.role === 'admin' ? `<a href="/admin">${icon('grid')}<span>${escapeHtml(t('nav.admin'))}</span></a>` : ''}
        <button type="button" class="logout" id="accountLogout">${icon('logout')}<span>${escapeHtml(t('common.logout'))}</span></button>
      </nav>
      <div class="account-since">${escapeHtml(t('account.profile.member', { date: formatDate(me.createdAt) }))}</div>`;

    side.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        view = btn.getAttribute('data-view');
        window.location.hash = view === 'dashboard' ? '' : view;
        renderSide();
        renderView();
      });
    });
    const logoutBtn = document.getElementById('accountLogout');
    if (logoutBtn) logoutBtn.addEventListener('click', () => window.MILDEKO.logout());
  }

  function orderCard(order) {
    const status = order.status;
    const hiddenDetails = `
      <div class="hidden" data-order-details>
        <div class="detail-block">
          <h4>${escapeHtml(t('cart.form.title'))}</h4>
          <p>${escapeHtml(order.customer.name)}</p>
          <p class="muted small">${escapeHtml(order.customer.phone)}${order.customer.email ? ' · ' + escapeHtml(order.customer.email) : ''}</p>
          ${order.customer.address ? `<p class="muted small">${escapeHtml(order.customer.address)}</p>` : ''}
        </div>
        <div class="detail-block" style="margin-top:.6rem">
          <h4>${escapeHtml(t('admin.table.items'))}</h4>
          ${order.items.map((item) => `
            <div class="detail-row">
              <span>${escapeHtml(itemName(item))} <span class="muted">× ${item.qty}</span></span>
              <span>${formatPrice(item.price * item.qty)}</span>
            </div>`).join('')}
          <div class="detail-row" style="border-top:1px solid var(--line);margin-top:.4rem;padding-top:.5rem">
            <span>${escapeHtml(t('cart.shipping'))}</span><span>${order.shipping === 0 ? escapeHtml(t('cart.pickupFree').split('—')[0].trim()) : formatPrice(order.shipping)}</span>
          </div>
          <div class="detail-row"><strong>${escapeHtml(t('cart.total'))}</strong><strong>${formatPrice(order.total)}</strong></div>
        </div>
      </div>`;
    return `
      <article class="order-card">
        <div class="order-card-head">
          <span class="num">${escapeHtml(order.number)}</span>
          <span class="date">${formatDate(order.createdAt)}</span>
          <span class="status-pill" data-status="${escapeHtml(status)}">${escapeHtml(statusLabel(status))}</span>
        </div>
        <div class="order-card-body">
          <div class="order-thumbs">
            ${order.items.slice(0, 4).map((item) => `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(itemName(item))}" loading="lazy">`).join('')}
          </div>
          <div style="text-align:end">
            <div class="order-total">${formatPrice(order.total)}</div>
            <span class="muted small">${order.items.reduce((sum, item) => sum + item.qty, 0)} ${escapeHtml(t('account.orders.items'))}</span>
          </div>
        </div>
        <div class="order-card-foot">
          <span class="muted">${escapeHtml(deliveryLabel(order))}</span>
          <button class="btn btn--ghost btn--sm" type="button" data-toggle-details>${escapeHtml(t('account.orders.details'))}</button>
        </div>
        ${hiddenDetails}
      </article>`;
  }

  function bindOrders(root) {
    root.querySelectorAll('[data-toggle-details]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.order-card');
        const details = card.querySelector('[data-order-details]');
        if (details) {
          details.classList.toggle('hidden');
          btn.textContent = details.classList.contains('hidden') ? t('account.orders.details') : t('common.close');
        }
      });
    });
  }

  function requestCard(request) {
    return `
      <article class="request-card">
        <div class="request-card-head">
          <h3>${escapeHtml(request.title)}</h3>
          <span class="status-pill" data-status="${escapeHtml(request.status)}">${escapeHtml(statusLabel(request.status))}</span>
        </div>
        <div class="meta">
          <span>${formatDate(request.createdAt)}</span>
          ${request.budget ? `<span>${escapeHtml(t('custom.form.budget').replace(' (DT)', ''))} : ${formatPrice(request.budget)}</span>` : ''}
          ${request.deadline ? `<span>${escapeHtml(t('admin.request.deadline'))} : ${formatDate(request.deadline)}</span>` : ''}
        </div>
        <p class="desc">${escapeHtml(request.description)}</p>
        ${request.reply
          ? `<div class="request-reply"><strong>${escapeHtml(t('account.requests.reply'))}</strong>${escapeHtml(request.reply)}</div>`
          : `<p class="muted small" style="margin-top:.7rem">${escapeHtml(t('account.requests.noReply'))}</p>`}
      </article>`;
  }

  function renderDashboard() {
    const spent = orders.filter((o) => o.status !== 'annulee').reduce((sum, o) => sum + o.total, 0);
    return `
      <h1>${escapeHtml(t('account.hello', { name: me.name.split(' ')[0] }))}</h1>
      <p>${escapeHtml(t('account.subtitle'))}</p>

      <div class="account-stats">
        <div class="account-stat"><div class="value">${orders.length}</div><div class="label">${escapeHtml(t('account.stat.orders'))}</div></div>
        <div class="account-stat"><div class="value">${requests.length}</div><div class="label">${escapeHtml(t('account.stat.requests'))}</div></div>
        <div class="account-stat"><div class="value">${formatPrice(spent)}</div><div class="label">${escapeHtml(t('account.stat.spent'))}</div></div>
      </div>

      <div class="account-panel">
        <div class="panel-head">
          <h2>${escapeHtml(t('account.recentOrders'))}</h2>
          ${orders.length > 2 ? `<button class="btn btn--ghost btn--sm" type="button" data-go="orders">${escapeHtml(t('account.nav.orders'))}</button>` : ''}
        </div>
        <div class="order-list">
          ${orders.length
            ? orders.slice(0, 2).map((order) => orderCard(order)).join('')
            : `<div class="account-empty">${icon('receipt')}<h3>${escapeHtml(t('account.orders.empty'))}</h3><p>${escapeHtml(t('shop.custom.text'))}</p><a class="btn btn--primary btn--sm" href="/articles">${escapeHtml(t('account.orders.emptyCta'))}</a></div>`}
        </div>
      </div>

      ${requests.length ? `
      <div class="account-panel">
        <div class="panel-head">
          <h2>${escapeHtml(t('account.stat.requests'))}</h2>
          <a class="btn btn--ghost btn--sm" href="/sur-mesure">${escapeHtml(t('account.requests.new'))}</a>
        </div>
        <div class="request-list">${requestCard(requests[0])}</div>
      </div>` : ''}`;
  }

  function renderOrders() {
    return `
      <h1>${escapeHtml(t('account.orders.title'))}</h1>
      <p>${escapeHtml(t('account.subtitle'))}</p>
      <div class="account-panel">
        <div class="order-list">
          ${orders.length
            ? orders.map((order) => orderCard(order)).join('')
            : `<div class="account-empty">${icon('receipt')}<h3>${escapeHtml(t('account.orders.empty'))}</h3><p>${escapeHtml(t('shop.custom.text'))}</p><a class="btn btn--primary btn--sm" href="/articles">${escapeHtml(t('account.orders.emptyCta'))}</a></div>`}
        </div>
      </div>`;
  }

  function renderRequests() {
    return `
      <h1>${escapeHtml(t('account.requests.title'))}</h1>
      <p>${escapeHtml(t('account.subtitle'))}</p>
      <div class="account-panel">
        <div class="panel-head">
          <h2>${escapeHtml(t('account.stat.requests'))}</h2>
          <a class="btn btn--primary btn--sm" href="/sur-mesure">${escapeHtml(t('account.requests.new'))}</a>
        </div>
        <div class="request-list">
          ${requests.length
            ? requests.map((request) => requestCard(request)).join('')
            : `<div class="account-empty">${icon('ruler')}<h3>${escapeHtml(t('account.requests.empty'))}</h3><p>${escapeHtml(t('custom.hero.text'))}</p><a class="btn btn--primary btn--sm" href="/sur-mesure">${escapeHtml(t('account.requests.new'))}</a></div>`}
        </div>
      </div>`;
  }

  function renderProfile() {
    return `
      <h1>${escapeHtml(t('account.profile.title'))}</h1>
      <p>${escapeHtml(t('account.subtitle'))}</p>
      <div class="account-panel">
        <form class="profile-form" id="profileForm">
          <div class="field">
            <label for="pfName">${escapeHtml(t('account.profile.name'))}</label>
            <input class="input" id="pfName" name="name" value="${escapeHtml(me.name)}" required minlength="2">
          </div>
          <div class="field">
            <label for="pfEmail">${escapeHtml(t('account.profile.email'))}</label>
            <input class="input" id="pfEmail" value="${escapeHtml(me.email)}" readonly>
          </div>
          <div class="field">
            <label for="pfPhone">${escapeHtml(t('account.profile.phone'))}</label>
            <input class="input" id="pfPhone" name="phone" value="${escapeHtml(me.phone)}" inputmode="tel">
          </div>
          <div class="field full">
            <label for="pfAddress">${escapeHtml(t('account.profile.address'))}</label>
            <input class="input" id="pfAddress" name="address" value="${escapeHtml(me.address)}" autocomplete="street-address">
          </div>
          <div class="field full">
            <button class="btn btn--primary" type="submit">${escapeHtml(t('account.profile.save'))}</button>
          </div>
        </form>
      </div>`;

  }

  function renderView() {
    const main = mainEl();
    if (!main) return;
    let html = '';
    if (view === 'orders') html = renderOrders();
    else if (view === 'requests') html = renderRequests();
    else if (view === 'profile') html = renderProfile();
    else html = renderDashboard();
    main.innerHTML = html;

    bindOrders(main);

    main.querySelectorAll('[data-go]').forEach((btn) => {
      btn.addEventListener('click', () => {
        view = btn.getAttribute('data-go');
        renderSide();
        renderView();
      });
    });

    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
      profileForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const submit = profileForm.querySelector('button[type="submit"]');
        const old = submit.innerHTML;
        try {
          submit.disabled = true;
          submit.textContent = t('common.sending');
          const { user } = await api('/api/account/profile', {
            method: 'PATCH',
            body: {
              name: profileForm.name.value.trim(),
              phone: profileForm.phone.value.trim(),
              address: profileForm.address.value.trim()
            }
          });
          me = user;
          window.MILDEKO.getMe(true);
          renderSide();
          renderView();
          window.MILDEKO.toast(t('account.profile.saved'));
        } catch (err) {
          window.MILDEKO.toast(err.message, 'error');
          submit.disabled = false;
          submit.innerHTML = old;
        }
      });
    }
  }

  async function init() {
    if (!sideEl() || !mainEl()) return;
    try {
      const auth = await api('/api/auth/me');
      if (!auth.user) throw new Error('unauth');
      me = auth.user;
    } catch (_) {
      window.location.replace('/connexion?next=/compte');
      return;
    }

    const hash = window.location.hash.replace('#', '');
    if (['orders', 'requests', 'profile'].includes(hash)) view = hash;

    try {
      const [ordersRes, requestsRes, zonesRes, productsRes] = await Promise.all([
        api('/api/orders/mine'),
        api('/api/custom-requests/mine'),
        api('/api/delivery-zones'),
        api('/api/products')
      ]);
      orders = ordersRes.orders || [];
      requests = requestsRes.requests || [];
      zones = zonesRes.zones || [];
      productMap = {};
      (productsRes.products || []).forEach((product) => { productMap[product.slug] = product; });
    } catch (_) {
      orders = [];
      requests = [];
    }

    renderSide();
    renderView();
  }

  document.addEventListener('DOMContentLoaded', init);
  document.addEventListener('langchange', () => {
    if (!me) return;
    renderSide();
    renderView();
  });
})();
