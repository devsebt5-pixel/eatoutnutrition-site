// 1. COMPLETE CHICK-FIL-A NUTRITION & 2026 ESTIMATED PRICE DATASET (52 Items)
const MENU_DATA = [
  // Entrees (11)
  { id: 'cfa-sand', name: 'Chick-fil-A Chicken Sandwich', cat: 'Entrees', cal: 440, pro: 28, carb: 40, fat: 19, sug: 5, sod: 1350, price: 5.49, gf: false, isSandwich: true },
  { id: 'spicy-sand', name: 'Spicy Chicken Sandwich', cat: 'Entrees', cal: 460, pro: 28, carb: 41, fat: 19, sug: 5, sod: 1620, price: 5.89, gf: false, isSandwich: true },
  { id: 'deluxe-sand', name: 'Chick-fil-A Deluxe Sandwich w/ American', cat: 'Entrees', cal: 500, pro: 32, carb: 42, fat: 23, sug: 6, sod: 1650, price: 6.29, gf: false, isSandwich: true },
  { id: 'grilled-sand', name: 'Grilled Chicken Sandwich', cat: 'Entrees', cal: 390, pro: 28, carb: 44, fat: 12, sug: 11, sod: 770, price: 6.99, gf: false, isSandwich: true },
  { id: 'grilled-club', name: 'Grilled Chicken Club w/ Colby Jack', cat: 'Entrees', cal: 520, pro: 37, carb: 45, fat: 22, sug: 11, sod: 1130, price: 8.49, gf: false, isSandwich: true },
  { id: 'nug-8', name: 'Chick-fil-A Nuggets (8-count)', cat: 'Entrees', cal: 250, pro: 27, carb: 11, fat: 11, sug: 1, sod: 1210, price: 5.69, gf: false },
  { id: 'nug-12', name: 'Chick-fil-A Nuggets (12-count)', cat: 'Entrees', cal: 380, pro: 40, carb: 16, fat: 17, sug: 1, sod: 1820, price: 8.19, gf: false },
  { id: 'gnug-8', name: 'Grilled Nuggets (8-count)', cat: 'Entrees', cal: 130, pro: 25, carb: 1, fat: 3, sug: 1, sod: 440, price: 6.39, gf: true },
  { id: 'gnug-12', name: 'Grilled Nuggets (12-count)', cat: 'Entrees', cal: 200, pro: 38, carb: 2, fat: 4.5, sug: 1, sod: 660, price: 9.19, gf: true },
  { id: 'strips-3', name: 'Chick-n-Strips (3-count)', cat: 'Entrees', cal: 310, pro: 29, carb: 16, fat: 14, sug: 2, sod: 930, price: 5.89, gf: false },
  { id: 'strips-4', name: 'Chick-n-Strips (4-count)', cat: 'Entrees', cal: 410, pro: 39, carb: 21, fat: 19, sug: 2, sod: 1240, price: 7.49, gf: false },

  // Breakfast (7)
  { id: 'chkn-biscuit', name: 'Chick-fil-A Chicken Biscuit', cat: 'Breakfast', cal: 460, pro: 19, carb: 45, fat: 23, sug: 4, sod: 1510, price: 4.49, gf: false },
  { id: 'spicy-biscuit', name: 'Spicy Chicken Biscuit', cat: 'Breakfast', cal: 430, pro: 18, carb: 43, fat: 21, sug: 4, sod: 1530, price: 4.79, gf: false },
  { id: 'minis-4', name: 'Chick-n-Minis (4-count)', cat: 'Breakfast', cal: 360, pro: 19, carb: 41, fat: 13, sug: 8, sod: 1050, price: 5.19, gf: false },
  { id: 'egg-white', name: 'Egg White Grill', cat: 'Breakfast', cal: 300, pro: 27, carb: 29, fat: 8, sug: 2, sod: 970, price: 5.49, gf: false },
  { id: 'hash-browns', name: 'Hash Browns', cat: 'Breakfast', cal: 270, pro: 3, carb: 23, fat: 18, sug: 0, sod: 460, price: 2.19, gf: true },
  { id: 'scramble-bowl', name: 'Hash Brown Scramble Bowl w/ Nuggets', cat: 'Breakfast', cal: 470, pro: 29, carb: 19, fat: 30, sug: 1, sod: 1270, price: 5.89, gf: false },
  { id: 'parfait', name: 'Greek Yogurt Parfait w/ Granola', cat: 'Breakfast', cal: 270, pro: 13, carb: 36, fat: 9, sug: 22, sod: 85, price: 4.99, gf: false },

  // Salads & Wraps (5 - Base macros without dressing)
  { id: 'cobb-nug', name: 'Cobb Salad w/ Nuggets (No Dressing)', cat: 'Salads & Wraps', cal: 510, pro: 40, carb: 28, fat: 27, sug: 6, sod: 1580, price: 10.49, gf: false, isSalad: true },
  { id: 'cobb-grilled', name: 'Cobb Salad w/ Grilled Filet (No Dressing)', cat: 'Salads & Wraps', cal: 380, pro: 40, carb: 18, fat: 17, sug: 5, sod: 920, price: 10.49, gf: true, isSalad: true },
  { id: 'market-salad', name: 'Market Salad w/ Grilled Filet (No Dressing)', cat: 'Salads & Wraps', cal: 340, pro: 28, carb: 26, fat: 15, sug: 14, sod: 620, price: 10.49, gf: true, isSalad: true },
  { id: 'southwest-salad', name: 'Spicy Southwest Salad w/ Grilled Chicken (No Dressing)', cat: 'Salads & Wraps', cal: 450, pro: 33, carb: 31, fat: 21, sug: 7, sod: 1050, price: 10.69, gf: true, isSalad: true },
  { id: 'cool-wrap', name: 'Grilled Chicken Cool Wrap (No Dressing)', cat: 'Salads & Wraps', cal: 350, pro: 42, carb: 29, fat: 13, sug: 3, sod: 960, price: 8.79, gf: false, isSalad: true },

  // Sides (9)
  { id: 'fries-sm', name: 'Waffle Potato Fries (Small)', cat: 'Sides', cal: 320, pro: 4, carb: 37, fat: 18, sug: 0, sod: 190, price: 2.69, gf: true },
  { id: 'fries-md', name: 'Waffle Potato Fries (Medium)', cat: 'Sides', cal: 420, pro: 5, carb: 45, fat: 24, sug: 0, sod: 240, price: 3.09, gf: true },
  { id: 'fries-lg', name: 'Waffle Potato Fries (Large)', cat: 'Sides', cal: 600, pro: 7, carb: 66, fat: 35, sug: 0, sod: 350, price: 3.59, gf: true },
  { id: 'mac-sm', name: 'Mac & Cheese (Small)', cat: 'Sides', cal: 270, pro: 12, carb: 18, fat: 17, sug: 3, sod: 680, price: 3.79, gf: false },
  { id: 'mac-md', name: 'Mac & Cheese (Medium)', cat: 'Sides', cal: 450, pro: 19, carb: 29, fat: 29, sug: 5, sod: 1120, price: 4.79, gf: false },
  { id: 'kale-crunch', name: 'Kale Crunch Side', cat: 'Sides', cal: 170, pro: 4, carb: 13, fat: 12, sug: 8, sod: 250, price: 2.89, gf: true },
  { id: 'fruit-cup', name: 'Fruit Cup (Medium)', cat: 'Sides', cal: 70, pro: 1, carb: 17, fat: 0, sug: 14, sod: 0, price: 4.19, gf: true },
  { id: 'noodle-soup', name: 'Chicken Noodle Soup (Medium)', cat: 'Sides', cal: 170, pro: 10, carb: 20, fat: 5, sug: 2, sod: 1090, price: 4.49, gf: false },
  { id: 'side-salad', name: 'Side Salad (No Dressing)', cat: 'Sides', cal: 160, pro: 5, carb: 15, fat: 9, sug: 3, sod: 170, price: 4.49, gf: true },

  // Sauces & Dressings (12)
  { id: 'sauce-cfa', name: 'Chick-fil-A Sauce', cat: 'Sauces & Dressings', cal: 140, pro: 0, carb: 7, fat: 13, sug: 6, sod: 170, price: 0.00, gf: true },
  { id: 'sauce-poly', name: 'Polynesian Sauce', cat: 'Sauces & Dressings', cal: 110, pro: 0, carb: 13, fat: 6, sug: 12, sod: 210, price: 0.00, gf: true },
  { id: 'sauce-hm', name: 'Honey Mustard Sauce', cat: 'Sauces & Dressings', cal: 50, pro: 0, carb: 10, fat: 1, sug: 9, sod: 150, price: 0.00, gf: true },
  { id: 'sauce-ranch', name: 'Garden Herb Ranch Sauce', cat: 'Sauces & Dressings', cal: 140, pro: 1, carb: 1, fat: 15, sug: 1, sod: 220, price: 0.00, gf: true },
  { id: 'sauce-buffalo', name: 'Zesty Buffalo Sauce', cat: 'Sauces & Dressings', cal: 25, pro: 0, carb: 1, fat: 2.5, sug: 0, sod: 570, price: 0.00, gf: true },
  { id: 'sauce-bbq', name: 'Barbeque Sauce', cat: 'Sauces & Dressings', cal: 45, pro: 0, carb: 11, fat: 0, sug: 9, sod: 220, price: 0.00, gf: true },
  { id: 'sauce-sriracha', name: 'Sweet & Spicy Sriracha Sauce', cat: 'Sauces & Dressings', cal: 45, pro: 0, carb: 11, fat: 0, sug: 9, sod: 300, price: 0.00, gf: true },
  { id: 'sauce-hrbbq', name: 'Honey Roasted BBQ Sauce', cat: 'Sauces & Dressings', cal: 60, pro: 0, carb: 3, fat: 5, sug: 3, sod: 80, price: 0.00, gf: true },
  { id: 'dr-avocado', name: 'Avocado Lime Ranch Dressing', cat: 'Sauces & Dressings', cal: 310, pro: 2, carb: 3, fat: 32, sug: 2, sod: 530, price: 0.00, gf: true, isDressing: true },
  { id: 'dr-salsa', name: 'Creamy Salsa Dressing', cat: 'Sauces & Dressings', cal: 290, pro: 1, carb: 3, fat: 31, sug: 2, sod: 420, price: 0.00, gf: true, isDressing: true },
  { id: 'dr-italian', name: 'Light Italian Dressing', cat: 'Sauces & Dressings', cal: 25, pro: 0, carb: 3, fat: 1, sug: 2, sod: 420, price: 0.00, gf: true, isDressing: true },
  { id: 'dr-apple', name: 'Zesty Apple Cider Vinaigrette', cat: 'Sauces & Dressings', cal: 230, pro: 0, carb: 21, fat: 16, sug: 20, sod: 350, price: 0.00, gf: true, isDressing: true },

  // Drinks & Treats (8)
  { id: 'drink-lem', name: 'Chick-fil-A Lemonade (Medium)', cat: 'Drinks & Treats', cal: 220, pro: 0, carb: 59, fat: 0, sug: 55, sod: 15, price: 2.89, gf: true },
  { id: 'drink-dlem', name: 'Diet Lemonade (Medium)', cat: 'Drinks & Treats', cal: 50, pro: 0, carb: 14, fat: 0, sug: 10, sod: 15, price: 2.89, gf: true },
  { id: 'drink-sunjoy', name: 'Sunjoy 1/2 Sweet Tea 1/2 Lemonade (Med)', cat: 'Drinks & Treats', cal: 140, pro: 0, carb: 36, fat: 0, sug: 34, sod: 20, price: 2.89, gf: true },
  { id: 'drink-tea', name: 'Unsweetened Iced Tea (Medium)', cat: 'Drinks & Treats', cal: 0, pro: 0, carb: 0, fat: 0, sug: 0, sod: 10, price: 2.49, gf: true },
  { id: 'treat-frosted', name: 'Frosted Lemonade', cat: 'Drinks & Treats', cal: 330, pro: 6, carb: 66, fat: 6, sug: 64, sod: 140, price: 4.89, gf: true },
  { id: 'treat-shake', name: 'Cookies & Cream Milkshake', cat: 'Drinks & Treats', cal: 630, pro: 13, carb: 97, fat: 22, sug: 84, sod: 450, price: 4.99, gf: false },
  { id: 'treat-cookie', name: 'Chocolate Chunk Cookie', cat: 'Drinks & Treats', cal: 370, pro: 5, carb: 49, fat: 17, sug: 25, sod: 240, price: 1.99, gf: false },
  { id: 'treat-brownie', name: 'Chocolate Fudge Brownie', cat: 'Drinks & Treats', cal: 380, pro: 4, carb: 56, fat: 16, sug: 35, sod: 180, price: 2.49, gf: false }
];

