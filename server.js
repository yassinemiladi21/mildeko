'use strict';

const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');

const store = require('./lib/db');
const { hashPassword, verifyPassword, parseCookies, createSession, publicUser, SESSION_TTL_MS } = require('./lib/auth');
const { GOVERNORATES, FREE_SHIPPING_FROM } = require('./lib/governorates');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOAD_DIR = path.join(PUBLIC_DIR, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

const ORDER_STATUSES = ['nouvelle', 'confirmee', 'en_preparation', 'expediee', 'livree', 'annulee'];
const REQUEST_STATUSES = ['nouveau', 'en_cours', 'devis_envoye', 'accepte', 'refuse', 'termine'];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const otpStore = new Map();
const rateBuckets = new Map();

function rateLimit(key, max, windowMs) {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.reset < now) {
    rateBuckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= max;
}

function str(value, max = 500) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

function uniqueSlug(base, ignoreId) {
  const db = store.get();
  let root = slugify(base) || 'creation';
  let candidate = root;
  let i = 2;
  while (db.products.some((p) => p.slug === candidate && p.id !== ignoreId)) {
    candidate = `${root}-${i}`;
    i += 1;
  }
  return candidate;
}

function getUserFromRequest(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  const sid = cookies.mildeko_sid;
  if (!sid) return null;
  const db = store.get();
  const session = db.sessions[sid];
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() < Date.now()) {
    delete db.sessions[sid];
    store.save();
    return null;
  }
  return db.users.find((u) => u.id === session.userId) || null;
}

function setSessionCookie(res, sid) {
  res.setHeader(
    'Set-Cookie',
    `mildeko_sid=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`
  );
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', 'mildeko_sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
}

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Vous devez être connecté pour continuer.' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Connexion requise.' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Accès réservé à l’administrateur.' });
  next();
}

function findByEmail(db, email) {
  return db.users.find((u) => u.email && u.email.toLowerCase() === email.toLowerCase());
}

function findByPhone(db, phone) {
  const normalized = phone.replace(/[^\d+]/g, '');
  return db.users.find((u) => u.phone && u.phone.replace(/[^\d+]/g, '') === normalized);
}

function nextNumber(db) {
  db.counters.order = (db.counters.order || 1) + 1;
  const n = db.counters.order - 1;
  return `MLK-${new Date().getFullYear()}-${String(n).padStart(4, '0')}`;
}

function loginUser(res, db, user) {
  const sid = createSession(db, user.id);
  store.save();
  setSessionCookie(res, sid);
  return publicUser(user);
}

/* ------------------------------------------------------------------ */
/* Middleware                                                          */
/* ------------------------------------------------------------------ */

app.use((req, _res, next) => {
  req.user = getUserFromRequest(req);
  next();
});

/* ------------------------------------------------------------------ */
/* Public settings / catalog                                           */
/* ------------------------------------------------------------------ */

app.get('/api/health', (_req, res) => res.json({ ok: true, brand: 'MILDEKO' }));

app.get('/api/settings', (_req, res) => {
  const db = store.get();
  res.json({ settings: db.settings, freeShippingFrom: FREE_SHIPPING_FROM });
});

app.get('/api/categories', (_req, res) => {
  res.json({ categories: store.get().categories });
});

app.get('/api/delivery-zones', (_req, res) => {
  res.json({
    zones: GOVERNORATES,
    freeShippingFrom: FREE_SHIPPING_FROM,
    pickupAddress: store.get().settings.address
  });
});

