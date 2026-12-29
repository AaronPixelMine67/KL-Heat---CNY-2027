export type ShopCategory =
  | 'fashion'
  | 'food'
  | 'cafe'
  | 'beauty'
  | 'tech'
  | 'sports'
  | 'lifestyle'
  | 'cinema';

export interface ShopItem {
  id: string;
  name: string;
  price: number;
  category: ShopCategory;
  colorHex: number;
  effect: 'heal' | 'armor' | 'ammo' | 'gift';
  effectValue: number;
  effectLabel: string;
  description: string;
}

const BRAND_OVERRIDES: Record<string, ShopItem[]> = {
  'BAK KWA HOUSE': [
    { id: 'bakkwa_pack', name: 'Charcoal Bak Kwa (500g)', price: 68, category: 'food', colorHex: 0xb91c1c, effect: 'heal', effectValue: 55, effectLabel: '+55 HP', description: 'Smoky sweet festive slices in red gift box.' },
    { id: 'bakkwa_tin', name: 'Golden Prosperity Tin', price: 118, category: 'food', colorHex: 0xd97706, effect: 'heal', effectValue: 90, effectLabel: '+90 HP', description: 'CNY embossed collector tin packed with floss & pork jerky.' },
    { id: 'bakkwa_floss', name: 'Crispy Pork Floss Jar', price: 32, category: 'food', colorHex: 0xf59e0b, effect: 'heal', effectValue: 30, effectLabel: '+30 HP', description: 'Crunchy golden topping jar.' },
  ],
  'ROAST DUCK KL': [
    { id: 'roast_duck_half', name: 'Crispy Roast Duck Set', price: 38, category: 'food', colorHex: 0x9a3412, effect: 'heal', effectValue: 50, effectLabel: '+50 HP', description: 'Served with fragrant rice & plum sauce.' },
    { id: 'roast_platter', name: 'Reunion BBQ Platter', price: 96, category: 'food', colorHex: 0xdc2626, effect: 'heal', effectValue: 100, effectLabel: 'Full HP', description: 'Duck, char siew & siew yoke feast.' },
    { id: 'roast_soup', name: 'Herbal Duck Soup', price: 18, category: 'food', colorHex: 0xca8a04, effect: 'heal', effectValue: 28, effectLabel: '+28 HP', description: 'Warm tonic broth with red dates.' },
  ],
  'PINEAPPLE TARTS': [
    { id: 'tart_gold', name: 'Golden Ingot Tarts', price: 42, category: 'food', colorHex: 0xfbbf24, effect: 'heal', effectValue: 40, effectLabel: '+40 HP', description: 'Buttery melt-in-mouth CNY favorite.' },
    { id: 'tart_hamper', name: 'CNY Cookie Gift Box', price: 88, category: 'food', colorHex: 0xdc2626, effect: 'gift', effectValue: 1, effectLabel: 'CNY Gift', description: 'Assorted love letters, kuih bangkit & tarts.' },
    { id: 'tart_almond', name: 'Almond Crisp Jar', price: 28, category: 'food', colorHex: 0xd97706, effect: 'heal', effectValue: 26, effectLabel: '+26 HP', description: 'Roasted almond slices in a red lid jar.' },
  ],
  'PAPER LANTERNS': [
    { id: 'lant_silk', name: 'Silk Red Palace Lantern', price: 48, category: 'lifestyle', colorHex: 0xef4444, effect: 'gift', effectValue: 1, effectLabel: 'Decor Gift', description: 'Classic embroidered lantern with gold tassel.' },
    { id: 'lant_pair', name: 'Twin Gold-Trim Lanterns', price: 85, category: 'lifestyle', colorHex: 0xf59e0b, effect: 'gift', effectValue: 1, effectLabel: 'Decor Gift', description: 'Lucky matching pair for prosperity.' },
    { id: 'lant_couplet', name: 'Hand-Brushed Chunlian', price: 26, category: 'lifestyle', colorHex: 0x991b1b, effect: 'gift', effectValue: 1, effectLabel: 'Decor Gift', description: 'Gold calligraphy doorway banner set.' },
  ],
  'SILK & QIPAO': [
    { id: 'qipao_red', name: 'Crimson Brocade Qipao', price: 168, category: 'fashion', colorHex: 0xdc2626, effect: 'armor', effectValue: 55, effectLabel: '+55 Armor', description: 'Tailored satin CNY edition with gold buttons.' },
    { id: 'qipao_tang', name: 'Gold Tang Suit Jacket', price: 148, category: 'fashion', colorHex: 0xf59e0b, effect: 'armor', effectValue: 50, effectLabel: '+50 Armor', description: 'Embroidered mandarin collar festive jacket.' },
    { id: 'qipao_scarf', name: 'Lucky Silk Scarf', price: 48, category: 'fashion', colorHex: 0xbe123c, effect: 'gift', effectValue: 1, effectLabel: 'Style Gift', description: 'Peony-print woven silk scarf.' },
  ],
  'JADE & CHARMS': [
    { id: 'jade_bangle', name: 'Imperial Jade Bangle', price: 240, category: 'lifestyle', colorHex: 0x10b981, effect: 'armor', effectValue: 70, effectLabel: '+70 Armor', description: 'Carved green jadeite blessing bangle.' },
    { id: 'jade_charm', name: 'Red Knot Luck Charm', price: 28, category: 'lifestyle', colorHex: 0xdc2626, effect: 'gift', effectValue: 1, effectLabel: 'Luck Gift', description: 'Hand-braided knot with brass coin.' },
    { id: 'jade_piyao', name: 'Gold Pi Yao Pendant', price: 160, category: 'lifestyle', colorHex: 0xfbbf24, effect: 'gift', effectValue: 1, effectLabel: 'Luck Gift', description: 'Traditional wealth-attracting charm.' },
  ],
  'ORIENTAL KOPI': [
    { id: 'ok_kopi', name: 'Oriental Cham & Polo Bun', price: 18, category: 'cafe', colorHex: 0x92400e, effect: 'heal', effectValue: 35, effectLabel: '+35 HP', description: 'Rich buttered polo bun with hot cham.' },
    { id: 'ok_tart', name: 'Golden Egg Tart Box (6pc)', price: 32, category: 'cafe', colorHex: 0xfbbf24, effect: 'heal', effectValue: 52, effectLabel: '+52 HP', description: 'Flaky thick-crust bakery signature.' },
    { id: 'ok_tin', name: 'CNY Kopi Gift Tin', price: 58, category: 'cafe', colorHex: 0xb91c1c, effect: 'gift', effectValue: 1, effectLabel: 'CNY Gift', description: 'White coffee sachets in festive red tin.' },
  ],
  'STARBUCKS': [
    { id: 'sb_latte', name: 'CNY Prosperity Latte', price: 22, category: 'cafe', colorHex: 0x15803d, effect: 'heal', effectValue: 36, effectLabel: '+36 HP', description: 'Velvety espresso topped with golden drizzle.' },
    { id: 'sb_tumbler', name: 'Red Zodiac Tumbler', price: 128, category: 'cafe', colorHex: 0xdc2626, effect: 'gift', effectValue: 1, effectLabel: 'Collector', description: 'Limited 2027 stainless thermos mug.' },
    { id: 'sb_cake', name: 'Mandarin Cheesecake', price: 19, category: 'cafe', colorHex: 0xf97316, effect: 'heal', effectValue: 28, effectLabel: '+28 HP', description: 'Zesty orange glaze slice.' },
  ],
  'ZUS COFFEE': [
    { id: 'zus_gula', name: 'CEO Gula Melaka Latte', price: 13, category: 'cafe', colorHex: 0x1e3a8a, effect: 'heal', effectValue: 32, effectLabel: '+32 HP', description: 'Signature KL palm sugar iced latte.' },
    { id: 'zus_bundle', name: 'CNY Twin Cup Carrier', price: 26, category: 'cafe', colorHex: 0xdc2626, effect: 'heal', effectValue: 55, effectLabel: '+55 HP', description: 'Two iced drinks in a red festive bag.' },
    { id: 'zus_bean', name: 'House Roast Beans', price: 45, category: 'cafe', colorHex: 0x3b82f6, effect: 'gift', effectValue: 1, effectLabel: 'Pantry Gift', description: '250g roasted arabica bag.' },
  ],
  'APPLE': [
    { id: 'ap_buds', name: 'AirPods Red Case Ed.', price: 199, category: 'tech', colorHex: 0xef4444, effect: 'ammo', effectValue: 100, effectLabel: 'Full Ammo', description: 'Spatial audio + tactical comms pack.' },
    { id: 'ap_power', name: 'MagSafe Power Pack', price: 149, category: 'tech', colorHex: 0xe2e8f0, effect: 'armor', effectValue: 40, effectLabel: '+40 Armor', description: 'Slim magnetic rapid charge battery.' },
    { id: 'ap_watch', name: 'Ultra Band · Crimson', price: 249, category: 'tech', colorHex: 0xb91c1c, effect: 'gift', effectValue: 1, effectLabel: 'Tech Gift', description: 'Festive red braided loop edition.' },
  ],
  'MR. DIY': [
    { id: 'diy_kit', name: 'Tactical Tool & Ammo Case', price: 65, category: 'lifestyle', colorHex: 0xfacc15, effect: 'ammo', effectValue: 100, effectLabel: 'Full Ammo', description: 'Heavy-duty utility box with full reload.' },
    { id: 'diy_lantern', name: 'LED Red Lantern String', price: 29, category: 'lifestyle', colorHex: 0xef4444, effect: 'gift', effectValue: 1, effectLabel: 'Decor Gift', description: 'Warm festive indoor/outdoor fairy string.' },
    { id: 'diy_medkit', name: 'Home First-Aid Kit', price: 34, category: 'lifestyle', colorHex: 0x10b981, effect: 'heal', effectValue: 60, effectLabel: '+60 HP', description: 'Bandages, antiseptic & pain relief.' },
  ],
};