// Catering Trays Dataset
const CATERING_DATA = [
  { id: 'cat-nug-sm', name: 'Chick-fil-A Nuggets Tray (Small - 64 ct)', serves: '8', price: 42.50, cal: 2000, qty: 0 },
  { id: 'cat-nug-md', name: 'Chick-fil-A Nuggets Tray (Medium - 120 ct)', serves: '15', price: 72.50, cal: 3750, qty: 1 },
  { id: 'cat-nug-lg', name: 'Chick-fil-A Nuggets Tray (Large - 200 ct)', serves: '25', price: 118.50, cal: 6250, qty: 0 },
  { id: 'cat-strips-md', name: 'Chick-n-Strips Tray (Medium - 45 ct)', serves: '15', price: 78.00, cal: 4650, qty: 0 },
  { id: 'cat-wrap-md', name: 'Chilled Grilled Chicken Cool Wrap Tray (Medium - 10 halves)', serves: '10', price: 54.50, cal: 1750, qty: 1 },
  { id: 'cat-mac-md', name: 'Mac & Cheese Tray (Medium)', serves: '10', price: 45.00, cal: 2700, qty: 1 },
  { id: 'cat-tea', name: 'Gallon Freshly-Brewed Iced Tea (Unsweetened)', serves: '10', price: 7.50, cal: 0, qty: 1 },
  { id: 'cat-lem', name: 'Gallon Chick-fil-A Lemonade', serves: '10', price: 14.50, cal: 1760, qty: 1 }
];

