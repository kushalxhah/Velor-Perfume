const INDIAN_REVIEWERS = [
  { name: 'Aarav Sharma', city: 'Mumbai' },
  { name: 'Priya Nair', city: 'Bengaluru' },
  { name: 'Rohan Deshmukh', city: 'Pune' },
  { name: 'Ananya Iyer', city: 'Chennai' },
  { name: 'Kabir Malhotra', city: 'New Delhi' },
  { name: 'Meera Kapoor', city: 'Jaipur' },
  { name: 'Vikramaditya Rao', city: 'Hyderabad' },
  { name: 'Diya Chatterjee', city: 'Kolkata' },
  { name: 'Arjun Verma', city: 'Chandigarh' },
  { name: 'Ishita Kulkarni', city: 'Ahmedabad' },
];

const PRODUCT_TEMPLATES = [
  (p) => `The opening of ${p} feels effortlessly refined and stays rich on skin all evening.`,
  (p) => `Wore ${p} to a wedding reception in Mumbai and received compliments all night.`,
  (p) => `${p} has remarkable longevity—I can still smell the base notes the next morning.`,
  (p) => `The crystal flacon looks stunning on my vanity and ${p} smells truly bespoke.`,
  (p) => `Balanced, smooth, and never overpowering. ${p} is now my signature daily scent.`,
];

const RATING_POOL = [5, 4.5, 4, 4.8, 4.7, 4.2, 4.9, 4.3];

export function formatStars(rating) {
  const full = Math.round(Number(rating) || 5);
  return '★'.repeat(Math.min(5, Math.max(1, full))) + '☆'.repeat(Math.max(0, 5 - full));
}

export function getProductReviews(product) {
  if (!product) return [];
  const name = product.name || 'this fragrance';
  const seed = String(product.id || name)
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  return Array.from({ length: 5 }, (_, idx) => {
    const reviewer = INDIAN_REVIEWERS[(seed + idx * 2) % INDIAN_REVIEWERS.length];
    const rating = RATING_POOL[(seed + idx * 3) % RATING_POOL.length];
    return {
      id: `${product.id}-rev-${idx}`,
      author: reviewer.name,
      city: reviewer.city,
      rating,
      text: PRODUCT_TEMPLATES[idx](name),
    };
  });
}

export const GENERAL_REVIEWS = [
  {
    id: 'gen-1',
    author: 'Aarav Sharma',
    city: 'Mumbai',
    perfume: 'Velor Noir',
    rating: 5,
    text: 'The depth of Velor Noir is unmatched. Smooth smoked oud that lasts well past 14 hours in humid weather.',
  },
  {
    id: 'gen-2',
    author: 'Priya Nair',
    city: 'Bengaluru',
    perfume: 'Velor Sakura',
    rating: 4.5,
    text: 'Delicate cherry blossom without being overly sweet. The faceted glass bottle feels like a piece of art.',
  },
  {
    id: 'gen-3',
    author: 'Kabir Malhotra',
    city: 'New Delhi',
    perfume: 'Quintet 5-Pack Box',
    rating: 4.8,
    text: 'Ordered the 5-pack collector box for gifting. The packaging, sillage, and presentation felt truly five-star.',
  },
  {
    id: 'gen-4',
    author: 'Ananya Iyer',
    city: 'Chennai',
    perfume: 'Velor Jasmin',
    rating: 4,
    text: 'Fresh mogra and creamy sandalwood done with modern French elegance. My absolute favourite evening scent.',
  },
  {
    id: 'gen-5',
    author: 'Rohan Deshmukh',
    city: 'Pune',
    perfume: 'Velor Ice',
    rating: 4.7,
    text: 'Crisp, clean, and refreshing for office days. Two sprays in the morning easily carry me through dinner.',
  },
  {
    id: 'gen-6',
    author: 'Meera Kapoor',
    city: 'Jaipur',
    perfume: 'Velor Amber',
    rating: 4.6,
    text: 'Warm golden amber and vanilla that feels cosy yet regal. Every detail from cap to sprayer feels luxurious.',
  },
  {
    id: 'gen-7',
    author: 'Vikramaditya Rao',
    city: 'Hyderabad',
    perfume: 'Velor Spice',
    rating: 4.9,
    text: 'Rich saffron and cardamom notes that stand out immediately. Easily rivals designer bottles twice the price.',
  },
  {
    id: 'gen-8',
    author: 'Diya Chatterjee',
    city: 'Kolkata',
    perfume: 'Velor Lavender',
    rating: 4.2,
    text: 'Calming, powdery, and sophisticated. VELOR has completely replaced my usual imported perfumes.',
  },
];