app.get('/api/products', (req, res) => {
  const db = store.get();
  const category = str(req.query.category, 60);
  const q = str(req.query.q, 80).toLowerCase();
  const sort = str(req.query.sort, 30);

  let products = db.products.slice();
  if (category) products = products.filter((p) => p.category === category);
  if (q) {
    products = products.filter((p) => {
      const haystack = [p.name.fr, p.name.ar, p.short.fr, p.short.ar, p.wood.fr, p.wood.ar].join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }

  switch (sort) {
    case 'price-asc':
      products.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      products.sort((a, b) => b.price - a.price);
      break;
    case 'popular':
      products.sort((a, b) => (b.reviews || 0) - (a.reviews || 0));
      break;
    default:
      products.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  res.json({ products, total: products.length });
});

app.get('/api/products/:slug', (req, res) => {
  const product = store.get().products.find((p) => p.slug === req.params.slug);
  if (!product) return res.status(404).json({ error: 'Création introuvable.' });
  res.json({ product });
});

/* ------------------------------------------------------------------ */
/* Authentication                                                      */
/* ------------------------------------------------------------------ */

app.get('/api/auth/me', (req, res) => {
  res.json({ user: publicUser(req.user) });
});

app.post('/api/auth/register', (req, res) => {
  if (!rateLimit(`register:${req.ip}`, 12, 60 * 60 * 1000)) {
    return res.status(429).json({ error: 'Trop de tentatives. Réessayez plus tard.' });
  }
  const db = store.get();
  const name = str(req.body.name, 80);
  const email = str(req.body.email, 120).toLowerCase();
  const phone = str(req.body.phone, 30);
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (name.length < 2) return res.status(400).json({ error: 'Veuillez indiquer votre nom.' });
  if (!isEmail(email)) return res.status(400).json({ error: 'Adresse e-mail invalide.' });
  if (password.length < 6) return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' });
  if (findByEmail(db, email)) return res.status(409).json({ error: 'Un compte existe déjà avec cet e-mail.' });

  const user = {
    id: `u-${crypto.randomBytes(6).toString('hex')}`,
    name,
    email,
    phone,
    address: '',
    passwordHash: hashPassword(password),
    role: 'client',
    provider: 'password',
    createdAt: new Date().toISOString()
  };
  db.users.push(user);
  const payload = loginUser(res, db, user);
  res.status(201).json({ user: payload });
});

app.post('/api/auth/login', (req, res) => {
  if (!rateLimit(`login:${req.ip}`, 30, 10 * 60 * 1000)) {
    return res.status(429).json({ error: 'Trop de tentatives. Réessayez dans quelques minutes.' });
  }
  const db = store.get();
  const email = str(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!email || !password) return res.status(400).json({ error: 'E-mail et mot de passe requis.' });

  const user = findByEmail(db, email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'E-mail ou mot de passe incorrect.' });
  }
  res.json({ user: loginUser(res, db, user) });
});

app.post('/api/auth/logout', (req, res) => {
  const cookies = parseCookies(req.headers.cookie || '');
  const sid = cookies.mildeko_sid;
  const db = store.get();
  if (sid && db.sessions[sid]) {
    delete db.sessions[sid];
    store.save();
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

/* --- Connexion par numéro de téléphone (mode démo, OTP affiché) --- */

app.post('/api/auth/phone/request', (req, res) => {
  const phone = str(req.body.phone, 30);
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length < 8) return res.status(400).json({ error: 'Numéro de téléphone invalide.' });
  if (!rateLimit(`otp:${digits}`, 8, 15 * 60 * 1000)) {
    return res.status(429).json({ error: 'Trop de demandes de code pour ce numéro. Patientez 15 minutes.' });
  }
  const code = String(crypto.randomInt(100000, 999999));
  otpStore.set(digits, { code, expiresAt: Date.now() + 5 * 60 * 1000, attempts: 0 });
  console.log(`[OTP démo] ${phone} → code ${code}`);
  res.json({
    ok: true,
    demo: true,
    demoCode: code,
    message: 'Mode démonstration : le code est affiché ci-dessous.'
  });
});

app.post('/api/auth/phone/verify', (req, res) => {
  const db = store.get();
  const phone = str(req.body.phone, 30);
  const digits = phone.replace(/[^\d]/g, '');
  const code = str(req.body.code, 10);
  const name = str(req.body.name, 80);
  const entry = otpStore.get(digits);

  if (!entry) return res.status(400).json({ error: 'Demandez d’abord un code de vérification.' });
  if (entry.expiresAt < Date.now()) {
    otpStore.delete(digits);
    return res.status(400).json({ error: 'Le code a expiré. Demandez un nouveau code.' });
  }
  entry.attempts += 1;
  if (entry.attempts > 5) {
    otpStore.delete(digits);
    return res.status(429).json({ error: 'Trop d’essais. Demandez un nouveau code.' });
  }
  if (entry.code !== code) return res.status(400).json({ error: 'Code incorrect.' });

  otpStore.delete(digits);
  let user = findByPhone(db, phone);
  if (!user) {
    user = {
      id: `u-${crypto.randomBytes(6).toString('hex')}`,
      name: name || `Client ${digits.slice(-4)}`,
      email: '',
      phone,
      address: '',
      passwordHash: null,
      role: 'client',
      provider: 'phone',
      createdAt: new Date().toISOString()
    };
    db.users.push(user);
  }
  res.json({ user: loginUser(res, db, user) });
});

/* --- Connexion Google (mode démo : simulation côté serveur) --- */
/* Remplacer par une vraie vérification du jeton Google en production. */

app.post('/api/auth/google-demo', (req, res) => {
  const db = store.get();
  const email = str(req.body.email, 120).toLowerCase();
  const name = str(req.body.name, 80) || 'Client Google';
  if (!isEmail(email)) return res.status(400).json({ error: 'Adresse Google invalide.' });

  const existing = findByEmail(db, email);
  if (existing) {
    if (existing.role === 'admin' && existing.provider !== 'google') {
      return res.status(403).json({ error: 'Utilisez la connexion administrateur.' });
    }
    return res.json({ user: loginUser(res, db, existing), demo: true });
  }

  const user = {
    id: `u-${crypto.randomBytes(6).toString('hex')}`,
    name,
    email,
    phone: '',
    address: '',
    passwordHash: null,
    role: 'client',
    provider: 'google',
    createdAt: new Date().toISOString()
  };
  db.users.push(user);
  res.status(201).json({ user: loginUser(res, db, user), demo: true });
});

/* ------------------------------------------------------------------ */
/* Compte client                                                       */
/* ------------------------------------------------------------------ */

app.patch('/api/account/profile', requireAuth, (req, res) => {
  const db = store.get();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'Compte introuvable.' });

  const name = str(req.body.name, 80);
  const phone = str(req.body.phone, 30);
  const address = str(req.body.address, 250);
  if (name.length < 2) return res.status(400).json({ error: 'Nom invalide.' });

  user.name = name;
  if (phone) user.phone = phone;
  user.address = address;
  store.save();
  res.json({ user: publicUser(user) });
});

/* ------------------------------------------------------------------ */
/* Commandes                                                           */
/* ------------------------------------------------------------------ */

app.post('/api/orders', (req, res) => {
  if (!rateLimit(`order:${req.ip}`, 20, 10 * 60 * 1000)) {
    return res.status(429).json({ error: 'Trop de commandes envoyées. Réessayez plus tard.' });
  }
  const db = store.get();
  const body = req.body || {};
  const rawItems = Array.isArray(body.items) ? body.items.slice(0, 30) : [];
  if (!rawItems.length) return res.status(400).json({ error: 'Votre panier est vide.' });

  const items = [];
  for (const raw of rawItems) {
    const product = db.products.find((p) => p.slug === raw.slug);
    if (!product) continue;
    const qty = Math.max(1, Math.min(20, Math.round(num(raw.qty)) || 1));
    if (product.stock <= 0) {
      return res.status(409).json({ error: `« ${product.name.fr} » est momentanément épuisé.` });
    }
    items.push({
      slug: product.slug,
      name: product.name.fr,
      price: product.price,
      qty: Math.min(qty, product.stock),
      image: product.image
    });
  }
  if (!items.length) return res.status(400).json({ error: 'Aucun article valide dans le panier.' });

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);

  const customer = body.customer || {};
  const name = str(customer.name, 80);
  const phone = str(customer.phone, 30);
  const email = str(customer.email, 120).toLowerCase();
  const address = str(customer.address, 250);
  const note = str(customer.note, 500);

  if (name.length < 2) return res.status(400).json({ error: 'Veuillez indiquer le nom du destinataire.' });
  if (phone.replace(/[^\d]/g, '').length < 8) return res.status(400).json({ error: 'Numéro de téléphone invalide.' });
  if (email && !isEmail(email)) return res.status(400).json({ error: 'Adresse e-mail invalide.' });

  const deliveryMode = body.deliveryMode === 'retrait' ? 'retrait' : 'livraison';
  let governorate = '';
  let shipping = 0;

  if (deliveryMode === 'livraison') {
    const zone = GOVERNORATES.find((z) => z.id === str(body.governorate, 40));
    if (!zone) return res.status(400).json({ error: 'Veuillez choisir un gouvernorat de livraison.' });
    if (address.length < 8) return res.status(400).json({ error: 'Veuillez indiquer une adresse de livraison complète.' });
    governorate = zone.id;
    shipping = subtotal >= FREE_SHIPPING_FROM ? 0 : zone.fee;
  }

  const total = subtotal + shipping;
  const order = {
    id: `o-${crypto.randomBytes(6).toString('hex')}`,
    number: nextNumber(db),
    userId: req.user ? req.user.id : null,
    customer: { name, email, phone, address, note },
    items,
    subtotal,
    deliveryMode,
    governorate,
    shipping,
    total,
    status: 'nouvelle',
    createdAt: new Date().toISOString()
  };

  for (const item of items) {
    const product = db.products.find((p) => p.slug === item.slug);
    if (product) product.stock = Math.max(0, product.stock - item.qty);
  }

  db.orders.unshift(order);
  store.save();
  res.status(201).json({ order });
});