const PRESETS = {
  'high-protein': ['gnug-12', 'kale-crunch', 'sauce-buffalo'],
  'classic': ['cfa-sand', 'fries-md', 'sauce-cfa', 'drink-lem'],
  'keto': ['gnug-12', 'cobb-grilled', 'dr-avocado'],
  'gf': ['gnug-8', 'fries-md', 'fruit-cup', 'sauce-cfa']
};

const SECRET_MENU_BUILDS = [
  {
    id: 'buffalo-mac',
    name: 'Buffalo Chicken Mac & Cheese Bowl',
    tag: 'High-Protein Viral Hack',
    desc: 'Order a Medium Mac & Cheese, 8-count Nuggets (or Grilled Nuggets), and 1 packet of Zesty Buffalo Sauce. Chop or toss the chicken into the mac & cheese with Buffalo sauce.',
    ids: ['mac-md', 'nug-8', 'sauce-buffalo'],
    howToOrder: 'Ask for Medium Mac & Cheese + 8-ct Nuggets + Zesty Buffalo packet'
  },
  {
    id: 'grilled-buffalo-salad',
    name: 'Low-Calorie Spicy Buffalo Grilled Salad',
    tag: 'Under 350 Cal • 30g+ Protein',
    desc: 'Skip the heavy creamy dressings (310 cal) and toss a Market Salad w/ Grilled Filet with Zesty Buffalo Sauce (25 cal) and Light Italian (25 cal).',
    ids: ['market-salad', 'sauce-buffalo', 'dr-italian'],
    howToOrder: 'Market Salad (no dressing) + Zesty Buffalo + Light Italian'
  },
  {
    id: 'spicy-deluxe-club',
    name: 'Double-Protein Spicy Chicken & Nuggets Combo',
    tag: '55g Protein Power Meal',
    desc: 'Pair a Spicy Chicken Sandwich with 8-count Grilled Nuggets instead of fries for 55g protein and far less saturated fat.',
    ids: ['spicy-sand', 'gnug-8', 'sauce-hrbbq'],
    howToOrder: 'Spicy Chicken Sandwich + 8-ct Grilled Nuggets + Honey Roasted BBQ'
  },
  {
    id: 'keto-cobb-feast',
    name: 'Keto Cobb + Grilled Nuggets Feast',
    tag: 'Low-Carb • 65g Protein',
    desc: 'Combine a Cobb Salad w/ Grilled Filet, 8-count Grilled Nuggets, and Avocado Lime Ranch Dressing for a massive keto-friendly macro profile.',
    ids: ['cobb-grilled', 'gnug-8', 'dr-avocado'],
    howToOrder: 'Cobb Salad w/ Grilled Filet + 8-ct Grilled Nuggets + Avocado Lime Ranch'
  },
  {
    id: 'sunjoy-light',
    name: 'Skinny Sunjoy (Diet Arnold Palmer)',
    tag: 'Low-Sugar Drink Hack',
    desc: 'Mix Diet Lemonade with Unsweetened Iced Tea for the classic Sunjoy flavor at a fraction of the sugar and calories.',
    ids: ['drink-dlem', 'drink-tea'],
    howToOrder: 'Ask for half Diet Lemonade, half Unsweetened Iced Tea'
  },
  {
    id: 'breakfast-protein-box',
    name: 'Grilled Breakfast Protein Box',
    tag: 'Breakfast Hack • 40g Protein',
    desc: 'Order an Egg White Grill alongside a Greek Yogurt Parfait for a balanced, high-protein morning meal.',
    ids: ['egg-white', 'parfait'],
    howToOrder: 'Egg White Grill + Greek Yogurt Parfait'
  }
];

