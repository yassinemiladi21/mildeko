/* MILDEKO — accueil : sélection de produits */
(function () {
  'use strict';

  const { api, productCard, escapeHtml, t } = window.MILDEKO;
  let cache = [];

  function render() {
    const grid = document.getElementById('featuredGrid');
    if (!grid) return;
    if (!cache.length) {
      grid.innerHTML = `<p class="muted">${escapeHtml(t('common.error'))}</p>`;
      return;
    }
    grid.innerHTML = cache.map((product) => productCard(product)).join('');
    window.MILDEKO.bindAddToCart(grid, cache);
    window.MILDEKO.reveal(grid);
  }

  async function load() {
    const grid = document.getElementById('featuredGrid');
    if (!grid) return;
    try {
      const { products } = await api('/api/products?sort=popular');
      const featured = products.filter((p) => p.featured);
      const others = products.filter((p) => !p.featured);
      cache = featured.concat(others).slice(0, 4);
      render();
    } catch (_) {
      grid.innerHTML = `<p class="muted">${escapeHtml(t('common.error'))}</p>`;
    }
  }

  document.addEventListener('DOMContentLoaded', load);
  document.addEventListener('langchange', render);
})();