app.get('/api/orders/mine', requireAuth, (req, res) => {
  const db = store.get();
  const email = (req.user.email || '').toLowerCase();
  const orders = db.orders
    .filter((o) => o.userId === req.user.id || (email && (o.customer.email || '').toLowerCase() === email))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ orders });
});

/* ------------------------------------------------------------------ */
/* Demandes sur mesure                                                 */
/* ------------------------------------------------------------------ */

app.post('/api/custom-requests', requireAuth, (req, res) => {
  if (!rateLimit(`request:${req.user.id}`, 10, 60 * 60 * 1000)) {
    return res.status(429).json({ error: 'Trop de demandes envoyées. Réessayez plus tard.' });
  }
  const db = store.get();
  const body = req.body || {};
  const title = str(body.title, 120) || 'Création sur mesure';
  const description = str(body.description, 4000);
  if (description.length < 15) {
    return res.status(400).json({ error: 'Décrivez votre projet en quelques mots (15 caractères minimum).' });
  }

  const request = {
    id: `cr-${crypto.randomBytes(6).toString('hex')}`,
    userId: req.user.id,
    name: req.user.name,
    email: req.user.email || '',
    phone: req.user.phone || '',
    title,
    reference: str(body.reference, 80),
    description,
    dimensions: str(body.dimensions, 120),
    wood: str(body.wood, 120),
    budget: Math.max(0, num(body.budget)),
    deadline: str(body.deadline, 20),
    image: str(body.image, 300),
    status: 'nouveau',
    reply: '',
    createdAt: new Date().toISOString()
  };
  db.customRequests.unshift(request);

  db.counters.message = (db.counters.message || 1);
  store.save();
  res.status(201).json({ request });
});