const SEASONAL_MENU_ITEMS = [
  {
    season: 'Spring / Summer',
    status: 'Returning Favorite',
    name: 'Peach Milkshake (Medium)',
    cal: 590, pro: 11, carb: 92, fat: 20, sug: 81, sod: 330, price: 4.99,
    desc: 'Hand-spun Icedream dessert mixed with real peach puree and topped with whipped cream and a cherry.'
  },
  {
    season: 'Spring / Summer',
    status: 'Limited Time',
    name: 'Cherry Berry & Sprite / Sunjoy (Medium)',
    cal: 170, pro: 0, carb: 44, fat: 0, sug: 42, sod: 35, price: 2.99,
    desc: 'Natural cherry, blueberry, and cranberry flavorings blended into Sprite, Lemonade, Iced Tea, or Sunjoy.'
  },
  {
    season: 'Summer / Fall',
    status: 'Limited Time',
    name: 'Pretzel Cheddar Club Sandwich (Grilled)',
    cal: 530, pro: 38, carb: 44, fat: 22, sug: 7, sod: 1380, price: 8.69,
    desc: 'Grilled chicken breast on a toasted pretzel bun with aged cheddar cheese, applewood smoked bacon, lettuce, tomato, and Dijon mustard.'
  },
  {
    season: 'Fall / Winter',
    status: 'Seasonal Classic',
    name: 'Chicken Tortilla Soup (Medium)',
    cal: 340, pro: 22, carb: 35, fat: 11, sug: 3, sod: 1120, price: 5.29,
    desc: 'Shredded chicken breast with navy and black beans, white corn, diced vegetables, and tortilla strips in a creamy spiced broth.'
  },
  {
    season: 'Winter / Holiday',
    status: 'Returning Favorite',
    name: 'Peppermint Chip Milkshake (Medium)',
    cal: 670, pro: 12, carb: 101, fat: 24, sug: 87, sod: 410, price: 4.99,
    desc: 'Icedream dessert hand-spun with peppermint bark chips and topped with whipped cream and a cherry.'
  }
];

