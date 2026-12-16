/* MILDEKO — panier local (le serveur recalcule toujours les prix à la commande) */
(function () {
  'use strict';

  const KEY = 'mildeko_cart_v1';

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      const items = raw ? JSON.parse(raw) : [];
      return Array.isArray(items) ? items.filter((i) => i && i.slug && i.price >= 0) : [];
    } catch (_) {
      return [];
    }
  }

  function write(items) {
    localStorage.setItem(KEY, JSON.stringify(items));
    document.dispatchEvent(new CustomEvent('cart:change', { detail: { items } }));
  }

  function add(product, qty) {
    const items = read();
    const quantity = Math.max(1, Math.round(Number(qty) || 1));
    const existing = items.find((i) => i.slug === product.slug);
    if (existing) {
      existing.qty = Math.min(99, existing.qty + quantity);
      existing.price = product.price;
      existing.name = product.name;
      existing.image = product.image;
    } else {
      items.push({
        slug: product.slug,
        name: product.name,
        price: product.price,
        image: product.image,
        qty: quantity
      });
    }
    write(items);
    return items;
  }

  function setQty(slug, qty) {
    let items = read();
    const quantity = Math.max(0, Math.round(Number(qty) || 0));
    if (quantity === 0) {
      items = items.filter((i) => i.slug !== slug);
    } else {
      const item = items.find((i) => i.slug === slug);
      if (item) item.qty = Math.min(99, quantity);
    }
    write(items);
    return items;
  }

  function remove(slug) {
    const items = read().filter((i) => i.slug !== slug);
    write(items);
    return items;
  }

  function clear() {
    write([]);
  }

  function count() {
    return read().reduce((sum, i) => sum + i.qty, 0);
  }

  function subtotal() {
    return read().reduce((sum, i) => sum + i.price * i.qty, 0);
  }

  window.MILDEKO = window.MILDEKO || {};
  window.MILDEKO.Cart = { read, add, setQty, remove, clear, count, subtotal };
})();
