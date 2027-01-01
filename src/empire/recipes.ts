import type { BlendSpec, EmpireSave, IngredientId, ShopUpgrade } from './types';

export const INGREDIENT_META: Record<IngredientId, { label: string; buyPrice: number; icon: string; desc: string }> = {
  assam: { label: 'Assam Kadak', buyPrice: 20, icon: '🍵', desc: 'Bold base tea leaf' },
  darjeeling: { label: 'Darjeeling Gold', buyPrice: 38, icon: '🌿', desc: 'Premium floral base' },
  adrak: { label: 'Fresh Adrak', buyPrice: 18, icon: '🫚', desc: 'Spicy kick (+₹35)' },
  elaichi: { label: 'Green Elaichi', buyPrice: 28, icon: '🌱', desc: 'Sweet aroma (+₹55)' },
  kesar: { label: 'Kashmiri Kesar', buyPrice: 75, icon: '✨', desc: 'Royal saffron (+₹120)' },
  rose: { label: 'Gulab Petal', buyPrice: 40, icon: '🌹', desc: 'Refreshing vibe (+₹70)' },
  chili: { label: 'Desi Chili', buyPrice: 32, icon: '🌶️', desc: 'Fire rush (+₹65)' },
  butter: { label: 'Malai Butter', buyPrice: 30, icon: '🧈', desc: 'Smooth creamy (+₹50)' }
};

export const BLENDS: BlendSpec[] = [
  { id: 'assam_plain', name: 'Gali Kadak', base: 'assam', addon: 'none', pricePerCup: 65, qualityStars: 1, effectTag: 'Classic', colorHex: '#9e5b2e' },
  { id: 'assam_adrak', name: 'Dilli Adrak', base: 'assam', addon: 'adrak', pricePerCup: 105, qualityStars: 2, effectTag: 'Energizing', colorHex: '#c27a34' },
  { id: 'assam_elaichi', name: 'Nawab Elaichi', base: 'assam', addon: 'elaichi', pricePerCup: 130, qualityStars: 3, effectTag: 'Relaxing', colorHex: '#5ea864' },
  { id: 'assam_chili', name: 'CP Fire Twist', base: 'assam', addon: 'chili', pricePerCup: 145, qualityStars: 3, effectTag: 'Wild Kick', colorHex: '#d9482e' },
  { id: 'assam_butter', name: 'Bun Maska Cup', base: 'assam', addon: 'butter', pricePerCup: 120, qualityStars: 2, effectTag: 'Creamy', colorHex: '#e0b868' },
  { id: 'darj_rose', name: 'Gulab Haze', base: 'darjeeling', addon: 'rose', pricePerCup: 175, qualityStars: 4, effectTag: 'Romantic', colorHex: '#e85f8c' },
  { id: 'darj_elaichi', name: 'Hauz Khas Mint', base: 'darjeeling', addon: 'elaichi', pricePerCup: 185, qualityStars: 4, effectTag: 'Chilled', colorHex: '#3ec7a6' },
  { id: 'darj_kesar', name: 'Saffron Rocket', base: 'darjeeling', addon: 'kesar', pricePerCup: 265, qualityStars: 5, effectTag: 'Royal High', colorHex: '#f5b01e' },
  { id: 'assam_kesar', name: 'Shahi Kulhad', base: 'assam', addon: 'kesar', pricePerCup: 225, qualityStars: 4, effectTag: 'VIP Gold', colorHex: '#e59a1a' }
];

export function getBlend(id: string): BlendSpec {
  return BLENDS.find((b) => b.id === id) || BLENDS[0];
}

export function findBlend(base: 'assam' | 'darjeeling', addon: IngredientId | 'none'): BlendSpec {
  return (
    BLENDS.find((b) => b.base === base && b.addon === addon) ||
    BLENDS.find((b) => b.base === base && b.addon === 'none') ||
    BLENDS[0]
  );
}