const ITEM_IMAGE_MAP = {
  'cfa-sand': ['Chick-fil-A Chicken Sandwich.png', 'Chick-fil-A Chicken Sandwich calories and nutrition facts'],
  'spicy-sand': ['Spicy Chicken Sandwich.png', 'Chick-fil-A Spicy Chicken Sandwich nutrition and calories'],
  'deluxe-sand': ['Chick-fil-A Deluxe Sandwich.png', 'Chick-fil-A Deluxe Sandwich with American cheese nutrition'],
  'grilled-sand': ['Grilled Chicken Sandwich.png', 'Chick-fil-A Grilled Chicken Sandwich calories and protein'],
  'grilled-club': ['Chick-fil-A Grilled Chicken Club Sandwich.png', 'Chick-fil-A Grilled Chicken Club Sandwich with Colby Jack'],
  'nug-8': ['Chick-fil-A Nuggets.png', 'Chick-fil-A 8-count Nuggets calories and protein'],
  'nug-12': ['Chick-fil-A Nuggets.png', 'Chick-fil-A 12-count Nuggets nutrition facts'],
  'gnug-8': ['Grilled Nuggets.png', 'Chick-fil-A 8-count Grilled Nuggets high-protein nutrition'],
  'gnug-12': ['Grilled Nuggets.png', 'Chick-fil-A 12-count Grilled Nuggets low-calorie protein'],
  'strips-3': ['Chick-fil-A Chick-n-Strips.png', 'Chick-fil-A Chick-n-Strips 3-count nutrition and calories'],
  'strips-4': ['Chick-fil-A Chick-n-Strips.png', 'Chick-fil-A Chick-n-Strips 4-count nutrition facts'],
  'chkn-biscuit': ['Chick-fil-A® Chicken Biscuit.png', 'Chick-fil-A Chicken Biscuit breakfast nutrition'],
  'spicy-biscuit': ['Spicy Chicken Biscuit.png', 'Chick-fil-A Spicy Chicken Biscuit breakfast calories'],
  'minis-4': ['Chick-fil-A Chick-n-Minis.png', 'Chick-fil-A Chick-n-Minis 4-count breakfast nutrition'],
  'egg-white': ['Egg White Grill.png', 'Chick-fil-A Egg White Grill high-protein breakfast'],
  'hash-browns': ['Hash Browns.png', 'Chick-fil-A Hash Browns breakfast side calories'],
  'scramble-bowl': ['Hash Brown Scramble Bowl.png', 'Chick-fil-A Hash Brown Scramble Bowl with Nuggets'],
  'parfait': ['Berry Parfait.png', 'Chick-fil-A Greek Yogurt Parfait with Granola and berries'],
  'cobb-nug': ['Cobb Salad.png', 'Chick-fil-A Cobb Salad with Nuggets nutrition facts'],
  'cobb-grilled': ['Cobb Salad.png', 'Chick-fil-A Cobb Salad with Grilled Chicken Filet'],
  'market-salad': ['Market Salad.png', 'Chick-fil-A Market Salad with Grilled Chicken'],
  'southwest-salad': ['Spicy Southwest Salad.png', 'Chick-fil-A Spicy Southwest Salad nutrition'],
  'cool-wrap': ['Chick-fil-A Cool Wrap.png', 'Chick-fil-A Grilled Chicken Cool Wrap protein and calories'],
  'fries-sm': ['Chick-fil-A Waffle Potato Fries.png', 'Chick-fil-A Small Waffle Potato Fries nutrition'],
  'fries-md': ['Chick-fil-A Waffle Potato Fries.png', 'Chick-fil-A Medium Waffle Potato Fries calories'],
  'fries-lg': ['Chick-fil-A Waffle Potato Fries.png', 'Chick-fil-A Large Waffle Potato Fries nutrition facts'],
  'mac-sm': ['Mac & Cheese.png', 'Chick-fil-A Small Mac and Cheese nutrition'],
  'mac-md': ['Mac & Cheese.png', 'Chick-fil-A Medium Mac and Cheese calories and protein'],
  'kale-crunch': ['Kale Crunch Side.png', 'Chick-fil-A Kale Crunch Side salad nutrition'],
  'fruit-cup': ['Fruit Cup.png', 'Chick-fil-A Medium Fruit Cup calories and sugar'],
  'noodle-soup': ['Chicken Noodle Soup.png', 'Chick-fil-A Chicken Noodle Soup nutrition facts'],
  'side-salad': ['Side Salad.png', 'Chick-fil-A Side Salad nutrition and calories'],
  'drink-lem': ['beverages.jpg', 'Chick-fil-A Freshly-Squeezed Lemonade nutrition'],
  'drink-dlem': ['beverages.jpg', 'Chick-fil-A Diet Lemonade low-calorie drink'],
  'drink-sunjoy': ['beverages.jpg', 'Chick-fil-A Sunjoy half sweet tea half lemonade'],
  'drink-tea': ['beverages.jpg', 'Chick-fil-A Unsweetened Iced Tea zero calories'],
  'treat-frosted': ['treats.jpg', 'Chick-fil-A Frosted Lemonade calories and sugar'],
  'treat-shake': ['treats.jpg', 'Chick-fil-A Cookies and Cream Milkshake nutrition'],
  'treat-cookie': ['treats.jpg', 'Chick-fil-A Chocolate Chunk Cookie calories'],
  'treat-brownie': ['treats.jpg', 'Chick-fil-A Chocolate Fudge Brownie nutrition']
};

