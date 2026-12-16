'use strict';

const crypto = require('crypto');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(10, 30, 0, 0);
  return d.toISOString();
}

const CATEGORIES = [
  { slug: 'horloges', fr: 'Horloges', ar: 'ساعات' },
  { slug: 'vases-bols', fr: 'Vases & Bols', ar: 'مزهريات وسلطانيات' },
  { slug: 'art-table', fr: 'Art de la table', ar: 'فن المائدة' },
  { slug: 'miroirs', fr: 'Miroirs', ar: 'مرايا' },
  { slug: 'luminaires', fr: 'Luminaires', ar: 'إضاءة' },
  { slug: 'rangement', fr: 'Rangement', ar: 'تخزين' },
  { slug: 'cadres', fr: 'Cadres', ar: 'إطارات' },
  { slug: 'sur-mesure', fr: 'Sur mesure', ar: 'حسب الطلب' }
];

const PRODUCTS = [
  {
    id: 'p1',
    slug: 'horloge-racines',
    name: { fr: 'Horloge murale « Racines »', ar: 'ساعة حائط « جذور »' },
    short: {
      fr: 'Chêne massif, mouvement silencieux — Ø 40 cm',
      ar: 'بلوط صلب، حركة صامتة — قطر 40 سم'
    },
    description: {
      fr: "Taillée dans un chêne massif, cette horloge révèle les veines naturelles du bois. Son mouvement silencieux et ses index en laiton en font une pièce à la fois utile et sculpturale. Finition à l'huile naturelle, chaque exemplaire est unique.",
      ar: 'منحوتة من خشب البلوط الصلب، تكشف هذه الساعة عن عروق الخشب الطبيعية. حركتها الصامتة ومؤشراتها النحاسية تجعلها قطعة عملية ونحتية في آن واحد. تشطيب بزيت طبيعي، وكل قطعة فريدة من نوعها.'
    },
    price: 189,
    category: 'horloges',
    wood: { fr: 'Chêne massif', ar: 'بلوط صلب' },
    dimensions: 'Ø 40 cm × 3 cm',
    image: '/images/products/horloge-racines.svg',
    gallery: [],
    stock: 8,
    featured: true,
    rating: 4.9,
    reviews: 27,
    createdAt: daysAgo(40)
  },
  {
    id: 'p2',
    slug: 'vase-seve',
    name: { fr: 'Vase « Sève »', ar: 'مزهرية « نسغ »' },
    short: {
      fr: 'Noyer tourné main — H 28 cm',
      ar: 'خشب الجوز مشغول يدويًا — ارتفاع 28 سم'
    },
    description: {
      fr: "Tourné dans une seule pièce de noyer, le vase « Sève » joue avec les courbes du bois pour accueillir vos fleurs séchées ou vos branches. Un vernis alimentaire mat protège la pièce sans masquer son grain.",
      ar: 'مشغولة من قطعة واحدة من خشب الجوز، تلعب مزهرية « نسغ » مع انحناءات الخشب لاحتضان زهورك المجففة أو أغصانك. ورنيش مات آمن يحمي القطعة دون إخفاء عروقها.'
    },
    price: 95,
    category: 'vases-bols',
    wood: { fr: 'Noyer', ar: 'جوز' },
    dimensions: 'H 28 cm × Ø 12 cm',
    image: '/images/products/vase-seve.svg',
    gallery: [],
    stock: 14,
    featured: false,
    rating: 4.7,
    reviews: 12,
    createdAt: daysAgo(33)
  },
  {
    id: 'p3',
    slug: 'plateau-terroir',
    name: { fr: 'Plateau « Terroir »', ar: 'صينية « تراب »' },
    short: {
      fr: 'Bois d’olivier, finition huilée — 45 × 30 cm',
      ar: 'خشب الزيتون، تشطيب بالزيت — 45 × 30 سم'
    },
    description: {
      fr: "Façonné dans un olivier centenaire, ce plateau de service sublime vos tables. Sa forme irrégulière suit le contour du tronc : aucun plateau ne ressemble à un autre. Idéal pour l'apéritif, le café ou la présentation.",
      ar: 'مصنوعة من شجرة زيتون معمرة، تزيّن هذه الصينية مائدتك. شكلها غير المنتظم يتبع محيط الجذع: لا توجد صينية تشبه أخرى. مثالية للمقبلات أو القهوة أو التقديم.'
    },
    price: 120,
    category: 'art-table',
    wood: { fr: 'Bois d’olivier', ar: 'خشب الزيتون' },
    dimensions: '45 × 30 × 2 cm',
    image: '/images/products/plateau-terroir.svg',
    gallery: [],
    stock: 10,
    featured: true,
    rating: 4.8,
    reviews: 19,
    createdAt: daysAgo(28)
  },
  {
    id: 'p4',
    slug: 'miroir-ecorce',
    name: { fr: 'Miroir « Écorce »', ar: 'مرآة « لحاء »' },
    short: {
      fr: 'Chêne & laiton — Ø 55 cm',
      ar: 'بلوط ونحاس أصفر — قطر 55 سم'
    },
    description: {
      fr: "Un anneau de chêne brut entoure un miroir taillé à la main. Le cerclage en laiton patiné apporte une touche dorée discrète. Se pose au mur ou s'appuie sur un meuble pour habiller une entrée.",
      ar: 'حلقة من البلوط الخام تحيط بمرآة مصنوعة يدويًا. الإطار النحاسي المعتّق يضفي لمسة ذهبية هادئة. تُعلق على الحائط أو تُسند على قطعة أثاث لتزيين المدخل.'
    },
    price: 240,
    category: 'miroirs',
    wood: { fr: 'Chêne & laiton', ar: 'بلوط ونحاس' },
    dimensions: 'Ø 55 × 4 cm',
    image: '/images/products/miroir-ecorce.svg',
    gallery: [],
    stock: 5,
    featured: true,
    rating: 5,
    reviews: 8,
    createdAt: daysAgo(21)
  },
  {
    id: 'p5',
    slug: 'lampe-clairiere',
    name: { fr: 'Lampe « Clairière »', ar: 'مصباح « فسحة »' },
    short: {
      fr: 'Frêne & lin naturel — H 35 cm',
      ar: 'خشب الرماد وكتان طبيعي — ارتفاع 35 سم'
    },
    description: {
      fr: "Un abat-jour en lin naturel posé sur un pied en frêne tourné. La lumière traverse le tissu et dessine des ombres douces sur les murs. Livrée avec une ampoule LED chaude et un câble textile.",
      ar: 'غطاء من الكتان الطبيعي على قاعدة من خشب الرماد المشغول. يخترق الضوء القماش ويرسم ظلالًا ناعمة على الجدران. تُسلَّم مع مصباح LED دافئ وكابل قماشي.'
    },
    price: 165,
    category: 'luminaires',
    wood: { fr: 'Frêne', ar: 'خشب الرماد' },
    dimensions: 'H 35 cm × Ø 22 cm',
    image: '/images/products/lampe-clairiere.svg',
    gallery: [],
    stock: 9,
    featured: false,
    rating: 4.6,
    reviews: 15,
    createdAt: daysAgo(17)
  },
  {
    id: 'p6',
    slug: 'boite-memoires',
    name: { fr: 'Boîte « Mémoires »', ar: 'علبة « ذكريات »' },
    short: {
      fr: 'Noyer & laiton — 22 × 15 cm',
      ar: 'جوز ونحاس — 22 × 15 سم'
    },
    description: {
      fr: "Une boîte à trésors aux lignes nettes, assemblée à queues d'aronde et fermée par un fermoir en laiton. Parfaite pour les bijoux, les lettres ou les petites collections.",
      ar: 'علبة كنوز بخطوط أنيقة، مجمّعة بتعشيقات خشبية ومغلقة بمشبك نحاسي. مثالية للمجوهرات أو الرسائل أو المجموعات الصغيرة.'
    },
    price: 75,
    category: 'rangement',
    wood: { fr: 'Noyer & laiton', ar: 'جوز ونحاس' },
    dimensions: '22 × 15 × 9 cm',
    image: '/images/products/boite-memoires.svg',
    gallery: [],
    stock: 20,
    featured: false,
    rating: 4.7,
    reviews: 22,
    createdAt: daysAgo(14)
  },
  {
    id: 'p7',
    slug: 'etagere-cascade',
    name: { fr: 'Étagère « Cascade »', ar: 'رف « شلال »' },
    short: {
      fr: 'Chêne massif, fixation invisible — 60 × 18 cm',
      ar: 'بلوط صلب، تثبيت مخفي — 60 × 18 سم'
    },
    description: {
      fr: "Trois lames de chêne décalées composent une étagère murale aérienne. La fixation invisible laisse le bois flotter sur le mur. Idéale pour les livres, les plantes ou une collection d'objets.",
      ar: 'ثلاث شرائح من البلوط متدرجة تشكل رفًا جداريًا خفيفًا. التثبيت المخفي يجعل الخشب يطفو على الحائط. مثالي للكتب والنباتات أو مجموعة من القطع.'
    },
    price: 210,
    category: 'rangement',
    wood: { fr: 'Chêne massif', ar: 'بلوط صلب' },
    dimensions: '60 × 18 × 12 cm',
    image: '/images/products/etagere-cascade.svg',
    gallery: [],
    stock: 6,
    featured: true,
    rating: 4.9,
    reviews: 11,
    createdAt: daysAgo(11)
  },
  {
    id: 'p8',
    slug: 'bols-dune',
    name: { fr: 'Set de 3 bols « Dune »', ar: 'طقم 3 سلطانيات « كثبان »' },
    short: {
      fr: 'Olivier tourné main — Ø 14 cm',
      ar: 'زيتون مشغول يدويًا — قطر 14 سم'
    },
    description: {
      fr: "Trois bols de tailles légèrement différentes, tournés dans le même olivier. Leurs bords adoucis et leur finition alimentaire les rendent aussi beaux sur la table que dans la vitrine.",
      ar: 'ثلاث سلطانيات بأحجام مختلفة قليلًا، مشغولة من نفس شجرة الزيتون. حوافها الناعمة وتشطيبها الآمن يجعلانها جميلة على المائدة كما في خزانة العرض.'
    },
    price: 110,
    category: 'vases-bols',
    wood: { fr: 'Olivier', ar: 'زيتون' },
    dimensions: 'Ø 14 / 11 / 9 cm',
    image: '/images/products/bols-dune.svg',
    gallery: [],
    stock: 12,
    featured: false,
    rating: 4.8,
    reviews: 17,
    createdAt: daysAgo(9)
  },
  {
    id: 'p9',
    slug: 'cadre-lisiere',
    name: { fr: 'Cadre « Lisière »', ar: 'إطار « حافة »' },
    short: {
      fr: 'Chêne brossé — 30 × 40 cm',
      ar: 'بلوط مصقول — 30 × 40 سم'
    },
    description: {
      fr: "Un cadre minimaliste en chêne brossé qui met en valeur vos plus belles images. Livré avec un passe-partout crème et une vitre anti-reflet. Disponible en plusieurs formats sur demande.",
      ar: 'إطار بسيط من البلوط المصقول يبرز أجمل صورك. يُسلَّم مع حاشية كريمية وزجاج مضاد للانعكاس. متوفر بعدة أحجام حسب الطلب.'
    },
    price: 130,
    category: 'cadres',
    wood: { fr: 'Chêne brossé', ar: 'بلوط مصقول' },
    dimensions: '30 × 40 cm',
    image: '/images/products/cadre-lisiere.svg',
    gallery: [],
    stock: 16,
    featured: false,
    rating: 4.6,
    reviews: 9,
    createdAt: daysAgo(6)
  },
  {
    id: 'p10',
    slug: 'dessous-plat-braise',
    name: { fr: 'Dessous-de-plat « Braise »', ar: 'قاعدة ساخنة « جمر »' },
    short: {
      fr: 'Olivier massif — Ø 20 cm',
      ar: 'زيتون صلب — قطر 20 سم'
    },
    description: {
      fr: "Découpé dans une chute d'olivier, ce dessous-de-plat protège votre table tout en racontant l'histoire de l'arbre. Chaque pièce conserve sa tranche brute et ses nuances uniques.",
      ar: 'مقطوعة من بقايا خشب الزيتون، تحمي هذه القاعدة مائدتك وتروي في الوقت نفسه حكاية الشجرة. تحتفظ كل قطعة بحافتها الخام وتدرجاتها الفريدة.'
    },
    price: 55,
    category: 'art-table',
    wood: { fr: 'Olivier massif', ar: 'زيتون صلب' },
    dimensions: 'Ø 20 × 2 cm',
    image: '/images/products/dessous-plat-braise.svg',
    gallery: [],
    stock: 30,
    featured: true,
    rating: 4.5,
    reviews: 24,
    createdAt: daysAgo(3)
  }
];