export const INITIAL_UPGRADES: ShopUpgrade[] = [
  { id: 'pot_4', title: 'Clay Planter #4', desc: 'Extra herb grow pot in kitchen', cost: 260, owned: false },
  { id: 'pot_5', title: 'Clay Planter #5', desc: 'Max herb grow capacity', cost: 420, owned: false },
  { id: 'fast_kettle', title: 'Turbo Brass Kettle', desc: '2× brew speed & +1 bonus cup/batch', cost: 520, owned: false },
  { id: 'skateboard', title: 'Cruiser Board', desc: '1.8× street delivery speed!', cost: 340, owned: false },
  { id: 'helper', title: 'Chhotu Helper', desc: 'Auto-waters your herb planters!', cost: 680, owned: false },
  { id: 'neon_sign', title: 'Golden Signboard', desc: '+25% bigger customer order tips!', cost: 850, owned: false }
];

export const REP_TITLES = [
  'Gali Vendor',
  'Chhat Hustler',
  'Mohalla Star',
  'CP Boss',
  'Old Delhi King',
  'Dilli Emperor'
];

export const CUSTOMER_PROFILES = [
  { id: 'rohan', name: 'Rohan Bhai', locationLabel: 'Chai Adda Corner', x: -3.6, z: -11.5, rotY: 0.25, shirtHex: '#0284c7', favoriteEffect: 'Energizing' },
  { id: 'priya', name: 'Priya Didi', locationLabel: 'Metro Gate Bench', x: 18, z: -14, rotY: -0.6, shirtHex: '#db2777', favoriteEffect: 'Royal High' },
  { id: 'sunny', name: 'Sunny Gym', locationLabel: 'Haveli Courtyard', x: -24, z: -32, rotY: 0.8, shirtHex: '#ea580c', favoriteEffect: 'Wild Kick' },
  { id: 'sharma', name: 'Sharma Uncle', locationLabel: 'Bazaar Arch', x: 6, z: -34, rotY: 0.0, shirtHex: '#f59e0b', favoriteEffect: 'Relaxing' },
  { id: 'neha', name: 'Neha DU', locationLabel: 'Neem Tree Shade', x: 26, z: -30, rotY: -1.1, shirtHex: '#16a34a', favoriteEffect: 'Romantic' }
];

const SAVE_KEY = 'dilli_chai_lab_save_v1';

export function createDefaultSave(): EmpireSave {
  return {
    cash: 520,
    xp: 0,
    repLevel: 1,
    day: 1,
    timeMinutes: 17 * 60 + 20, // Golden-hour 5:20 PM Delhi vibe!
    ingredients: {
      assam: 6,
      darjeeling: 2,
      adrak: 4,
      elaichi: 2,
      kesar: 1,
      rose: 1,
      chili: 1,
      butter: 1
    },
    kulhads: 12,
    bulkBlendId: null,
    bulkCups: 0,
    packedStock: { assam_adrak: 2 },
    discoveredBlends: ['assam_plain', 'assam_adrak'],
    upgrades: {
      pot_4: false,
      pot_5: false,
      fast_kettle: false,
      skateboard: false,
      helper: false,
      neon_sign: false
    },
    dealsCompleted: 0,
    weather: 'sunny'
  };
}

export function loadEmpireSave(): EmpireSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<EmpireSave>;
    const def = createDefaultSave();
    return {
      ...def,
      ...parsed,
      ingredients: { ...def.ingredients, ...(parsed.ingredients || {}) },
      upgrades: { ...def.upgrades, ...(parsed.upgrades || {}) },
      packedStock: { ...(parsed.packedStock || def.packedStock) }
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistEmpireSave(s: EmpireSave): void {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

export const ORDER_TEMPLATES = [
  'Bhai {qty}x {blend} chahiye {loc} pe! ₹{price} dunga.',
  'Oye! Mood bana de — {qty}x {blend} le aa {loc} pe. ₹{price} pakka!',
  'Urgent order dost! {qty}x {blend} pack karke aa ja {loc}. ₹{price} cash!'
];
