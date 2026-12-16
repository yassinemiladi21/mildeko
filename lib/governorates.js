// Zones de livraison en Tunisie — frais indicatifs en TND.
const GOVERNORATES = [
  { id: 'tunis', fr: 'Tunis', ar: 'تونس', fee: 7 },
  { id: 'ariana', fr: 'Ariana', ar: 'أريانة', fee: 7 },
  { id: 'ben-arous', fr: 'Ben Arous', ar: 'بن عروس', fee: 7 },
  { id: 'manouba', fr: 'Manouba', ar: 'منوبة', fee: 7 },
  { id: 'nabeul', fr: 'Nabeul', ar: 'نابل', fee: 8 },
  { id: 'bizerte', fr: 'Bizerte', ar: 'بنزرت', fee: 8 },
  { id: 'beja', fr: 'Béja', ar: 'باجة', fee: 8 },
  { id: 'jendouba', fr: 'Jendouba', ar: 'جندوبة', fee: 8 },
  { id: 'le-kef', fr: 'Le Kef', ar: 'الكاف', fee: 8 },
  { id: 'siliana', fr: 'Siliana', ar: 'سليانة', fee: 8 },
  { id: 'zaghouan', fr: 'Zaghouan', ar: 'زغوان', fee: 8 },
  { id: 'sousse', fr: 'Sousse', ar: 'سوسة', fee: 9 },
  { id: 'monastir', fr: 'Monastir', ar: 'المنستير', fee: 9 },
  { id: 'mahdia', fr: 'Mahdia', ar: 'المهدية', fee: 9 },
  { id: 'sfax', fr: 'Sfax', ar: 'صفاقس', fee: 9 },
  { id: 'kairouan', fr: 'Kairouan', ar: 'القيروان', fee: 9 },
  { id: 'kasserine', fr: 'Kasserine', ar: 'القصرين', fee: 9 },
  { id: 'sidi-bouzid', fr: 'Sidi Bouzid', ar: 'سيدي بوزيد', fee: 9 },
  { id: 'gabes', fr: 'Gabès', ar: 'قابس', fee: 11 },
  { id: 'medenine', fr: 'Médenine', ar: 'مدنين', fee: 11 },
  { id: 'tataouine', fr: 'Tataouine', ar: 'تطاوين', fee: 11 },
  { id: 'gafsa', fr: 'Gafsa', ar: 'قفصة', fee: 11 },
  { id: 'tozeur', fr: 'Tozeur', ar: 'توزر', fee: 11 },
  { id: 'kebili', fr: 'Kébili', ar: 'قبلي', fee: 11 }
];

const FREE_SHIPPING_FROM = 350;

module.exports = { GOVERNORATES, FREE_SHIPPING_FROM };
