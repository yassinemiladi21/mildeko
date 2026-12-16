/* MILDEKO — fiche produit */
(function () {
  'use strict';

  const { api, t, loc, escapeHtml, formatPrice, icon } = window.MILDEKO;

  let current = null;
  let related = [];
  let categories = [];
  let qty = 1;

  function stars(rating) {
    const full = '★★★★★';
    return `<span class="stars" aria-hidden="true">${full}</span><span>${Number(rating || 5).toFixed(1)} · ${t('product.reviews', { n: 0 }).replace('0', '')}</span>`;
  }

  function categoryLabel(product) {
    const cat = categories.find((c) => c.slug === product.category);
    return cat ? loc(cat.name || cat) : loc(product.wood);
  }

  function render() {
    const mount = document.getElementById('productDetail');
    if (!mount) return;

    if (!current) {
      mount.innerHTML = `
        <div class="product-missing">
          ${icon('box')}
          <h1>${escapeHtml(t('product.notFound'))}</h1>
          <p>${escapeHtml(t('product.notFound.text'))}</p>
          <a class="btn btn--primary" href="/articles">${escapeHtml(t('product.breadcrumb.shop'))}</a>
        </div>`;
      return;
    }

    const product = current;
    const name = loc(product.name);
    const description = loc(product.description);
    const short = loc(product.short);
    const stock = product.stock;
    const stockClass = stock === 0 ? 'is-out' : (stock <= 4 ? 'is-low' : '');
    const stockText = stock === 0
      ? t('common.outOfStock')
      : (stock <= 4 ? t('product.stockLeft', { n: stock }) : t('common.inStock'));
    const reviewsText = t('product.reviews', { n: product.reviews || 0 });

    document.getElementById('breadcrumbName').textContent = name;
    document.title = `${name} — MILDEKO`;

    mount.innerHTML = `
      <div class="product-detail">
        <div class="product-gallery">
          ${product.featured ? `<span class="badge badge--gold product-gallery-badge">${escapeHtml(t('common.bestseller'))}</span>` : ''}
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(name)}">
        </div>

        <div class="product-panel">
          <p class="product-cat">${escapeHtml(categoryLabel(product))}</p>
          <h1>${escapeHtml(name)}</h1>
          <div class="product-rating">
            <span class="stars" aria-hidden="true">★★★★★</span>
            <span>${Number(product.rating || 5).toFixed(1)} · ${escapeHtml(reviewsText)}</span>
          </div>
          <div class="product-price-row">
            <span class="product-price-lg">${formatPrice(product.price)}</span>
            ${product.oldPrice ? `<span class="product-old-price">${formatPrice(product.oldPrice)}</span>` : ''}
          </div>
          <div class="stock-line ${stockClass}">
            <span class="dot"></span><span>${escapeHtml(stockText)}</span>
          </div>
          <p class="product-desc">${escapeHtml(description || short)}</p>

          <dl class="product-meta">
            <div><dt>${escapeHtml(t('product.wood'))}</dt><dd>${escapeHtml(loc(product.wood))}</dd></div>
            <div><dt>${escapeHtml(t('product.dimensions'))}</dt><dd>${escapeHtml(product.dimensions)}</dd></div>
            <div><dt>${escapeHtml(t('product.ref'))}</dt><dd>MLK-${escapeHtml(product.slug.slice(-4).toUpperCase())}</dd></div>
          </dl>

          <div class="product-buy">
            <div class="qty-control">
              <button type="button" id="qtyMinus" aria-label="Retirer un">${icon('minus')}</button>
              <input type="number" id="qtyInput" value="1" min="1" max="${Math.max(1, stock)}" inputmode="numeric" aria-label="${escapeHtml(t('common.quantity'))}">
              <button type="button" id="qtyPlus" aria-label="Ajouter un">${icon('plus')}</button>
            </div>
            <button class="btn btn--primary btn--buy" type="button" id="addToCart" ${stock === 0 ? 'disabled' : ''}>
              ${icon('cart')}
              <span>${escapeHtml(stock === 0 ? t('common.outOfStock') : t('product.addToCart'))}</span>
            </button>
          </div>

          <a class="product-custom-link" href="/sur-mesure?ref=${encodeURIComponent(product.slug)}">
            ${icon('ruler')}
            <span>${escapeHtml(t('product.customLink'))}</span>
          </a>

          <div class="accordion">
            <details open>
              <summary>${escapeHtml(t('product.delivery.title'))} ${icon('chevron')}</summary>
              <div class="accordion-body">${escapeHtml(t('product.delivery.text'))}</div>
            </details>
            <details>
              <summary>${escapeHtml(t('product.care.title'))} ${icon('chevron')}</summary>
              <div class="accordion-body">${escapeHtml(t('product.care.text'))}</div>
            </details>
          </div>
        </div>
      </div>`;

    const input = document.getElementById('qtyInput');
    const addBtn = document.getElementById('addToCart');
    qty = 1;

    function setQty(next) {
      qty = Math.max(1, Math.min(Math.max(1, stock), next));
      if (input) input.value = String(qty);
    }

    document.getElementById('qtyMinus').addEventListener('click', () => setQty(qty - 1));
    document.getElementById('qtyPlus').addEventListener('click', () => setQty(qty + 1));
    if (input) {
      input.addEventListener('change', () => setQty(parseInt(input.value, 10) || 1));
    }
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        window.MILDEKO.Cart.add(product, qty);
        window.MILDEKO.toast(t('common.added'));
      });
    }
  }

  function renderRelated() {
    const section = document.getElementById('relatedSection');
    const grid = document.getElementById('relatedGrid');
    if (!section || !grid) return;
    if (!related.length) {
      section.classList.add('hidden');
      return;
    }
    section.classList.remove('hidden');
    const enriched = related.map((product) => {
      const cat = categories.find((c) => c.slug === product.category);
      return Object.assign({}, product, { categoryLabel: cat ? (cat.name || cat) : null });
    });
    grid.innerHTML = enriched.map((product) => window.MILDEKO.productCard(product)).join('');
    window.MILDEKO.bindAddToCart(grid, enriched);
    window.MILDEKO.reveal(grid);
  }

  async function load() {
    const slug = new URLSearchParams(window.location.search).get('slug');
    const mount = document.getElementById('productDetail');
    if (!mount) return;
    if (!slug) {
      current = null;
      render();
      return;
    }

    try {
      const [productRes, catRes] = await Promise.all([
        api(`/api/products/${encodeURIComponent(slug)}`),
        api('/api/categories').catch(() => ({ categories: [] }))
      ]);
      current = productRes.product;
      categories = catRes.categories || [];
      render();

      const all = await api(`/api/products?category=${encodeURIComponent(current.category)}`);
      related = all.products.filter((p) => p.slug !== current.slug).slice(0, 4);
      if (related.length < 4) {
        const fallback = await api('/api/products?sort=popular');
        for (const product of fallback.products) {
          if (related.length >= 4) break;
          if (product.slug !== current.slug && !related.some((r) => r.slug === product.slug)) related.push(product);
        }
      }
      renderRelated();
    } catch (_) {
      current = null;
      render();
      document.getElementById('breadcrumbName').textContent = '';
    }
  }

  document.addEventListener('DOMContentLoaded', load);
  document.addEventListener('langchange', () => {
    render();
    renderRelated();
  });
})();