function seedDb() {
  const adminId = 'u-admin';
  const clientId = 'u-client';

  const orders = [
    {
      id: 'o1',
      number: 'MLK-2026-0001',
      userId: clientId,
      customer: {
        name: 'Sarra Ben Ali',
        email: 'sarra@example.tn',
        phone: '+216 55 123 456',
        address: '24, rue du Jasmin, La Marsa',
        note: ''
      },
      items: [
        { slug: 'horloge-racines', name: 'Horloge murale « Racines »', price: 189, qty: 1, image: '/images/products/horloge-racines.svg' }
      ],
      subtotal: 189,
      deliveryMode: 'livraison',
      governorate: 'tunis',
      shipping: 7,
      total: 196,
      status: 'livree',
      createdAt: daysAgo(12)
    },
    {
      id: 'o2',
      number: 'MLK-2026-0002',
      userId: clientId,
      customer: {
        name: 'Sarra Ben Ali',
        email: 'sarra@example.tn',
        phone: '+216 55 123 456',
        address: '24, rue du Jasmin, La Marsa',
        note: 'Merci de prévenir avant la livraison.'
      },
      items: [
        { slug: 'plateau-terroir', name: 'Plateau « Terroir »', price: 120, qty: 2, image: '/images/products/plateau-terroir.svg' },
        { slug: 'dessous-plat-braise', name: 'Dessous-de-plat « Braise »', price: 55, qty: 1, image: '/images/products/dessous-plat-braise.svg' }
      ],
      subtotal: 295,
      deliveryMode: 'livraison',
      governorate: 'sfax',
      shipping: 9,
      total: 304,
      status: 'expediee',
      createdAt: daysAgo(2)
    },
    {
      id: 'o3',
      number: 'MLK-2026-0003',
      userId: null,
      customer: {
        name: 'Yassine Trabelsi',
        email: 'yassine.t@example.tn',
        phone: '+216 98 765 432',
        address: '5, avenue Habib Bourguiba, Sousse',
        note: ''
      },
      items: [
        { slug: 'lampe-clairiere', name: 'Lampe « Clairière »', price: 165, qty: 1, image: '/images/products/lampe-clairiere.svg' },
        { slug: 'boite-memoires', name: 'Boîte « Mémoires »', price: 75, qty: 1, image: '/images/products/boite-memoires.svg' }
      ],
      subtotal: 240,
      deliveryMode: 'livraison',
      governorate: 'sousse',
      shipping: 9,
      total: 249,
      status: 'confirmee',
      createdAt: daysAgo(1)
    }
  ];

  return {
    version: 1,
    settings: {
      brand: 'MILDEKO',
      tagline: { fr: "L'art du bois, pour votre intérieur", ar: 'فن الخشب، من أجل بيتك' },
      email: 'contact@mildeko.tn',
      phone: '+216 22 000 000',
      whatsapp: '+216 22 000 000',
      address: { fr: '12, rue des Artisans — La Marsa, Tunis', ar: '12، شارع الحرفيين — المرسى، تونس' },
      hours: { fr: 'Lun – Sam : 9h00 – 18h00', ar: 'الاثنين – السبت: 9:00 – 18:00' },
      instagram: 'https://instagram.com/mildeko',
      facebook: 'https://facebook.com/mildeko',
      freeShippingFrom: 350
    },
    users: [
      {
        id: adminId,
        name: 'Administrateur MILDEKO',
        email: 'admin@mildeko.tn',
        phone: '+216 22 000 000',
        passwordHash: hashPassword('Mildeko2026!'),
        role: 'admin',
        provider: 'password',
        createdAt: daysAgo(60)
      },
      {
        id: clientId,
        name: 'Sarra Ben Ali',
        email: 'sarra@example.tn',
        phone: '+216 55 123 456',
        address: '24, rue du Jasmin, La Marsa',
        passwordHash: hashPassword('Client2026!'),
        role: 'client',
        provider: 'password',
        createdAt: daysAgo(25)
      }
    ],
    sessions: {},
    products: PRODUCTS,
    categories: CATEGORIES,
    orders,
    customRequests: [
      {
        id: 'cr1',
        userId: clientId,
        name: 'Sarra Ben Ali',
        email: 'sarra@example.tn',
        phone: '+216 55 123 456',
        title: 'Table basse en chêne sur mesure',
        reference: 'etagere-cascade',
        description: "Bonjour, je souhaite une table basse en chêne massif dans l'esprit de l'étagère « Cascade », avec un plateau irrégulier et des pieds fuselés. Dimensions souhaitées : 90 × 55 cm, hauteur 40 cm. Une finition huilée naturelle serait parfaite.",
        dimensions: '90 × 55 × 40 cm',
        wood: 'Chêne massif',
        budget: 650,
        deadline: '2027-02-15',
        image: '',
        status: 'devis_envoye',
        reply: 'Merci pour votre confiance. Nous proposons un devis de 720 DT avec un plateau en chêne massif et des pieds fuselés. Un acompte de 40 % est demandé à la commande.',
        createdAt: daysAgo(6)
      }
    ],
    messages: [
      {
        id: 'm1',
        name: 'Mehdi Gharbi',
        email: 'mehdi.gharbi@example.tn',
        phone: '+216 20 111 222',
        subject: 'Livraison à Sfax',
        message: "Bonjour, est-il possible de recevoir le plateau « Terroir » avant vendredi à Sfax ? Merci d'avance.",
        status: 'nouveau',
        createdAt: daysAgo(1)
      },
      {
        id: 'm2',
        name: 'Sarra Ben Ali',
        email: 'sarra@example.tn',
        phone: '+216 55 123 456',
        subject: 'Gravure sur la boîte Mémoires',
        message: "Bonjour, je souhaiterais faire graver les initiales « S. B. » sur le couvercle de la boîte. Est-ce possible ?",
        status: 'traite',
        createdAt: daysAgo(4)
      }
    ],
    counters: { order: 4, request: 2, message: 3 },
    createdAt: new Date().toISOString()
  };
}

module.exports = { seedDb, CATEGORIES };
