/* MILDEKO — éléments communs : header, footer, auth, panier, toasts */
(function () {
  'use strict';

  const { t, loc, formatPrice, formatDate } = window.MILDEKO;

  const ICONS = {
    cart: '<path d="M6 8h12l-1.2 12.2a1 1 0 0 1-1 .8H8.2a1 1 0 0 1-1-.8L6 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
    user: '<circle cx="12" cy="8" r="3.4"/><path d="M4.8 20c.7-3.4 3.5-5.4 7.2-5.4s6.5 2 7.2 5.4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    arrowLeft: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
    phone: '<path d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2Z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6 8.5-6"/>',
    pin: '<path d="M12 21s7-5.3 7-11a7 7 0 1 0-14 0c0 5.7 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.4l3.4 2"/>',
    instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".9" fill="currentColor" stroke="none"/>',
    facebook: '<path d="M14 8.5h3V5h-3a4 4 0 0 0-4 4v2H7v3.5h3V21h3.5v-6.5H16l.5-3.5h-3V9a1 1 0 0 1 1-1Z"/>',
    whatsapp: '<path d="M20 11.7a8 8 0 0 1-11.8 7L4 20l1.4-4A8 8 0 1 1 20 11.7Z"/><path d="M8.8 8.4c.3-.2.8 0 1 .4l.6 1.2c.1.3 0 .6-.2.8l-.6.5c.5 1.1 1.4 2 2.5 2.5l.5-.6c.2-.2.5-.3.8-.2l1.2.6c.4.2.6.7.4 1-.6 1.2-2 1.4-3.1 1a8 8 0 0 1-4.6-4.6c-.4-1.1-.2-2.5 1-3.1Z"/>',
    star: '<path fill="currentColor" stroke="none" d="M12 3.6l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8L12 3.6Z"/>',
    check: '<path d="M5 12.5l4.3 4.3L19 7"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M7 7l.8 13h8.4L17 7M10 11v5.5M14 11v5.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.2"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.2"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.2"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.2"/>',
    box: '<path d="m12 3 8 4.2v9.6L12 21l-8-4.2V7.2L12 3Z"/><path d="m4 7 8 4.4L20 7M12 11.4V21"/>',
    receipt: '<path d="M6 3.5h12V21l-3-2-3 2-3-2-3 2V3.5Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    pen: '<path d="M15.5 4.5l4 4L8 20H4v-4L15.5 4.5Z"/><path d="m13 7 4 4"/>',
    message: '<path d="M4 5.5h16v11H9l-5 4v-15Z"/><path d="M8 9.5h8M8 12.5h5"/>',
    users: '<circle cx="9" cy="9" r="3"/><path d="M3.5 20c.4-3 2.6-4.8 5.5-4.8s5.1 1.8 5.5 4.8"/><path d="M15.5 6.5a3 3 0 0 1 0 5.6M17 15.4c2 .4 3.3 2 3.6 4.6"/>',
    logout: '<path d="M14 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h9"/>',
    eye: '<path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>',
    upload: '<path d="M12 16V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 16v3.5h16V16"/>',
    ruler: '<path d="M3 15.5 15.5 3 21 8.5 8.5 21 3 15.5Z"/><path d="m7 11 2 2M10 8l2 2M13 5l2 2"/>',
    leaf: '<path d="M5 19c0-8 5-13 14-14 .5 9-4.5 14-11 14"/><path d="M5 19c2-5 5-7 9-9"/>',
    truck: '<path d="M3 6.5h11v10H3zM14 10h4l3 3v3.5h-7z"/><circle cx="7" cy="18" r="1.8"/><circle cx="17.5" cy="18" r="1.8"/>',
    shield: '<path d="M12 3 20 6v6c0 4.5-3.2 7.6-8 9-4.8-1.4-8-4.5-8-9V6l8-3Z"/><path d="m8.5 12 2.4 2.4 4.6-4.8"/>',
    quote: '<path d="M9 6H5.5A1.5 1.5 0 0 0 4 7.5V12h5V6ZM19 6h-3.5A1.5 1.5 0 0 0 14 7.5V12h5V6Z" fill="currentColor" stroke="none"/><path d="M4 12c0 3 1.6 5 4 6M14 12c0 3 1.6 5 4 6" opacity=".5"/>'
  };

  function icon(name) {
    const body = ICONS[name] || '';
    return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function initials(name) {
    return String(name || '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }

  async function api(path, options) {
    const opts = Object.assign({}, options);
    opts.headers = Object.assign({}, opts.headers);
    if (opts.body && !(opts.body instanceof FormData)) {
      opts.headers['Content-Type'] = 'application/json';
      if (typeof opts.body !== 'string') opts.body = JSON.stringify(opts.body);
    }
    const res = await fetch(path, opts);
    let data = {};
    try {
      data = await res.json();
    } catch (_) {
      data = {};
    }
    if (!res.ok) {
      const error = new Error(data.error || t('common.error'));
      error.status = res.status;
      error.data = data;
      throw error;
    }
    return data;
  }

  function toast(message, type) {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      container.setAttribute('role', 'status');
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    const el = document.createElement('div');
    el.className = `toast toast--${type || 'success'}`;
    el.innerHTML = `${icon(type === 'error' ? 'close' : 'check')}<span>${escapeHtml(message)}</span>`;
    container.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-visible'));
    setTimeout(() => {
      el.classList.remove('is-visible');
      setTimeout(() => el.remove(), 350);
    }, 3600);
  }

  const LOGO = `
    <span class="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 48 48" fill="none">
        <circle cx="24" cy="24" r="21.5" stroke="currentColor" stroke-width="1.1" opacity=".55"/>
        <circle cx="24" cy="24" r="16" stroke="currentColor" stroke-width="1.3"/>
        <circle cx="24" cy="24" r="10.5" stroke="currentColor" stroke-width="1.1" opacity=".65"/>
        <path d="M24 2.5v43M13 9.5c7 4 7 25 0 29M35 9.5c-7 4-7 25 0 29" stroke="currentColor" stroke-width="1" opacity=".4"/>
        <circle cx="24" cy="24" r="2" fill="currentColor"/>
      </svg>
    </span>
    <span class="brand-word">MILDEKO<span class="brand-sub">ATELIER BOIS</span></span>`;

  function navLink(href, key, activeWhen) {
    const path = window.location.pathname.replace(/\/index\.html$/, '/');
    const active = activeWhen(path);
    return `<a href="${href}" class="nav-link${active ? ' is-active' : ''}" data-i18n="${key}">${t(key)}</a>`;
  }

  function isPath(prefix) {
    return (path) => path === prefix || path === `${prefix}/` || path.startsWith(`${prefix}/`) || (prefix === '/articles' && path.startsWith('/article/'));
  }

  let mePromise = null;

  function getMe(force) {
    if (!mePromise || force) {
      mePromise = api('/api/auth/me')
        .then((data) => data.user)
        .catch(() => null);
    }
    return mePromise;
  }

  async function logout() {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch (_) {
      /* ignore */
    }
    mePromise = null;
    window.location.href = '/';
  }

  function renderHeader() {
    const mount = document.getElementById('site-header');
    if (!mount) return;

    mount.innerHTML = `
      <header class="site-header" id="siteHeader">
        <div class="container header-inner">
          <a class="brand" href="/" aria-label="MILDEKO — Accueil">${LOGO}</a>
          <nav class="main-nav" aria-label="Navigation principale">
            ${navLink('/', 'nav.home', isPath('/'))}
            ${navLink('/services', 'nav.services', isPath('/services'))}
            ${navLink('/articles', 'nav.shop', isPath('/articles'))}
            ${navLink('/sur-mesure', 'nav.custom', isPath('/sur-mesure'))}
            ${navLink('/contact', 'nav.contact', isPath('/contact'))}
          </nav>
          <div class="header-actions">
            <button class="lang-switch" id="langToggle" type="button" data-i18n-aria="common.language">
              ${window.MILDEKO.getLang() === 'ar' ? 'FR' : 'العربية'}
            </button>
            <a class="header-icon" id="accountLink" href="/connexion?next=/compte" data-i18n-aria="common.account" aria-label="${t('common.account')}">${icon('user')}</a>
            <a class="header-icon cart-icon" id="cartLink" href="/panier" data-i18n-aria="common.cart" aria-label="${t('common.cart')}">
              ${icon('cart')}<span class="cart-count" data-cart-count>0</span>
            </a>
            <button class="header-icon nav-toggle" id="navToggle" type="button" aria-expanded="false" aria-controls="mobileNav" data-i18n-aria="common.menu">${icon('menu')}</button>
          </div>
        </div>
        <div class="mobile-nav" id="mobileNav" hidden>
          <nav aria-label="Menu mobile">
            ${navLink('/', 'nav.home', isPath('/'))}
            ${navLink('/services', 'nav.services', isPath('/services'))}
            ${navLink('/articles', 'nav.shop', isPath('/articles'))}
            ${navLink('/sur-mesure', 'nav.custom', isPath('/sur-mesure'))}
            ${navLink('/contact', 'nav.contact', isPath('/contact'))}
            <a href="/compte" class="mobile-account" data-i18n="common.account">${t('common.account')}</a>
          </nav>
        </div>
      </header>`;

    const langToggle = document.getElementById('langToggle');
    langToggle.addEventListener('click', () => {
      window.MILDEKO.setLang(window.MILDEKO.getLang() === 'fr' ? 'ar' : 'fr');
      langToggle.textContent = window.MILDEKO.getLang() === 'ar' ? 'FR' : 'العربية';
      refreshAccountUI();
      updateCartBadge();
    });

    const navToggle = document.getElementById('navToggle');
    const mobileNav = document.getElementById('mobileNav');
    navToggle.addEventListener('click', () => {
      const open = mobileNav.hasAttribute('hidden');
      if (open) {
        mobileNav.removeAttribute('hidden');
        requestAnimationFrame(() => mobileNav.classList.add('is-open'));
      } else {
        mobileNav.classList.remove('is-open');
        setTimeout(() => mobileNav.setAttribute('hidden', ''), 250);
      }
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.innerHTML = open ? icon('close') : icon('menu');
      document.body.classList.toggle('nav-open', open);
    });
    mobileNav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => {
      mobileNav.classList.remove('is-open');
      mobileNav.setAttribute('hidden', '');
      navToggle.innerHTML = icon('menu');
      document.body.classList.remove('nav-open');
    }));

    window.addEventListener('scroll', () => {
      document.getElementById('siteHeader').classList.toggle('is-scrolled', window.scrollY > 12);
    }, { passive: true });
  }

  function refreshAccountUI() {
    const accountLink = document.getElementById('accountLink');
    if (!accountLink) return;
    getMe().then((user) => {
      if (user) {
        accountLink.href = '/compte';
        accountLink.classList.add('is-authed');
        accountLink.innerHTML = `<span class="avatar-mini">${escapeHtml(initials(user.name))}</span>`;
        accountLink.setAttribute('aria-label', `${user.name} — ${t('common.account')}`);
        accountLink.title = user.name;
        if (user.role === 'admin' && !document.getElementById('adminLink')) {
          const adminLink = document.createElement('a');
          adminLink.id = 'adminLink';
          adminLink.className = 'header-icon admin-link';
          adminLink.href = '/admin';
          adminLink.title = t('nav.admin');
          adminLink.setAttribute('aria-label', t('nav.admin'));
          adminLink.innerHTML = icon('grid');
          accountLink.parentNode.insertBefore(adminLink, accountLink);
        }
      } else {
        accountLink.href = `/connexion?next=${encodeURIComponent(window.location.pathname)}`;
        accountLink.classList.remove('is-authed');
        accountLink.innerHTML = icon('user');
        accountLink.removeAttribute('title');
      }
    });
  }

  function updateCartBadge() {
    const count = window.MILDEKO.Cart.count();
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = String(count);
      el.classList.toggle('is-empty', count === 0);
    });
  }

  async function renderFooter() {
    const mount = document.getElementById('site-footer');
    if (!mount) return;

    mount.innerHTML = `
      <footer class="site-footer">
        <div class="container footer-grid">
          <div class="footer-brand">
            <a class="brand brand--footer" href="/">${LOGO}</a>
            <p class="footer-about" data-i18n="footer.about"></p>
            <div class="footer-social">
              <a href="https://instagram.com/mildeko" target="_blank" rel="noopener" aria-label="Instagram">${icon('instagram')}</a>
              <a href="https://facebook.com/mildeko" target="_blank" rel="noopener" aria-label="Facebook">${icon('facebook')}</a>
              <a href="https://wa.me/21622000000" target="_blank" rel="noopener" aria-label="WhatsApp">${icon('whatsapp')}</a>
            </div>
          </div>
          <div class="footer-col">
            <h3 data-i18n="footer.nav"></h3>
            <a href="/" data-i18n="nav.home"></a>
            <a href="/articles" data-i18n="nav.shop"></a>
            <a href="/sur-mesure" data-i18n="nav.custom"></a>
            <a href="/services" data-i18n="nav.services"></a>
            <a href="/contact" data-i18n="nav.contact"></a>
          </div>
          <div class="footer-col">
            <h3 data-i18n="footer.services"></h3>
            <a href="/services" data-i18n="services.s1t"></a>
            <a href="/services" data-i18n="services.s2t"></a>
            <a href="/services" data-i18n="services.s3t"></a>
            <a href="/services" data-i18n="services.s4t"></a>
            <a href="/compte" data-i18n="common.account"></a>
          </div>
          <div class="footer-col footer-contact">
            <h3 data-i18n="footer.contact"></h3>
            <p class="footer-line">${icon('pin')}<span data-site-address>La Marsa, Tunis</span></p>
            <p class="footer-line">${icon('phone')}<a data-site-phone href="tel:+21622000000">+216 22 000 000</a></p>
            <p class="footer-line">${icon('mail')}<a data-site-email href="mailto:contact@mildeko.tn">contact@mildeko.tn</a></p>
            <p class="footer-line">${icon('clock')}<span data-site-hours></span></p>
          </div>
        </div>
        <div class="container footer-bottom">
          <p data-footer-rights></p>
          <p class="footer-made" data-i18n="footer.made"></p>
          <p class="footer-delivery" data-i18n="footer.delivery"></p>
        </div>
      </footer>`;

    window.MILDEKO.applyTranslations(mount);
    document.querySelector('[data-footer-rights]').textContent = t('footer.rights', { year: new Date().getFullYear() });

    try {
      const { settings } = await api('/api/settings');
      const address = loc(settings.address);
      const hours = loc(settings.hours);
      document.querySelectorAll('[data-site-address]').forEach((el) => { el.textContent = address; });
      document.querySelectorAll('[data-site-phone]').forEach((el) => {
        el.textContent = settings.phone;
        el.href = `tel:${settings.phone.replace(/\s/g, '')}`;
      });
      document.querySelectorAll('[data-site-email]').forEach((el) => {
        el.textContent = settings.email;
        el.href = `mailto:${settings.email}`;
      });
      document.querySelectorAll('[data-site-hours]').forEach((el) => { el.textContent = hours; });
      document.querySelectorAll('[data-wa]').forEach((el) => {
        el.href = `https://wa.me/${settings.whatsapp.replace(/[^\d]/g, '')}`;
      });
    } catch (_) {
      /* valeurs par défaut conservées */
    }
  }

  function initReveal(root) {
    const scope = root || document;
    const items = scope.querySelectorAll('[data-reveal]:not(.is-observed)');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    items.forEach((el) => {
      el.classList.add('is-observed');
      observer.observe(el);
    });
  }

  function productCard(product) {
    const name = escapeHtml(loc(product.name));
    const short = escapeHtml(loc(product.short));
    const stockBadge = product.stock === 0
      ? `<span class="badge badge--muted" data-i18n="common.outOfStock">${t('common.outOfStock')}</span>`
      : (product.stock <= 4
        ? `<span class="badge badge--warm" data-i18n="common.lowStock">${t('common.lowStock')}</span>`
        : '');
    const featured = product.featured
      ? `<span class="badge badge--gold" data-i18n="common.bestseller">${t('common.bestseller')}</span>`
      : '';
    return `
      <article class="product-card" data-reveal>
        <a class="product-media" href="/article?slug=${encodeURIComponent(product.slug)}" aria-label="${name}">
          <img src="${escapeHtml(product.image)}" alt="${name}" loading="lazy">
          <span class="product-badges">${featured}${stockBadge}</span>
          <span class="product-quick">${t('common.discover')} ${icon('arrow')}</span>
        </a>
        <div class="product-body">
          <p class="product-cat">${escapeHtml(loc(product.categoryLabel || product.wood))}</p>
          <h3 class="product-title"><a href="/article?slug=${encodeURIComponent(product.slug)}">${name}</a></h3>
          <p class="product-short">${short}</p>
          <div class="product-foot">
            <span class="product-price">${formatPrice(product.price)}</span>
            <button class="btn btn--icon btn--add" type="button" data-add-to-cart="${escapeHtml(product.slug)}" data-i18n-aria="common.addToCart" aria-label="${t('common.addToCart')}" ${product.stock === 0 ? 'disabled' : ''}>${icon('cart')}</button>
          </div>
        </div>
      </article>`;
  }

  function bindAddToCart(root, products) {
    const scope = root || document;
    scope.querySelectorAll('[data-add-to-cart]').forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', () => {
        const slug = btn.getAttribute('data-add-to-cart');
        const product = (products || []).find((p) => p.slug === slug);
        if (!product) return;
        window.MILDEKO.Cart.add(product, 1);
        toast(t('common.added'));
      });
    });
  }

  document.addEventListener('cart:change', updateCartBadge);

  document.addEventListener('DOMContentLoaded', () => {
    document.body.classList.toggle('lang-ar', window.MILDEKO.getLang() === 'ar');
    renderHeader();
    renderFooter();
    refreshAccountUI();
    updateCartBadge();
    window.MILDEKO.applyTranslations();
    initReveal();
  });

  document.addEventListener('langchange', () => {
    window.MILDEKO.applyTranslations();
    const langToggle = document.getElementById('langToggle');
    if (langToggle) langToggle.textContent = window.MILDEKO.getLang() === 'ar' ? 'FR' : 'العربية';
    refreshAccountUI();
  });

  window.MILDEKO.icon = icon;
  window.MILDEKO.escapeHtml = escapeHtml;
  window.MILDEKO.initials = initials;
  window.MILDEKO.api = api;
  window.MILDEKO.toast = toast;
  window.MILDEKO.getMe = getMe;
  window.MILDEKO.logout = logout;
  window.MILDEKO.reveal = initReveal;
  window.MILDEKO.productCard = productCard;
  window.MILDEKO.bindAddToCart = bindAddToCart;
  window.MILDEKO.updateCartBadge = updateCartBadge;
})();
