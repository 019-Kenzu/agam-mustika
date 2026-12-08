import badakImg from '../assets/badak.jpeg';
import bangladeshImg from '../assets/bangladeshjpeg.jpeg';
import canaiImg from '../assets/canai.jpeg';
import csteakImg from '../assets/csteak.jpeg';
import estehImg from '../assets/esteh.jpeg';
import jusImg from '../assets/jus.jpeg';
import katsuImg from '../assets/katsu.jpeg';
import mentaiImg from '../assets/mentai.jpeg';
import nasgorImg from '../assets/nasgorjpeg.jpeg';
import paketImg from '../assets/paket.jpeg';
import stmjImg from '../assets/stmj.jpeg';
import taichanImg from '../assets/taichan.jpeg';
import tehtarikImg from '../assets/tehtarik.jpeg';

export const PRODUCTS = [
  {
    id: 'main-01',
    name: 'Mie Bangladesh Agam',
    category: 'main-course',
    price: 28000,
    promoBadge: 'Best Seller',
    isFavorite: true,
    available: true,
    description:
      'Signature spiced Acehnese-style stir-fried noodles cooked with rich house seasoning and runny egg.',
    image: bangladeshImg,
    options: ['Sedang', 'Pedas', 'Extra Telur (+5k)'],
  },
  {
    id: 'main-02',
    name: 'Nasi Goreng Spesial',
    category: 'main-course',
    price: 32000,
    isFavorite: true,
    available: true,
    description:
      'Wok-tossed aromatic fried rice served with sunny-side egg, crackers, and house pickles.',
    image: nasgorImg,
    options: ['Tidak Pedas', 'Sedang', 'Pedas'],
  },
  {
    id: 'main-03',
    name: 'Chicken Katsu Curry',
    category: 'main-course',
    price: 38000,
    isFavorite: false,
    available: true,
    description:
      'Crispy golden breaded chicken cutlet over warm rice with savory Japanese-style sauce.',
    image: katsuImg,
    options: ['Original', 'Extra Sauce'],
  },
  {
    id: 'main-04',
    name: 'Crispy Chicken Steak',
    category: 'main-course',
    price: 42000,
    promoBadge: 'Chef Pick',
    isFavorite: false,
    available: true,
    description:
      'Tender crispy chicken fillet served with potato wedges, sautéed vegetables, and blackpepper gravy.',
    image: csteakImg,
    options: ['Blackpepper', 'Mushroom Sauce'],
  },
  {
    id: 'main-05',
    name: 'Salmon & Chicken Mentai',
    category: 'main-course',
    price: 36000,
    isFavorite: true,
    available: true,
    description:
      'Warm seasoned rice topped with torched creamy mentai sauce and nori flakes.',
    image: mentaiImg,
    options: ['Original', 'Spicy Mentai'],
  },
  {
    id: 'main-06',
    name: 'Paket Hemat Agam',
    category: 'main-course',
    price: 45000,
    originalPrice: 52000,
    promoBadge: '15% Off',
    isFavorite: false,
    available: true,
    description:
      'Complete meal combo with rice, crispy main protein, sambal, and iced tea.',
    image: paketImg,
    options: ['Pedas', 'Tidak Pedas'],
  },
  {
    id: 'snack-01',
    name: 'Sate Taichan',
    category: 'snacks',
    price: 30000,
    promoBadge: 'Best Seller',
    isFavorite: true,
    available: true,
    description:
      'Grilled marinated chicken skewers served with fiery sambal taichan and fresh lime.',
    image: taichanImg,
    options: ['Pedas', 'Pisah Sambal'],
  },
  {
    id: 'snack-02',
    name: 'Roti Canai',
    category: 'snacks',
    price: 22000,
    isFavorite: false,
    available: true,
    description:
      'Flaky pan-grilled flatbread served warm with savory curry dip or sweet condensed milk.',
    image: canaiImg,
    options: ['Kari', 'Susu & Gula', 'Coklat Keju (+5k)'],
  },
  {
    id: 'non-coffee-01',
    name: 'Teh Tarik',
    category: 'non-coffee',
    price: 22000,
    isFavorite: true,
    available: true,
    description:
      'Silky pulled black tea blended with creamy condensed milk for a rich, frothy finish.',
    image: tehtarikImg,
    options: ['Iced', 'Hot', 'Less Sugar'],
  },
  {
    id: 'non-coffee-02',
    name: 'STMJ Hangat',
    category: 'non-coffee',
    price: 25000,
    isFavorite: false,
    available: true,
    description:
      'Traditional warming blend of fresh milk, free-range egg yolk, wild honey, and crushed ginger.',
    image: stmjImg,
    options: ['Hot', 'Extra Jahe'],
  },
  {
    id: 'non-coffee-03',
    name: 'Es Teh Manis',
    category: 'non-coffee',
    price: 12000,
    isFavorite: false,
    available: true,
    description:
      'Freshly brewed Indonesian black tea served chilled over crystal ice.',
    image: estehImg,
    options: ['Iced', 'Less Sugar', 'No Sugar'],
  },
  {
    id: 'non-coffee-04',
    name: 'Badak Sarsaparilla',
    category: 'non-coffee',
    price: 18000,
    isFavorite: false,
    available: true,
    description:
      'Classic North Sumatran sparkling sarsaparilla served ice-cold.',
    image: badakImg,
    options: ['Iced', 'Bottle + Glass'],
  },
  {
    id: 'non-coffee-05',
    name: 'Fresh Seasonal Juice',
    category: 'non-coffee',
    price: 24000,
    isFavorite: false,
    available: true,
    description:
      'Cold-pressed daily selection of fresh tropical fruits with no artificial syrup.',
    image: jusImg,
    options: ['Normal Sugar', 'Less Sugar', 'No Ice'],
  },
];