const SEASONAL_IMAGE_MAP = {
  'Peach Milkshake (Medium)': ['treats.jpg', 'Chick-fil-A Peach Milkshake seasonal dessert nutrition'],
  'Cherry Berry & Sprite / Sunjoy (Medium)': ['beverages.jpg', 'Chick-fil-A Cherry Berry seasonal beverage calories'],
  'Pretzel Cheddar Club Sandwich (Grilled)': ['Chick-fil-A Grilled Chicken Club Sandwich.png', 'Chick-fil-A Pretzel Cheddar Club seasonal sandwich'],
  'Chicken Tortilla Soup (Medium)': ['Chicken Tortilla Soup.png', 'Chick-fil-A Chicken Tortilla Soup seasonal nutrition'],
  'Peppermint Chip Milkshake (Medium)': ['treats.jpg', 'Chick-fil-A Peppermint Chip Milkshake holiday nutrition']
};

function getItemImage(item, imgBase) {
  const entry = ITEM_IMAGE_MAP[item.id] || SEASONAL_IMAGE_MAP[item.name];
  if (!entry) return null;
  return {
    src: imgBase + encodeURIComponent(entry[0]),
    alt: entry[1]
  };
}

function initFaqAccordion() {
  document.querySelectorAll('.faq-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.parentElement.classList.toggle('open');
    });
  });
}