app.get('/api/custom-requests/mine', requireAuth, (req, res) => {
  const db = store.get();
  const requests = db.customRequests
    .filter((r) => r.userId === req.user.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ requests });
});

/* ------------------------------------------------------------------ */
/* Contact                                                             */
/* ------------------------------------------------------------------ */

app.post('/api/contact', (req, res) => {
  if (!rateLimit(`contact:${req.ip}`, 10, 60 * 60 * 1000)) {
    return res.status(429).json({ error: 'Trop de messages envoyés. Réessayez plus tard.' });
  }
  const db = store.get();
  const name = str(req.body.name, 80);
  const email = str(req.body.email, 120).toLowerCase();
  const phone = str(req.body.phone, 30);
  const subject = str(req.body.subject, 120);
  const message = str(req.body.message, 4000);

  if (name.length < 2) return res.status(400).json({ error: 'Veuillez indiquer votre nom.' });
  if (!isEmail(email)) return res.status(400).json({ error: 'Adresse e-mail invalide.' });
  if (message.length < 10) return res.status(400).json({ error: 'Votre message est trop court.' });

  const entry = {
    id: `m-${crypto.randomBytes(6).toString('hex')}`,
    name,
    email,
    phone,
    subject: subject || 'Message depuis le site',
    message,
    status: 'nouveau',
    createdAt: new Date().toISOString()
  };
  db.messages.unshift(entry);
  store.save();
  res.status(201).json({ message: 'Votre message a bien été envoyé. Nous vous répondrons rapidement.', entry });
});

