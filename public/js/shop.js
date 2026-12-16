/* MILDEKO — catalogue d'articles */
(function () {
  'use strict';

  const { api, t, loc, escapeHtml, productCard } = window.MILDEKO;

  const state = { category: '', q: '', sort: 'new' };
  let categories = [];
  let products = [];
  let loaded = false;

  const els = {};

  function enrich(list) {
    return list.map((product) => {
      const cat = categories.find((c) => c.slug === product.category);
      return Object.assign({}, product, { categoryLabel: cat ? (cat.name || cat) : null });
    });
  }

  function renderChips() {
    const mount = els.chips;
    if (!mount) return;
    const usable = categories.filter((c) => c.slug !== 'sur-mesure');
    const all = `<button class="chip${state.category === '' ? ' is-active' : ''}" type="button" data-cat="">${escapeHtml(t('shop.filters.all'))}</button>`;
    mount.innerHTML = all + usable.map((cat) => `
      <button class="chip${state.category === cat.slug ? ' is-active' : ''}" type="button" data-cat="${escapeHtml(cat.slug)}">${escapeHtml(loc(cat.name || cat))}</button>
    `).join('');

    mount.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.category = btn.getAttribute('data-cat');
        const url = new URL(window.location.href);
        if (state.category) url.searchParams.set('cat', state.category);
        else url.searchParams.delete('cat');
        history.replaceState({}, '', url);
        renderChips();
        loadProducts();
      });
    });
  }

  function renderProducts() {
    const grid = els.grid;
    if (!grid) return;
    const list = enrich(products);
    if (!list.length) {
      grid.innerHTML = '';
      els.empty.classList.remove('hidden');
      els.count.textContent = '';
      return;
    }
    els.empty.classList.add('hidden');
    els.count.textContent = t('shop.results', { n: list.length });
    grid.innerHTML = list.map((product) => productCard(product)).join('');
    window.MILDEKO.bindAddToCart(grid, list);
    window.MILDEKO.reveal(grid);
  }

  async function loadProducts() {
    if (!els.grid) return;
    if (!loaded) els.grid.innerHTML = `<p class="muted">${escapeHtml(t('common.loading'))}</p>`;
    try {
      const params = new URLSearchParams();
      if (state.category) params.set('category', state.category);
      if (state.q) params.set('q', state.q);
      if (state.sort) params.set('sort', state.sort);
      const data = await api(`/api/products?${params.toString()}`);
      products = data.products;
      loaded = true;
      renderProducts();
    } catch (_) {
      els.grid.innerHTML = `<p class="muted">${escapeHtml(t('common.error'))}</p>`;
    }
  }

  async function init() {
    els.chips = document.getElementById('categoryChips');
    els.grid = document.getElementById('productsGrid');
    els.count = document.getElementById('shopCount');
    els.empty = document.getElementById('shopEmpty');
    if (!els.grid) return;

    const initialCat = new URLSearchParams(window.location.search).get('cat');
    if (initialCat) state.category = initialCat;

    const search = document.getElementById('shopSearch');
    const sort = document.getElementById('sortSelect');
    if (sort) {
      sort.value = state.sort;
      sort.addEventListener('change', () => {
        state.sort = sort.value;
        loadProducts();
      });
    }
    if (search) {
      let timer = null;
      search.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          state.q = search.value.trim();
          loadProducts();
        }, 260);
      });
    }
    const reset = document.getElementById('resetFilters');
    if (reset) {
      reset.addEventListener('click', () => {
        state.category = '';
        state.q = '';
        state.sort = 'new';
        if (search) search.value = '';
        if (sort) sort.value = 'new';
        renderChips();
        const url = new URL(window.location.href);
        url.searchParams.delete('cat');
        history.replaceState({}, '', url);
        loadProducts();
      });
    }

    try {
      const data = await api('/api/categories');
      categories = data.categories || [];
      renderChips();
    } catch (_) {
      categories = [];
    }
    await loadProducts();
  }

  document.addEventListener('DOMContentLoaded', init);
  document.addEventListener('langchange', () => {
    renderChips();
    renderProducts();
  });
})();