const CATEGORY_DEFAULTS: Record<ShopCategory, ShopItem[]> = {
  fashion: [
    { id: 'fash_jacket', name: 'Festive Crimson Jacket', price: 118, category: 'fashion', colorHex: 0xdc2626, effect: 'armor', effectValue: 45, effectLabel: '+45 Armor', description: 'Padded streetwear jacket for KL nights.' },
    { id: 'fash_tee', name: 'CNY Limited Tee', price: 59, category: 'fashion', colorHex: 0xf59e0b, effect: 'armor', effectValue: 25, effectLabel: '+25 Armor', description: 'Breathable cotton graphic edition.' },
    { id: 'fash_tote', name: 'Gold-Trim Tote Bag', price: 78, category: 'fashion', colorHex: 0x991b1b, effect: 'gift', effectValue: 1, effectLabel: 'Style Gift', description: 'Spacious red festive shopping tote.' },
  ],
  food: [
    { id: 'food_set', name: 'CNY Prosperity Meal', price: 34, category: 'food', colorHex: 0xdc2626, effect: 'heal', effectValue: 55, effectLabel: '+55 HP', description: 'Chef special rice bowl & crispy side.' },
    { id: 'food_yeesang', name: 'Lucky Yee Sang Platter', price: 68, category: 'food', colorHex: 0xf59e0b, effect: 'heal', effectValue: 95, effectLabel: '+95 HP', description: 'Vibrant toss-for-prosperity festive dish.' },
    { id: 'food_drink', name: 'Iced Honey Mandarin', price: 12, category: 'food', colorHex: 0xf97316, effect: 'heal', effectValue: 22, effectLabel: '+22 HP', description: 'Refreshing sweet citrus cooler.' },
  ],
  cafe: [
    { id: 'cafe_latte', name: 'Signature Kopi / Latte', price: 16, category: 'cafe', colorHex: 0x92400e, effect: 'heal', effectValue: 32, effectLabel: '+32 HP', description: 'Freshly brewed aromatic roast.' },
    { id: 'cafe_boba', name: 'Brown Sugar Boba Cup', price: 15, category: 'cafe', colorHex: 0xd97706, effect: 'heal', effectValue: 28, effectLabel: '+28 HP', description: 'Chewy warm pearls with creamy milk.' },
    { id: 'cafe_pastry', name: 'Red Bean Pastry Box', price: 36, category: 'cafe', colorHex: 0xbe123c, effect: 'gift', effectValue: 1, effectLabel: 'CNY Gift', description: 'Flaky festive gift box of four.' },
  ],
  beauty: [
    { id: 'beauty_serum', name: 'Radiance Gift Set', price: 138, category: 'beauty', colorHex: 0xf43f5e, effect: 'heal', effectValue: 65, effectLabel: '+65 HP', description: 'Soothing botanical skin revival pack.' },
    { id: 'beauty_balm', name: 'Crimson Lip & Care Duo', price: 68, category: 'beauty', colorHex: 0xdc2626, effect: 'gift', effectValue: 1, effectLabel: 'Beauty Gift', description: 'Limited red-and-gold festive compact.' },
    { id: 'beauty_mask', name: 'Hydra Sheet Mask Pack', price: 35, category: 'beauty', colorHex: 0xfecdd3, effect: 'heal', effectValue: 35, effectLabel: '+35 HP', description: 'Refreshing cool-down pack for KL heat.' },
  ],
  tech: [
    { id: 'tech_ammo', name: 'Tactical Battery Rig', price: 88, category: 'tech', colorHex: 0x38bdf8, effect: 'ammo', effectValue: 100, effectLabel: 'Full Ammo', description: 'Refills equipped gear & weapon cells.' },
    { id: 'tech_shell', name: 'Carbon Kevlar Sleeve', price: 125, category: 'tech', colorHex: 0x334155, effect: 'armor', effectValue: 55, effectLabel: '+55 Armor', description: 'Reinforced impact-resistant protective gear.' },
    { id: 'tech_lamp', name: 'RGB Lantern Desk Lamp', price: 59, category: 'tech', colorHex: 0xef4444, effect: 'gift', effectValue: 1, effectLabel: 'Tech Gift', description: 'USB-C glowing festive mini lantern.' },
  ],
  sports: [
    { id: 'sport_vest', name: 'Pro Shield Windbreaker', price: 139, category: 'sports', colorHex: 0x2563eb, effect: 'armor', effectValue: 60, effectLabel: '+60 Armor', description: 'Tough weatherproof athletic armor layer.' },
    { id: 'sport_shoes', name: 'Crimson Lunar Runners', price: 189, category: 'sports', colorHex: 0xdc2626, effect: 'gift', effectValue: 1, effectLabel: 'Collector', description: 'CNY 2027 gold-swoosh edition sneakers.' },
    { id: 'sport_iso', name: 'Electrolyte Recovery Pack', price: 24, category: 'sports', colorHex: 0x10b981, effect: 'heal', effectValue: 45, effectLabel: '+45 HP', description: 'Fast hydration & stamina boost.' },
  ],
  lifestyle: [
    { id: 'life_hamper', name: 'CNY Prosperity Hamper', price: 128, category: 'lifestyle', colorHex: 0xdc2626, effect: 'gift', effectValue: 1, effectLabel: 'CNY Gift', description: 'Gold basket with tea, cookies & mandarin.' },
    { id: 'life_kit', name: 'Travel Care Essentials', price: 42, category: 'lifestyle', colorHex: 0x0ea5e9, effect: 'heal', effectValue: 50, effectLabel: '+50 HP', description: 'Handy med & refreshment kit.' },
    { id: 'life_box', name: 'Utility Supply Pack', price: 75, category: 'lifestyle', colorHex: 0xf59e0b, effect: 'ammo', effectValue: 100, effectLabel: 'Full Ammo', description: 'Complete refill bundle for the street.' },
  ],
  cinema: [
    { id: 'cin_ticket', name: 'CNY Blockbuster Ticket', price: 28, category: 'cinema', colorHex: 0xb91c1c, effect: 'gift', effectValue: 1, effectLabel: 'Pass Gift', description: 'Prime hall seat for the festive premiere.' },
    { id: 'cin_combo', name: 'Caramel Popcorn Combo', price: 24, category: 'cinema', colorHex: 0xfbbf24, effect: 'heal', effectValue: 42, effectLabel: '+42 HP', description: 'Jumbo tub & large iced soda.' },
    { id: 'cin_bucket', name: 'Gold Lantern Collector Tub', price: 58, category: 'cinema', colorHex: 0xf59e0b, effect: 'gift', effectValue: 1, effectLabel: 'Collector', description: 'Light-up CNY souvenir popcorn bucket.' },
  ],
};

export function getShopItemsForStore(storeName: string, category: ShopCategory): ShopItem[] {
  const key = storeName.toUpperCase();
  const base = BRAND_OVERRIDES[key] ?? CATEGORY_DEFAULTS[category] ?? CATEGORY_DEFAULTS.lifestyle;
  const slug = key.replace(/[^A-Z0-9]+/g, '_').toLowerCase();
  return base.map((item) => ({
    ...item,
    id: `${slug}__${item.id}`,
  }));
}