/* ------------------------------------------------------------------ */
/* Upload d'images                                                     */
/* ------------------------------------------------------------------ */

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      cb(null, `img-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!file.mimetype.startsWith('image/') || !ALLOWED_EXT.has(ext)) {
      return cb(new Error('Format non supporté. Utilisez JPG, PNG, WEBP ou GIF.'));
    }
    cb(null, true);
  }
});

app.post('/api/upload', requireAuth, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message || 'Échec du téléversement.' });
    if (!req.file) return res.status(400).json({ error: 'Aucun fichier reçu.' });
    res.status(201).json({ url: `/uploads/${req.file.filename}` });
  });
});

/* ------------------------------------------------------------------ */
/* Administration                                                      */
/* ------------------------------------------------------------------ */

app.get('/api/admin/stats', requireAdmin, (_req, res) => {
  const db = store.get();
  const paidOrders = db.orders.filter((o) => o.status !== 'annulee');
  const revenue = paidOrders.reduce((sum, o) => sum + o.total, 0);

  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const key = date.toISOString().slice(0, 10);
    const total = paidOrders
      .filter((o) => o.createdAt.slice(0, 10) === key)
      .reduce((sum, o) => sum + o.total, 0);
    days.push({ date: key, total });
  }

  const soldBySlug = new Map();
  paidOrders.forEach((o) => o.items.forEach((item) => {
    soldBySlug.set(item.slug, (soldBySlug.get(item.slug) || 0) + item.qty);
  }));
  const topProducts = [...soldBySlug.entries()]
    .map(([slug, qty]) => {
      const product = db.products.find((p) => p.slug === slug);
      return { slug, qty, name: product ? product.name : { fr: slug, ar: slug }, image: product ? product.image : '' };
    })
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  res.json({
    stats: {
      clients: db.users.filter((u) => u.role === 'client').length,
      products: db.products.length,
      orders: db.orders.length,
      pendingOrders: db.orders.filter((o) => ['nouvelle', 'confirmee', 'en_preparation'].includes(o.status)).length,
      requests: db.customRequests.length,
      newRequests: db.customRequests.filter((r) => r.status === 'nouveau').length,
      messages: db.messages.length,
      newMessages: db.messages.filter((m) => m.status === 'nouveau').length,
      revenue,
      averageOrder: paidOrders.length ? Math.round(revenue / paidOrders.length) : 0,
      lowStock: db.products.filter((p) => p.stock <= 4).length
    },
    series: days,
    topProducts,
    recentOrders: db.orders.slice(0, 6)
  });
});

app.get('/api/admin/products', requireAdmin, (_req, res) => {
  res.json({ products: store.get().products, categories: store.get().categories });
});

function readProductBody(body, existing) {
  const db = store.get();
  const nameFr = str(body.nameFr, 120);
  const nameAr = str(body.nameAr, 120);
  const price = Math.round(num(body.price) * 100) / 100;
  const category = str(body.category, 40);
  const stock = Math.max(0, Math.round(num(body.stock)));

  if (nameFr.length < 2) return { error: 'Le nom en français est requis.' };
  if (!db.categories.some((c) => c.slug === category)) return { error: 'Catégorie invalide.' };
  if (!(price > 0)) return { error: 'Le prix doit être supérieur à zéro.' };

  const image = str(body.image, 300);
  return {
    value: {
      name: { fr: nameFr, ar: nameAr || nameFr },
      short: {
        fr: str(body.shortFr, 160) || existing?.short?.fr || '',
        ar: str(body.shortAr, 160) || existing?.short?.ar || ''
      },
      description: {
        fr: str(body.descriptionFr, 2000) || existing?.description?.fr || '',
        ar: str(body.descriptionAr, 2000) || existing?.description?.ar || ''
      },
      price,
      oldPrice: body.oldPrice ? Math.max(0, num(body.oldPrice)) : existing?.oldPrice || 0,
      category,
      wood: {
        fr: str(body.woodFr, 80) || existing?.wood?.fr || '',
        ar: str(body.woodAr, 80) || existing?.wood?.ar || ''
      },
      dimensions: str(body.dimensions, 120) || existing?.dimensions || '',
      image: image || existing?.image || '/images/products/placeholder.svg',
      stock,
      featured: Boolean(body.featured)
    }
  };
}

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const db = store.get();
  const parsed = readProductBody(req.body || {}, null);
  if (parsed.error) return res.status(400).json({ error: parsed.error });

  const product = {
    id: `p-${crypto.randomBytes(5).toString('hex')}`,
    slug: uniqueSlug(parsed.value.name.fr),
    ...parsed.value,
    gallery: [],
    rating: 5,
    reviews: 0,
    createdAt: new Date().toISOString()
  };
  db.products.unshift(product);
  store.save();
  res.status(201).json({ product });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const db = store.get();
  const product = db.products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Produit introuvable.' });

  const parsed = readProductBody(req.body || {}, product);
  if (parsed.error) return res.status(400).json({ error: parsed.error });

  Object.assign(product, parsed.value);
  if (product.name.fr !== parsed.value.name.fr) product.slug = uniqueSlug(product.name.fr, product.id);
  store.save();
  res.json({ product });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const db = store.get();
  const index = db.products.findIndex((p) => p.id === req.params.id);
  if (index < 0) return res.status(404).json({ error: 'Produit introuvable.' });
  db.products.splice(index, 1);
  store.save();
  res.json({ ok: true });
});

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const db = store.get();
  const orders = db.orders.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ orders, zones: GOVERNORATES });
});

app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const db = store.get();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Commande introuvable.' });
  const status = str(req.body.status, 30);
  if (!ORDER_STATUSES.includes(status)) return res.status(400).json({ error: 'Statut invalide.' });
  order.status = status;
  order.updatedAt = new Date().toISOString();
  store.save();
  res.json({ order });
});

app.get('/api/admin/custom-requests', requireAdmin, (_req, res) => {
  const db = store.get();
  const requests = db.customRequests.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ requests });
});

app.patch('/api/admin/custom-requests/:id', requireAdmin, (req, res) => {
  const db = store.get();
  const request = db.customRequests.find((r) => r.id === req.params.id);
  if (!request) return res.status(404).json({ error: 'Demande introuvable.' });
  const status = str(req.body.status, 30);
  if (status && !REQUEST_STATUSES.includes(status)) return res.status(400).json({ error: 'Statut invalide.' });
  if (status) request.status = status;
  if (typeof req.body.reply === 'string') request.reply = str(req.body.reply, 2000);
  request.updatedAt = new Date().toISOString();
  store.save();
  res.json({ request });
});

app.get('/api/admin/messages', requireAdmin, (_req, res) => {
  const db = store.get();
  const messages = db.messages.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ messages });
});

app.patch('/api/admin/messages/:id', requireAdmin, (req, res) => {
  const db = store.get();
  const message = db.messages.find((m) => m.id === req.params.id);
  if (!message) return res.status(404).json({ error: 'Message introuvable.' });
  const status = req.body.status === 'traite' ? 'traite' : 'nouveau';
  message.status = status;
  store.save();
  res.json({ message });
});

app.get('/api/admin/users', requireAdmin, (_req, res) => {
  const db = store.get();
  const users = db.users
    .map((u) => ({
      ...publicUser(u),
      orders: db.orders.filter((o) => o.userId === u.id).length,
      requests: db.customRequests.filter((r) => r.userId === u.id).length
    }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ users });
});

/* ------------------------------------------------------------------ */
/* Fichiers statiques et pages                                         */
/* ------------------------------------------------------------------ */

app.use(express.static(PUBLIC_DIR, { extensions: ['html'], maxAge: '1h' }));

app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Endpoint introuvable.' });
  }
  res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html'));
});

app.use((err, _req, res, _next) => {
  console.error('[server]', err);
  if (res.headersSent) return;
  res.status(500).json({ error: 'Une erreur interne est survenue.' });
});

app.listen(PORT, () => {
  const db = store.get();
  console.log('');
  console.log('  MILDEKO — site démarré');
  console.log(`  ➜  http://localhost:${PORT}`);
  console.log(`  ➜  Admin : http://localhost:${PORT}/admin`);
  console.log('');
  console.log('  Compte administrateur :');
  console.log('    e-mail : admin@mildeko.tn');
  console.log('    mot de passe : Mildeko2026!');
  console.log('  Compte client de démonstration :');
  console.log('    e-mail : sarra@example.tn');
  console.log('    mot de passe : Client2026!');
  console.log('');
  console.log(`  Données : ${store.DB_PATH} (${db.products.length} produits, ${db.orders.length} commandes)`);
  console.log('');
});
