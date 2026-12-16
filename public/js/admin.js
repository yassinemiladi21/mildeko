/* MILDEKO — espace administrateur */
(function () {
  'use strict';

  const {
    api, t, loc, escapeHtml, formatPrice, formatDate, statusLabel,
    icon, initials, toast
  } = window.MILDEKO;

  const ORDER_STATUSES = ['nouvelle', 'confirmee', 'en_preparation', 'expediee', 'livree', 'annulee'];
  const REQUEST_STATUSES = ['nouveau', 'en_cours', 'devis_envoye', 'accepte', 'refuse', 'termine'];

  const VIEWS = {
    dashboard: { icon: 'grid', label: 'admin.nav.dashboard' },
    products: { icon: 'box', label: 'admin.nav.products', title: 'admin.products.title', badge: 'products' },
    orders: { icon: 'receipt', label: 'admin.nav.orders', title: 'admin.orders.title', badge: 'orders' },
    requests: { icon: 'ruler', label: 'admin.nav.requests', title: 'admin.requests.title', badge: 'requests' },
    messages: { icon: 'message', label: 'admin.nav.messages', title: 'admin.messages.title', badge: 'messages' },
    clients: { icon: 'users', label: 'admin.nav.clients', title: 'admin.clients.title' }
  };

  const state = {
    view: 'dashboard',
    me: null,
    stats: null,
    products: [],
    categories: [],
    orders: [],
    zones: [],
    requests: [],
    messages: [],
    users: [],
    productSearch: '',
    booted: false
  };

  const root = () => document.getElementById('adminRoot');
  const contentEl = () => document.getElementById('adminContent');

  /* ------------------------------------------------------------------ */
  /* Helpers                                                             */
  /* ------------------------------------------------------------------ */

  function loadingBlock() {
    return `<div class="admin-loading">${escapeHtml(t('common.loading'))}</div>`;
  }

  function emptyRow(cols) {
    return `<tr><td colspan="${cols}"><div class="admin-empty">${escapeHtml(t('admin.noData'))}</div></td></tr>`;
  }

  function todayLabel() {
    try {
      return new Date().toLocaleDateString(window.MILDEKO.getLang() === 'ar' ? 'ar-TN' : 'fr-TN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } catch (_) {
      return '';
    }
  }

  function categoryName(slug) {
    const cat = state.categories.find((c) => c.slug === slug);
    return cat ? loc(cat.name || cat) : slug;
  }

  function countFor(view) {
    if (view === 'products') return state.products.length;
    if (view === 'orders') return state.orders.length;
    if (view === 'requests') return state.requests.length;
    if (view === 'messages') return state.messages.length;
    if (view === 'clients') return state.users.length;
    return 0;
  }

  function badgeCounts() {
    const counts = {};
    if (state.orders.length) {
      counts.orders = state.orders.filter((o) => ['nouvelle', 'confirmee', 'en_preparation'].includes(o.status)).length;
    } else if (state.stats) {
      counts.orders = state.stats.stats.pendingOrders;
    }
    if (state.requests.length) {
      counts.requests = state.requests.filter((r) => r.status === 'nouveau').length;
    } else if (state.stats) {
      counts.requests = state.stats.stats.newRequests;
    }
    if (state.messages.length) {
      counts.messages = state.messages.filter((m) => m.status === 'nouveau').length;
    } else if (state.stats) {
      counts.messages = state.stats.stats.newMessages;
    }
    return counts;
  }

  function syncBadges() {
    const counts = badgeCounts();
    document.querySelectorAll('[data-badge]').forEach((el) => {
      const n = counts[el.getAttribute('data-badge')] || 0;
      el.textContent = n > 99 ? '99+' : String(n);
      el.style.display = n ? '' : 'none';
    });
  }

  function showError(message) {
    const box = document.getElementById('adminAccessError');
    if (box) {
      box.hidden = !message;
      box.textContent = message || '';
    }
  }

  async function handleError(err) {
    if (err && (err.status === 401 || err.status === 403)) {
      state.me = null;
      renderAccess(err.status === 403 ? err.message : '');
      return true;
    }
    toast(err.message || t('common.error'), 'error');
    return false;
  }

  /* ------------------------------------------------------------------ */
  /* Écran d'accès                                                       */
  /* ------------------------------------------------------------------ */

  function brandMarkup() {
    return `
      <span class="brand">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="24" r="21.5" stroke="currentColor" stroke-width="1.1" opacity=".55"/>
            <circle cx="24" cy="24" r="16" stroke="currentColor" stroke-width="1.3"/>
            <circle cx="24" cy="24" r="10.5" stroke="currentColor" stroke-width="1.1" opacity=".65"/>
            <path d="M24 2.5v43M13 9.5c7 4 7 25 0 29M35 9.5c-7 4-7 25 0 29" stroke="currentColor" stroke-width="1" opacity=".4"/>
            <circle cx="24" cy="24" r="2" fill="currentColor"/>
          </svg>
        </span>
        <span class="brand-word">MILDEKO<span class="brand-sub">ATELIER BOIS</span></span>
      </span>`;
  }

  function renderAccess(message) {
    const mount = root();
    if (!mount) return;
    mount.innerHTML = `
      <div class="admin-access">
        <div class="admin-access-card">
          ${brandMarkup()}
          <h1>${escapeHtml(t('admin.login.title'))}</h1>
          <p>${escapeHtml(t('admin.login.text'))}</p>
          <form class="auth-form" id="adminLoginForm">
            <div class="field">
              <label for="adminEmail">${escapeHtml(t('auth.email'))}</label>
              <input class="input" id="adminEmail" name="email" type="email" required autocomplete="username" value="admin@mildeko.tn">
            </div>
            <div class="field">
              <label for="adminPassword">${escapeHtml(t('auth.password'))}</label>
              <input class="input" id="adminPassword" name="password" type="password" required autocomplete="current-password">
            </div>
            <div class="form-error" id="adminAccessError" hidden>${escapeHtml(message || '')}</div>
            <button class="btn btn--primary btn--block" type="submit">${escapeHtml(t('admin.login.button'))}</button>
          </form>
          <p class="hint" style="margin-top:1rem">${escapeHtml(t('auth.demo.admin'))}</p>
          <a class="auth-back" href="/" style="margin-top:1.2rem;justify-content:center">
            ${icon('arrowLeft')}<span>${escapeHtml(t('auth.back'))}</span>
          </a>
        </div>
      </div>`;

    const form = document.getElementById('adminLoginForm');
    if (form) {
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        showError('');
        const button = form.querySelector('button[type="submit"]');
        const old = button.innerHTML;
        button.disabled = true;
        button.textContent = t('common.sending');
        try {
          const { user } = await api('/api/auth/login', {
            method: 'POST',
            body: { email: form.email.value.trim(), password: form.password.value }
          });
          if (user.role !== 'admin') {
            showError(t('admin.accessText'));
            button.disabled = false;
            button.innerHTML = old;
            return;
          }
          state.me = user;
          boot();
        } catch (err) {
          showError(err.message);
          button.disabled = false;
          button.innerHTML = old;
        }
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Coquille (sidebar + topbar)                                         */
  /* ------------------------------------------------------------------ */

  function renderShell() {
    const mount = root();
    if (!mount) return;
    const nav = Object.keys(VIEWS).map((key) => {
      const meta = VIEWS[key];
      const badge = meta.badge
        ? `<span class="nav-badge" data-badge="${meta.badge}" style="display:none"></span>`
        : '';
      return `<button type="button" data-view="${key}" class="${state.view === key ? 'is-active' : ''}">${icon(meta.icon)}<span>${escapeHtml(t(meta.label))}</span>${badge}</button>`;
    }).join('');

    mount.innerHTML = `
      <div class="admin-shell">
        <aside class="admin-side" id="adminSide">
          <a class="brand brand--footer" href="/">${brandMarkup()}</a>
          <p class="admin-label">${escapeHtml(t('admin.access'))}</p>
          <nav class="admin-nav" id="adminNav">${nav}</nav>
          <div class="admin-side-foot">
            <a href="/" target="_blank" rel="noopener">${icon('eye')}<span>${escapeHtml(t('admin.backSite'))}</span></a>
            <button type="button" id="adminLogout">${icon('logout')}<span>${escapeHtml(t('admin.logout'))}</span></button>
          </div>
        </aside>

        <div class="admin-main">
          <div class="admin-topbar">
            <div style="display:flex;align-items:center;gap:.7rem;min-width:0">
              <button class="header-icon admin-menu-btn" type="button" id="adminMenuBtn" aria-label="${escapeHtml(t('common.menu'))}">${icon('menu')}</button>
              <div style="min-width:0">
                <h1 id="adminTitle"></h1>
                <p id="adminSubtitle"></p>
              </div>
            </div>
            <div class="admin-topbar-actions">
              <button class="lang-switch" type="button" id="adminLang">${window.MILDEKO.getLang() === 'ar' ? 'FR' : 'العربية'}</button>
              <div class="admin-user">
                <span class="avatar-mini">${escapeHtml(initials(state.me.name))}</span>
                <span>
                  <span class="u-name">${escapeHtml(state.me.name)}</span>
                  <span class="u-role">Admin</span>
                </span>
              </div>
            </div>
          </div>
          <div class="admin-content" id="adminContent">${loadingBlock()}</div>
        </div>
      </div>

      <div class="modal-backdrop" id="adminModal" aria-hidden="true">
        <div class="modal admin-modal" id="adminModalBox" role="dialog" aria-modal="true"></div>
      </div>`;

    bindShell();
    updateTopbar();
    syncBadges();
  }

  function bindShell() {
    const side = document.getElementById('adminSide');
    const menuBtn = document.getElementById('adminMenuBtn');
    if (menuBtn) {
      menuBtn.addEventListener('click', () => side.classList.toggle('is-open'));
    }

    document.querySelectorAll('#adminNav [data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (side) side.classList.remove('is-open');
        setView(btn.getAttribute('data-view'));
      });
    });

    const logoutBtn = document.getElementById('adminLogout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        if (!window.confirm(t('admin.logoutConfirm'))) return;
        try {
          await api('/api/auth/logout', { method: 'POST' });
        } catch (_) { /* ignore */ }
        state.me = null;
        state.booted = false;
        renderAccess();
      });
    }

    const langBtn = document.getElementById('adminLang');
    if (langBtn) {
      langBtn.addEventListener('click', () => {
        window.MILDEKO.setLang(window.MILDEKO.getLang() === 'ar' ? 'fr' : 'ar');
      });
    }

    const backdrop = document.getElementById('adminModal');
    if (backdrop) {
      backdrop.addEventListener('click', (event) => {
        if (event.target === backdrop) closeModal();
      });
    }
    if (!window.__mildekoAdminEsc) {
      window.__mildekoAdminEsc = true;
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closeModal();
      });
    }
  }

  function updateTopbar() {
    const title = document.getElementById('adminTitle');
    const subtitle = document.getElementById('adminSubtitle');
    if (!title || !subtitle) return;
    const meta = VIEWS[state.view];
    title.textContent = state.view === 'dashboard'
      ? t('admin.nav.dashboard')
      : t(meta.title || meta.label);
    if (state.view === 'dashboard') {
      subtitle.textContent = todayLabel();
    } else {
      subtitle.textContent = `${countFor(state.view)} ${t(meta.label).toLowerCase()}`;
    }
    document.title = `${title.textContent} — MILDEKO`;
    document.querySelectorAll('#adminNav [data-view]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-view') === state.view);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Modales                                                            */
  /* ------------------------------------------------------------------ */

  function openModal(html) {
    const backdrop = document.getElementById('adminModal');
    const box = document.getElementById('adminModalBox');
    if (!backdrop || !box) return;
    box.innerHTML = html;
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    box.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', closeModal);
    });
  }

  function closeModal() {
    const backdrop = document.getElementById('adminModal');
    if (!backdrop) return;
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
  }

  /* ------------------------------------------------------------------ */
  /* Navigation & chargement                                            */
  /* ------------------------------------------------------------------ */

  function setView(view) {
    if (!VIEWS[view]) return;
    state.view = view;
    updateTopbar();
    loadView(view);
  }

  async function loadView(view) {
    const content = contentEl();
    if (!content) return;
    content.innerHTML = loadingBlock();
    try {
      if (view === 'dashboard') {
        state.stats = await api('/api/admin/stats');
        renderDashboard();
      } else if (view === 'products') {
        const data = await api('/api/admin/products');
        state.products = data.products || [];
        state.categories = data.categories || [];
        renderProducts();
      } else if (view === 'orders') {
        const data = await api('/api/admin/orders');
        state.orders = data.orders || [];
        state.zones = data.zones || [];
        renderOrders();
      } else if (view === 'requests') {
        const [data, catalog] = await Promise.all([
          api('/api/admin/custom-requests'),
          state.products.length ? Promise.resolve(null) : api('/api/admin/products')
        ]);
        state.requests = data.requests || [];
        if (catalog) {
          state.products = catalog.products || [];
          state.categories = catalog.categories || [];
        }
        renderRequests();
      } else if (view === 'messages') {
        const data = await api('/api/admin/messages');
        state.messages = data.messages || [];
        renderMessages();
      } else if (view === 'clients') {
        const data = await api('/api/admin/users');
        state.users = data.users || [];
        renderClients();
      }
      syncBadges();
      updateTopbar();
    } catch (err) {
      if (!(await handleError(err))) {
        content.innerHTML = `<div class="admin-panel"><div class="admin-empty">${escapeHtml(err.message)}</div></div>`;
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Tableau de bord                                                    */
  /* ------------------------------------------------------------------ */

  function renderDashboard() {
    const mount = contentEl();
    if (!mount || !state.stats) return;
    const s = state.stats.stats;
    const series = state.stats.series || [];
    const top = state.stats.topProducts || [];
    const recent = state.stats.recentOrders || [];
    const max = Math.max.apply(null, series.map((d) => d.total).concat([1]));

    const bars = series.map((day) => {
      const height = Math.round((day.total / max) * 100);
      const label = new Date(`${day.date}T12:00:00`).toLocaleDateString(
        window.MILDEKO.getLang() === 'ar' ? 'ar-TN' : 'fr-TN',
        { weekday: 'short' }
      );
      return `
        <div class="sales-bar" title="${escapeHtml(formatPrice(day.total))}">
          <span class="bar-value">${day.total ? escapeHtml(formatPrice(day.total)) : ''}</span>
          <div class="bar-wrap"><span class="bar" style="height:${height}%"></span></div>
          <span class="bar-day">${escapeHtml(label)}</span>
        </div>`;
    }).join('');

    const topList = top.length
      ? top.map((item) => `
        <div class="admin-top-item">
          <img src="${escapeHtml(item.image || '/images/products/placeholder.svg')}" alt="${escapeHtml(loc(item.name))}" loading="lazy">
          <span class="name">${escapeHtml(loc(item.name))}</span>
          <span class="qty">× ${item.qty}</span>
        </div>`).join('')
      : `<div class="admin-empty">${escapeHtml(t('admin.noData'))}</div>`;

    const recentRows = recent.length
      ? recent.map((order) => `
        <tr>
          <td><strong>${escapeHtml(order.number)}</strong></td>
          <td>${escapeHtml(order.customer && order.customer.name || '')}</td>
          <td>${escapeHtml(formatDate(order.createdAt))}</td>
          <td>${escapeHtml(formatPrice(order.total))}</td>
          <td><span class="status-pill" data-status="${escapeHtml(order.status)}">${escapeHtml(statusLabel(order.status))}</span></td>
          <td><button class="icon-action" type="button" data-order-view="${escapeHtml(order.id)}" aria-label="${escapeHtml(t('admin.view'))}">${icon('eye')}</button></td>
        </tr>`).join('')
      : emptyRow(6);

    mount.innerHTML = `
      <div class="admin-stats">
        <div class="admin-stat admin-stat--warm">
          <span class="s-label">${escapeHtml(t('admin.stat.revenue'))}</span>
          <span class="s-value">${escapeHtml(formatPrice(s.revenue))}</span>
          <span class="s-hint">${escapeHtml(t('admin.stat.orders'))} : ${s.orders}</span>
        </div>
        <div class="admin-stat">
          <span class="s-label">${escapeHtml(t('admin.stat.orders'))}</span>
          <span class="s-value">${s.orders}</span>
          <span class="s-hint">${escapeHtml(t('admin.stat.pending'))} : ${s.pendingOrders}</span>
        </div>
        <div class="admin-stat">
          <span class="s-label">${escapeHtml(t('admin.stat.clients'))}</span>
          <span class="s-value">${s.clients}</span>
          <span class="s-hint">${s.averageOrder ? escapeHtml(formatPrice(s.averageOrder)) : ''}</span>
        </div>
        <div class="admin-stat">
          <span class="s-label">${escapeHtml(t('admin.stat.products'))}</span>
          <span class="s-value">${s.products}</span>
          <span class="s-hint">${escapeHtml(t('admin.stat.lowStock'))} : ${s.lowStock}</span>
        </div>
        <div class="admin-stat">
          <span class="s-label">${escapeHtml(t('admin.stat.requests'))}</span>
          <span class="s-value">${s.requests}</span>
          <span class="s-hint">${escapeHtml(t('status.nouveau'))} : ${s.newRequests}</span>
        </div>
        <div class="admin-stat">
          <span class="s-label">${escapeHtml(t('admin.stat.messages'))}</span>
          <span class="s-value">${s.newMessages}</span>
          <span class="s-hint">${escapeHtml(t('admin.table.message'))} : ${s.messages}</span>
        </div>
      </div>

      <div class="admin-grid-2">
        <div class="admin-panel">
          <div class="admin-panel-head">
            <h2>${escapeHtml(t('admin.chart.title'))}</h2>
            <span class="muted">${escapeHtml(formatPrice(s.revenue))}</span>
          </div>
          <div class="admin-panel-body">
            <div class="sales-chart">${bars}</div>
          </div>
        </div>
        <div class="admin-panel">
          <div class="admin-panel-head"><h2>${escapeHtml(t('admin.top.title'))}</h2></div>
          <div class="admin-panel-body"><div class="admin-top-list">${topList}</div></div>
        </div>
      </div>

      <div class="admin-panel">
        <div class="admin-panel-head">
          <h2>${escapeHtml(t('admin.recent.title'))}</h2>
          <button class="btn btn--ghost btn--sm" type="button" data-go-orders>${escapeHtml(t('admin.nav.orders'))}</button>
        </div>
        <div class="table-wrap">
          <table class="admin-table">
            <thead><tr>
              <th>${escapeHtml(t('admin.table.number'))}</th>
              <th>${escapeHtml(t('admin.table.client'))}</th>
              <th>${escapeHtml(t('admin.table.date'))}</th>
              <th>${escapeHtml(t('admin.table.total'))}</th>
              <th>${escapeHtml(t('admin.table.status'))}</th>
              <th></th>
            </tr></thead>
            <tbody>${recentRows}</tbody>
          </table>
        </div>
      </div>`;

    const goOrders = mount.querySelector('[data-go-orders]');
    if (goOrders) goOrders.addEventListener('click', () => setView('orders'));

    mount.querySelectorAll('[data-order-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-order-view');
        const order = (state.stats.recentOrders || []).find((o) => o.id === id);
        if (order) openOrderModal(order);
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Produits                                                           */
  /* ------------------------------------------------------------------ */

  function filteredProducts() {
    const q = state.productSearch.trim().toLowerCase();
    if (!q) return state.products;
    return state.products.filter((p) => {
      const haystack = [p.name && p.name.fr, p.name && p.name.ar, p.wood && p.wood.fr, p.slug].join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }

  function productRows() {
    const list = filteredProducts();
    if (!list.length) return emptyRow(6);
    return list.map((p) => {
      const stockClass = p.stock === 0 ? 'badge--muted' : (p.stock <= 4 ? 'badge--warm' : 'badge--ok');
      return `
        <tr>
          <td>
            <div class="t-product">
              <img src="${escapeHtml(p.image || '/images/products/placeholder.svg')}" alt="" loading="lazy">
              <div>
                <div class="nm">${escapeHtml(loc(p.name))}</div>
                <div class="cat">${escapeHtml(categoryName(p.category))}${p.featured ? ' · ' + escapeHtml(t('common.bestseller')) : ''}</div>
              </div>
            </div>
          </td>
          <td>${escapeHtml(categoryName(p.category))}</td>
          <td>${escapeHtml(formatPrice(p.price))}</td>
          <td><span class="badge ${stockClass}">${p.stock}</span></td>
          <td>${p.stock === 0 ? escapeHtml(t('common.outOfStock')) : escapeHtml(t('common.inStock'))}</td>
          <td>
            <div class="actions">
              <a class="icon-action" href="/article?slug=${encodeURIComponent(p.slug)}" target="_blank" rel="noopener" aria-label="${escapeHtml(t('admin.view'))}">${icon('eye')}</a>
              <button class="icon-action icon-action--accent" type="button" data-product-edit="${escapeHtml(p.id)}" aria-label="${escapeHtml(t('common.edit'))}">${icon('pen')}</button>
              <button class="icon-action icon-action--danger" type="button" data-product-delete="${escapeHtml(p.id)}" aria-label="${escapeHtml(t('common.delete'))}">${icon('trash')}</button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  function bindProductRows() {
    document.querySelectorAll('[data-product-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const product = state.products.find((p) => p.id === btn.getAttribute('data-product-edit'));
        if (product) openProductModal(product);
      });
    });
    document.querySelectorAll('[data-product-delete]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-product-delete');
        if (!window.confirm(t('admin.confirmDelete'))) return;
        try {
          await api(`/api/admin/products/${id}`, { method: 'DELETE' });
          toast(t('admin.saved'));
          await loadView('products');
        } catch (err) {
          handleError(err);
        }
      });
    });
  }

  function renderProducts() {
    const mount = contentEl();
    if (!mount) return;
    mount.innerHTML = `
      <div class="admin-toolbar">
        <label class="search-box">
          ${icon('search')}
          <input type="search" id="adminProductSearch" placeholder="${escapeHtml(t('admin.products.search'))}" value="${escapeHtml(state.productSearch)}" autocomplete="off">
        </label>
        <button class="btn btn--primary" type="button" id="adminAddProduct">${icon('plus')}<span>${escapeHtml(t('admin.products.add'))}</span></button>
      </div>

      <div class="admin-panel">
        <div class="table-wrap">
          <table class="admin-table">
            <thead><tr>
              <th>${escapeHtml(t('admin.table.product'))}</th>
              <th>${escapeHtml(t('admin.table.category'))}</th>
              <th>${escapeHtml(t('admin.table.price'))}</th>
              <th>${escapeHtml(t('admin.table.stock'))}</th>
              <th>${escapeHtml(t('admin.table.status'))}</th>
              <th>${escapeHtml(t('admin.table.actions'))}</th>
            </tr></thead>
            <tbody id="adminProductRows">${productRows()}</tbody>
          </table>
        </div>
      </div>`;

    const search = document.getElementById('adminProductSearch');
    if (search) {
      search.addEventListener('input', () => {
        state.productSearch = search.value;
        const tbody = document.getElementById('adminProductRows');
        if (tbody) {
          tbody.innerHTML = productRows();
          bindProductRows();
        }
      });
    }

    const addBtn = document.getElementById('adminAddProduct');
    if (addBtn) addBtn.addEventListener('click', () => openProductModal(null));

    bindProductRows();
  }

  function productFormHtml(product) {
    const p = product || {
      name: { fr: '', ar: '' },
      short: { fr: '', ar: '' },
      description: { fr: '', ar: '' },
      wood: { fr: '', ar: '' },
      price: '', oldPrice: '', category: '', dimensions: '', stock: 0, featured: false, image: ''
    };
    const catOptions = state.categories.map((cat) =>
      `<option value="${escapeHtml(cat.slug)}" ${p.category === cat.slug ? 'selected' : ''}>${escapeHtml(loc(cat.name || cat))}</option>`
    ).join('');
    const image = p.image || '/images/products/placeholder.svg';

    return `
      <div class="modal-head">
        <h2>${escapeHtml(t(product ? 'admin.modal.editProduct' : 'admin.modal.addProduct'))}</h2>
        <button class="modal-close" type="button" data-close-modal aria-label="${escapeHtml(t('common.close'))}">${icon('close')}</button>
      </div>
      <form class="admin-form" id="productForm" novalidate>
        <div class="field">
          <label for="pfNameFr">${escapeHtml(t('admin.form.nameFr'))} *</label>
          <input class="input" id="pfNameFr" name="nameFr" required minlength="2" value="${escapeHtml(p.name.fr)}">
        </div>
        <div class="field">
          <label for="pfNameAr">${escapeHtml(t('admin.form.nameAr'))}</label>
          <input class="input" id="pfNameAr" name="nameAr" value="${escapeHtml(p.name.ar)}" dir="rtl">
        </div>
        <div class="field">
          <label for="pfShortFr">${escapeHtml(t('admin.form.shortFr'))}</label>
          <input class="input" id="pfShortFr" name="shortFr" maxlength="160" value="${escapeHtml(p.short.fr)}">
        </div>
        <div class="field">
          <label for="pfShortAr">${escapeHtml(t('admin.form.shortAr'))}</label>
          <input class="input" id="pfShortAr" name="shortAr" maxlength="160" value="${escapeHtml(p.short.ar)}" dir="rtl">
        </div>
        <div class="field field--full">
          <label for="pfDescFr">${escapeHtml(t('admin.form.descFr'))}</label>
          <textarea class="textarea" id="pfDescFr" name="descriptionFr" rows="3">${escapeHtml(p.description.fr)}</textarea>
        </div>
        <div class="field field--full">
          <label for="pfDescAr">${escapeHtml(t('admin.form.descAr'))}</label>
          <textarea class="textarea" id="pfDescAr" name="descriptionAr" rows="3" dir="rtl">${escapeHtml(p.description.ar)}</textarea>
        </div>
        <div class="field">
          <label for="pfPrice">${escapeHtml(t('admin.form.price'))} *</label>
          <input class="input" id="pfPrice" name="price" type="number" min="1" step="0.5" required value="${escapeHtml(p.price)}">
        </div>
        <div class="field">
          <label for="pfOldPrice">${escapeHtml(t('admin.form.oldPrice'))}</label>
          <input class="input" id="pfOldPrice" name="oldPrice" type="number" min="0" step="0.5" value="${escapeHtml(p.oldPrice || '')}">
        </div>
        <div class="field">
          <label for="pfCategory">${escapeHtml(t('admin.form.category'))} *</label>
          <select class="select" id="pfCategory" name="category" required>
            <option value="">—</option>
            ${catOptions}
          </select>
        </div>
        <div class="field">
          <label for="pfStock">${escapeHtml(t('admin.form.stock'))}</label>
          <input class="input" id="pfStock" name="stock" type="number" min="0" step="1" value="${escapeHtml(p.stock)}">
        </div>
        <div class="field">
          <label for="pfWoodFr">${escapeHtml(t('admin.form.woodFr'))}</label>
          <input class="input" id="pfWoodFr" name="woodFr" value="${escapeHtml(p.wood.fr)}">
        </div>
        <div class="field">
          <label for="pfWoodAr">${escapeHtml(t('admin.form.woodAr'))}</label>
          <input class="input" id="pfWoodAr" name="woodAr" value="${escapeHtml(p.wood.ar)}" dir="rtl">
        </div>
        <div class="field field--full">
          <label for="pfDimensions">${escapeHtml(t('admin.form.dimensions'))}</label>
          <input class="input" id="pfDimensions" name="dimensions" value="${escapeHtml(p.dimensions)}">
        </div>
        <div class="field field--full">
          <label for="pfImageUrl">${escapeHtml(t('admin.form.image'))}</label>
          <div class="image-preview">
            <img id="pfImagePreview" src="${escapeHtml(image)}" alt="">
            <div style="display:grid;gap:.4rem;flex:1;min-width:0">
              <input class="input" id="pfImageUrl" name="image" placeholder="/images/products/…" value="${escapeHtml(p.image)}">
              <input class="file-input" id="pfImageFile" type="file" accept="image/jpeg,image/png,image/webp">
            </div>
          </div>
          <span class="hint">${escapeHtml(t('admin.form.imageHint'))}</span>
        </div>
        <div class="field field--check field--full">
          <input type="checkbox" id="pfFeatured" name="featured" ${p.featured ? 'checked' : ''}>
          <label for="pfFeatured">${escapeHtml(t('admin.form.featured'))}</label>
        </div>
        <div class="admin-form-actions">
          <button class="btn btn--ghost" type="button" data-close-modal>${escapeHtml(t('common.cancel'))}</button>
          <button class="btn btn--primary" type="submit">${escapeHtml(t('admin.form.save'))}</button>
        </div>
      </form>`;
  }

  function openProductModal(product) {
    openModal(productFormHtml(product));
    const form = document.getElementById('productForm');
    if (!form) return;
    const fileInput = document.getElementById('pfImageFile');
    const urlInput = document.getElementById('pfImageUrl');
    const preview = document.getElementById('pfImagePreview');

    function setPreview(src) {
      if (preview) preview.src = src || '/images/products/placeholder.svg';
    }
    if (fileInput) {
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        if (file) setPreview(URL.createObjectURL(file));
      });
    }
    if (urlInput) {
      urlInput.addEventListener('input', () => setPreview(urlInput.value.trim()));
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const submit = form.querySelector('button[type="submit"]');
      const old = submit.innerHTML;
      submit.disabled = true;
      submit.textContent = t('admin.saving');

      try {
        let image = urlInput ? urlInput.value.trim() : '';
        const file = fileInput && fileInput.files && fileInput.files[0];
        if (file) {
          const formData = new FormData();
          formData.append('image', file);
          const uploaded = await api('/api/upload', { method: 'POST', body: formData });
          image = uploaded.url;
        }

        const payload = {
          nameFr: form.nameFr.value.trim(),
          nameAr: form.nameAr.value.trim(),
          shortFr: form.shortFr.value.trim(),
          shortAr: form.shortAr.value.trim(),
          descriptionFr: form.descriptionFr.value.trim(),
          descriptionAr: form.descriptionAr.value.trim(),
          price: form.price.value,
          oldPrice: form.oldPrice.value,
          category: form.category.value,
          stock: form.stock.value,
          woodFr: form.woodFr.value.trim(),
          woodAr: form.woodAr.value.trim(),
          dimensions: form.dimensions.value.trim(),
          featured: form.featured.checked,
          image
        };

        if (product) {
          await api(`/api/admin/products/${product.id}`, { method: 'PUT', body: payload });
        } else {
          await api('/api/admin/products', { method: 'POST', body: payload });
        }
        closeModal();
        toast(t('admin.saved'));
        await loadView('products');
      } catch (err) {
        if (!(await handleError(err))) {
          submit.disabled = false;
          submit.innerHTML = old;
        }
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Commandes                                                          */
  /* ------------------------------------------------------------------ */

  function deliveryLabel(order) {
    if (order.deliveryMode === 'retrait') return t('admin.order.pickup');
    const zone = state.zones.find((z) => z.id === order.governorate);
    return `${t('admin.order.deliveryHome')}${zone ? ' · ' + loc(zone) : ''}`;
  }

  function orderStatusSelect(order, attr) {
    return `<select class="admin-select" ${attr}="${escapeHtml(order.id)}">
      ${ORDER_STATUSES.map((status) =>
        `<option value="${status}" ${order.status === status ? 'selected' : ''}>${escapeHtml(statusLabel(status))}</option>`
      ).join('')}
    </select>`;
  }

  function renderOrders() {
    const mount = contentEl();
    if (!mount) return;
    const rows = state.orders.length
      ? state.orders.map((order) => `
        <tr>
          <td><strong>${escapeHtml(order.number)}</strong></td>
          <td>${escapeHtml(order.customer && order.customer.name || '')}</td>
          <td>${escapeHtml(formatDate(order.createdAt))}</td>
          <td>${escapeHtml(formatPrice(order.total))}</td>
          <td>${orderStatusSelect(order, 'data-order-status')}</td>
          <td>
            <div class="actions">
              <button class="icon-action" type="button" data-order-view="${escapeHtml(order.id)}" aria-label="${escapeHtml(t('admin.view'))}">${icon('eye')}</button>
            </div>
          </td>
        </tr>`).join('')
      : emptyRow(6);

    mount.innerHTML = `
      <div class="admin-panel">
        <div class="admin-panel-head">
          <h2>${escapeHtml(t('admin.orders.title'))}</h2>
          <span class="muted">${state.orders.length}</span>
        </div>
        <div class="table-wrap">
          <table class="admin-table">
            <thead><tr>
              <th>${escapeHtml(t('admin.table.number'))}</th>
              <th>${escapeHtml(t('admin.table.client'))}</th>
              <th>${escapeHtml(t('admin.table.date'))}</th>
              <th>${escapeHtml(t('admin.table.total'))}</th>
              <th>${escapeHtml(t('admin.table.status'))}</th>
              <th></th>
            </tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;

    mount.querySelectorAll('[data-order-status]').forEach((select) => {
      select.addEventListener('change', async () => {
        const id = select.getAttribute('data-order-status');
        const order = state.orders.find((o) => o.id === id);
        try {
          const { order: updated } = await api(`/api/admin/orders/${id}`, {
            method: 'PATCH',
            body: { status: select.value }
          });
          if (order) order.status = updated.status;
          toast(t('admin.saved'));
          syncBadges();
        } catch (err) {
          handleError(err);
          if (order) select.value = order.status;
        }
      });
    });

    mount.querySelectorAll('[data-order-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const order = state.orders.find((o) => o.id === btn.getAttribute('data-order-view'));
        if (order) openOrderModal(order);
      });
    });
  }

  function openOrderModal(order) {
    const items = (order.items || []).map((item) => `
      <div class="detail-item">
        <img src="${escapeHtml(item.image || '/images/products/placeholder.svg')}" alt="" loading="lazy">
        <span class="nm">${escapeHtml(item.name)}</span>
        <span class="qty">× ${item.qty}</span>
        <strong>${escapeHtml(formatPrice(item.price * item.qty))}</strong>
      </div>`).join('');

    openModal(`
      <div class="modal-head">
        <h2>${escapeHtml(t('admin.order.title', { number: order.number }))}</h2>
        <button class="modal-close" type="button" data-close-modal aria-label="${escapeHtml(t('common.close'))}">${icon('close')}</button>
      </div>
      <div class="detail-grid">
        <div class="detail-block">
          <h4>${escapeHtml(t('admin.order.customer'))}</h4>
          <p><strong>${escapeHtml(order.customer.name)}</strong></p>
          <p>${escapeHtml(order.customer.phone)}${order.customer.email ? ' · ' + escapeHtml(order.customer.email) : ''}</p>
          ${order.customer.address ? `<p class="muted">${escapeHtml(order.customer.address)}</p>` : ''}
        </div>
        <div class="detail-block">
          <h4>${escapeHtml(t('admin.order.delivery'))}</h4>
          <p>${escapeHtml(deliveryLabel(order))}</p>
          <p class="muted">${escapeHtml(formatDate(order.createdAt))}</p>
          ${order.customer.note ? `<p><strong>${escapeHtml(t('admin.order.note'))} :</strong> ${escapeHtml(order.customer.note)}</p>` : ''}
        </div>
        <div class="detail-block">
          <h4>${escapeHtml(t('admin.order.items'))}</h4>
          <div class="detail-items">${items || escapeHtml(t('admin.noData'))}</div>
          <div class="detail-row" style="border-top:1px solid var(--line);margin-top:.5rem;padding-top:.5rem">
            <span>${escapeHtml(t('cart.subtotal'))}</span><span>${escapeHtml(formatPrice(order.subtotal))}</span>
          </div>
          <div class="detail-row">
            <span>${escapeHtml(t('cart.shipping'))}</span><span>${escapeHtml(order.shipping ? formatPrice(order.shipping) : t('cart.pickupFree'))}</span>
          </div>
          <div class="detail-row"><strong>${escapeHtml(t('cart.total'))}</strong><strong>${escapeHtml(formatPrice(order.total))}</strong></div>
        </div>
        <div class="detail-block">
          <h4>${escapeHtml(t('admin.order.status'))}</h4>
          ${orderStatusSelect(order, 'data-modal-order-status')}
        </div>
      </div>`);

    const select = document.querySelector('[data-modal-order-status]');
    if (select) {
      select.addEventListener('change', async () => {
        try {
          const { order: updated } = await api(`/api/admin/orders/${order.id}`, {
            method: 'PATCH',
            body: { status: select.value }
          });
          order.status = updated.status;
          toast(t('admin.saved'));
          closeModal();
          await loadView(state.view === 'dashboard' ? 'dashboard' : 'orders');
        } catch (err) {
          handleError(err);
        }
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Demandes sur mesure                                                */
  /* ------------------------------------------------------------------ */

  function renderRequests() {
    const mount = contentEl();
    if (!mount) return;
    const rows = state.requests.length
      ? state.requests.map((request) => `
        <tr>
          <td>${escapeHtml(formatDate(request.createdAt))}</td>
          <td>${escapeHtml(request.name || '')}</td>
          <td><strong>${escapeHtml(request.title)}</strong></td>
          <td>${request.budget ? escapeHtml(formatPrice(request.budget)) : '—'}</td>
          <td><span class="status-pill" data-status="${escapeHtml(request.status)}">${escapeHtml(statusLabel(request.status))}</span></td>
          <td>
            <div class="actions">
              <button class="icon-action" type="button" data-request-view="${escapeHtml(request.id)}" aria-label="${escapeHtml(t('admin.view'))}">${icon('eye')}</button>
            </div>
          </td>
        </tr>`).join('')
      : emptyRow(6);

    mount.innerHTML = `
      <div class="admin-panel">
        <div class="admin-panel-head">
          <h2>${escapeHtml(t('admin.requests.title'))}</h2>
          <span class="muted">${state.requests.length}</span>
        </div>
        <div class="table-wrap">
          <table class="admin-table">
            <thead><tr>
              <th>${escapeHtml(t('admin.table.date'))}</th>
              <th>${escapeHtml(t('admin.table.client'))}</th>
              <th>${escapeHtml(t('admin.request.title'))}</th>
              <th>${escapeHtml(t('admin.request.budget'))}</th>
              <th>${escapeHtml(t('admin.table.status'))}</th>
              <th></th>
            </tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;

    mount.querySelectorAll('[data-request-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const request = state.requests.find((r) => r.id === btn.getAttribute('data-request-view'));
        if (request) openRequestModal(request);
      });
    });
  }

  function openRequestModal(request) {
    const product = state.products.find((p) => p.slug === request.reference);
    const referenceLabel = product ? loc(product.name) : (request.reference || '—');

    openModal(`
      <div class="modal-head">
        <h2>${escapeHtml(request.title)}</h2>
        <button class="modal-close" type="button" data-close-modal aria-label="${escapeHtml(t('common.close'))}">${icon('close')}</button>
      </div>
      <form id="requestForm">
        <div class="detail-grid">
          <div class="detail-block">
            <h4>${escapeHtml(t('admin.table.client'))}</h4>
            <p><strong>${escapeHtml(request.name)}</strong></p>
            <p>${escapeHtml(request.phone || '')}${request.email ? ' · ' + escapeHtml(request.email) : ''}</p>
            <p class="muted">${escapeHtml(formatDate(request.createdAt))}</p>
          </div>
          <div class="detail-block">
            <h4>${escapeHtml(t('custom.form.dimensions'))}</h4>
            <p>${escapeHtml(request.dimensions || '—')}</p>
            <p><strong>${escapeHtml(t('admin.request.wood'))} :</strong> ${escapeHtml(request.wood || '—')}</p>
            <p><strong>${escapeHtml(t('admin.request.budget'))} :</strong> ${request.budget ? escapeHtml(formatPrice(request.budget)) : '—'}</p>
            <p><strong>${escapeHtml(t('admin.request.deadline'))} :</strong> ${request.deadline ? escapeHtml(formatDate(request.deadline)) : '—'}</p>
            <p><strong>${escapeHtml(t('admin.request.reference'))} :</strong> ${escapeHtml(referenceLabel)}</p>
          </div>
          <div class="detail-block">
            <h4>${escapeHtml(t('custom.form.description'))}</h4>
            <p>${escapeHtml(request.description)}</p>
            ${request.image ? `<img src="${escapeHtml(request.image)}" alt="" style="max-width:220px;border-radius:8px;margin-top:.6rem">` : ''}
          </div>
          <div class="detail-block">
            <h4>${escapeHtml(t('admin.request.reply'))}</h4>
            <textarea class="textarea" id="reqReply" rows="4" placeholder="${escapeHtml(t('admin.request.replyPlaceholder'))}">${escapeHtml(request.reply || '')}</textarea>
          </div>
          <div class="detail-block">
            <h4>${escapeHtml(t('admin.request.status'))}</h4>
            <select class="select" id="reqStatus">
              ${REQUEST_STATUSES.map((status) =>
                `<option value="${status}" ${request.status === status ? 'selected' : ''}>${escapeHtml(statusLabel(status))}</option>`
              ).join('')}
            </select>
          </div>
        </div>
        <div class="admin-form-actions">
          <button class="btn btn--ghost" type="button" data-close-modal>${escapeHtml(t('common.cancel'))}</button>
          <button class="btn btn--primary" type="submit">${escapeHtml(t('admin.request.save'))}</button>
        </div>
      </form>`);

    const form = document.getElementById('requestForm');
    if (!form) return;
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const submit = form.querySelector('button[type="submit"]');
      const old = submit.innerHTML;
      submit.disabled = true;
      submit.textContent = t('admin.saving');
      try {
        await api(`/api/admin/custom-requests/${request.id}`, {
          method: 'PATCH',
          body: {
            status: document.getElementById('reqStatus').value,
            reply: document.getElementById('reqReply').value
          }
        });
        closeModal();
        toast(t('admin.saved'));
        await loadView('requests');
      } catch (err) {
        if (!(await handleError(err))) {
          submit.disabled = false;
          submit.innerHTML = old;
        }
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Messages                                                           */
  /* ------------------------------------------------------------------ */

  function renderMessages() {
    const mount = contentEl();
    if (!mount) return;
    const rows = state.messages.length
      ? state.messages.map((message) => `
        <tr>
          <td>${escapeHtml(formatDate(message.createdAt))}</td>
          <td>
            <strong>${escapeHtml(message.name)}</strong><br>
            <span class="muted" style="font-size:.7rem">${escapeHtml(message.email)}</span>
          </td>
          <td>${escapeHtml(message.subject)}</td>
          <td><span class="status-pill" data-status="${escapeHtml(message.status)}">${escapeHtml(statusLabel(message.status))}</span></td>
          <td>
            <div class="actions">
              <button class="icon-action" type="button" data-message-view="${escapeHtml(message.id)}" aria-label="${escapeHtml(t('admin.view'))}">${icon('eye')}</button>
            </div>
          </td>
        </tr>`).join('')
      : emptyRow(5);

    mount.innerHTML = `
      <div class="admin-panel">
        <div class="admin-panel-head">
          <h2>${escapeHtml(t('admin.messages.title'))}</h2>
          <span class="muted">${state.messages.length}</span>
        </div>
        <div class="table-wrap">
          <table class="admin-table">
            <thead><tr>
              <th>${escapeHtml(t('admin.table.date'))}</th>
              <th>${escapeHtml(t('admin.table.name'))}</th>
              <th>${escapeHtml(t('admin.table.subject'))}</th>
              <th>${escapeHtml(t('admin.table.status'))}</th>
              <th></th>
            </tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;

    mount.querySelectorAll('[data-message-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const message = state.messages.find((m) => m.id === btn.getAttribute('data-message-view'));
        if (message) openMessageModal(message);
      });
    });
  }

  function openMessageModal(message) {
    const isNew = message.status === 'nouveau';
    openModal(`
      <div class="modal-head">
        <h2>${escapeHtml(message.subject)}</h2>
        <button class="modal-close" type="button" data-close-modal aria-label="${escapeHtml(t('common.close'))}">${icon('close')}</button>
      </div>
      <div class="detail-grid">
        <div class="detail-block">
          <h4>${escapeHtml(t('admin.table.name'))}</h4>
          <p><strong>${escapeHtml(message.name)}</strong></p>
          <p>${escapeHtml(message.email)}${message.phone ? ' · ' + escapeHtml(message.phone) : ''}</p>
          <p class="muted">${escapeHtml(formatDate(message.createdAt))}</p>
        </div>
        <div class="detail-block">
          <h4>${escapeHtml(t('admin.table.message'))}</h4>
          <p style="white-space:pre-line">${escapeHtml(message.message)}</p>
        </div>
      </div>
      <div class="admin-form-actions" style="border-top:1px solid var(--line);margin-top:1rem;padding-top:1rem">
        <button class="btn btn--ghost" type="button" data-close-modal>${escapeHtml(t('common.close'))}</button>
        <button class="btn btn--primary" type="button" id="messageToggle">${escapeHtml(isNew ? t('admin.message.markRead') : t('admin.message.markUnread'))}</button>
      </div>`);

    const toggle = document.getElementById('messageToggle');
    if (toggle) {
      toggle.addEventListener('click', async () => {
        toggle.disabled = true;
        try {
          await api(`/api/admin/messages/${message.id}`, {
            method: 'PATCH',
            body: { status: isNew ? 'traite' : 'nouveau' }
          });
          closeModal();
          toast(t('admin.saved'));
          await loadView('messages');
        } catch (err) {
          toggle.disabled = false;
          handleError(err);
        }
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Clients                                                            */
  /* ------------------------------------------------------------------ */

  function renderClients() {
    const mount = contentEl();
    if (!mount) return;
    const rows = state.users.length
      ? state.users.map((user) => `
        <tr>
          <td><strong>${escapeHtml(user.name)}</strong></td>
          <td>${escapeHtml(user.email || '—')}</td>
          <td>${escapeHtml(user.phone || '—')}</td>
          <td><span class="badge ${user.role === 'admin' ? 'badge--gold' : 'badge--ok'}">${escapeHtml(user.role)}</span></td>
          <td>${user.orders}</td>
          <td>${user.requests}</td>
          <td>${escapeHtml(formatDate(user.createdAt))}</td>
        </tr>`).join('')
      : emptyRow(7);

    mount.innerHTML = `
      <div class="admin-panel">
        <div class="admin-panel-head">
          <h2>${escapeHtml(t('admin.clients.title'))}</h2>
          <span class="muted">${state.users.length}</span>
        </div>
        <div class="table-wrap">
          <table class="admin-table">
            <thead><tr>
              <th>${escapeHtml(t('admin.table.name'))}</th>
              <th>${escapeHtml(t('admin.table.email'))}</th>
              <th>${escapeHtml(t('admin.table.phone'))}</th>
              <th>${escapeHtml(t('admin.table.role'))}</th>
              <th>${escapeHtml(t('admin.table.orders'))}</th>
              <th>${escapeHtml(t('admin.table.requests'))}</th>
              <th>${escapeHtml(t('admin.table.joined'))}</th>
            </tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------------ */
  /* Démarrage                                                          */
  /* ------------------------------------------------------------------ */

  async function boot() {
    if (!state.me) {
      renderAccess();
      return;
    }
    state.booted = true;
    renderShell();
    await loadView(state.view);
  }

  async function init() {
    if (!root()) return;
    try {
      const { user } = await api('/api/auth/me');
      if (!user || user.role !== 'admin') {
        renderAccess(user ? t('admin.accessText') : '');
        return;
      }
      state.me = user;
      await boot();
    } catch (_) {
      renderAccess();
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  document.addEventListener('langchange', () => {
    if (!state.me) {
      renderAccess();
      return;
    }
    renderShell();
    loadView(state.view);
  });
})();
