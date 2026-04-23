/**
 * Sign text generation
 * Provides random text for street signs, billboards, business signs
 */

const BUSINESS_NAMES = [
  'CAFE', 'BISTRO', 'BRASSERIE', 'BAR', 'PUBS', 'TAVERN', 'GRILL', 'STEAKHOUSE',
  'DINER', 'EATERY', 'PIZZA', 'PIZZERIA', 'TRATTORIA', 'SUSHI', 'RAMEN', 'NOODLES',
  'MARKET', 'GROCERY', 'SUPERMARKET', 'PHARMACY', 'DRUGSTORE', 'CLINIC', 'MEDICAL',
  'DENTIST', 'ORTHODONTIST', 'DOCTOR', 'PHYSICIAN', 'OPTICAL', 'OPTOMETRIST',
  'BANK', 'CREDIT UNION', 'ATM', 'FINANCIAL', 'INVESTMENT', 'POST', 'MAIL',
  'OFFICE', 'SUITE', 'LOBBY', 'LOUNGE', 'CLUB', 'FRATERNITY',
  'FITNESS', 'GYM', 'YOGA STUDIO', 'SPA', 'WELLNESS', 'SALON', 'BARBER',
  'HAIR SALON', 'NAILS', 'CLEANERS', 'LAUNDRY', 'DRY CLEAN',
  'HOTEL', 'MOTEL', 'INN', 'SUITES', 'LODGE', 'RESORT', 'HOSTEL', 'REST', 'STAY',
  'GARAGE', 'AUTO REPAIR', 'MECHANIC', 'BODY SHOP', 'TIRES', 'BRAKES',
  'FUEL', 'GAS STATION', 'CHARGING', 'ELECTRIC',
  'PARKING', 'GARAGE', 'STORAGE', 'SELF STORAGE', 'WAREHOUSE', 'DISTRIBUTION',
  'LOGISTICS', 'SHIPPING', 'FREIGHT',
  'BOOKSTORE', 'READING', 'COMICS', 'GAMES', 'TOYS', 'HOBBY', 'CRAFTS', 'ART SUPPLY',
  'FLORIST', 'FLOWER SHOP', 'PLANTS', 'GARDEN CENTER', 'NURSERY',
  'TAXI', 'RIDE SHARE', 'LIMOUSINE', 'TRANSIT', 'BUS LINE', 'SHUTTLE',
  'OPEN', 'CLOSED', 'EXIT', 'ENTRANCE', 'PUSH', 'PULL',
  'COFFEE', 'JAVA', 'ESPRESSO', 'LATTE', 'CAPPUCCINO',
  'ICE CREAM', 'GELATO', 'YOGURT', 'SMOOTHIE', 'JUICE BAR',
  'BAKERY', 'BREAD', 'PAstry', 'DONUT', 'CUPCAKE',
  'RESTAURANT', 'BISTRO', ' CAFETERIA', ' DINER', ' EATERY',
  'GROCERY', 'MARKET', 'SUPERMART', ' DELI', ' BUTCHER', ' FISHMONGER',
  'BAKERY', 'CAFE', 'BISTRO', 'BRASSERIE', 'TRATTORIA', 'OSTERIA',
  'PIZZERIA', 'PIZZA', 'PIZZA SLICE', ' CALZONE',
];

const ADJECTIVES = [
  'NEW', 'OLD', 'BIG', 'LITTLE', 'FAST', 'QUICK', 'HOT', 'COOL',
  'SUPER', 'ULTRA', 'MEGA', 'PRIME', 'BEST', 'TOP', 'GRAND',
  'CITY', 'TOWN', 'VILLAGE', 'URBAN', 'DOWNTOWN', 'MAIN', 'CENTRAL',
  'QUEENS', 'KINGS', 'JACKS', 'ACES', 'LUCKY', 'GOLDEN', 'SILVER',
  'RED', 'BLUE', 'GREEN', 'WHITE', 'BLACK', 'BROWN',
  'NORTH', 'SOUTH', 'EAST', 'WEST',
  'FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH',
  'PRIME', 'CHOICE', 'SELECT', 'QUALITY', 'PREMIUM', 'DELUXE',
  'CLASSIC', 'TRADITIONAL', 'MODERN', 'CONTEMPORARY', 'FUTURISTIC',
  'COZY', 'QUIET', 'LIVELY', 'BUSY', 'POPULAR', 'FAMOUS',
  'REAL', 'TRUE', 'GENUINE', 'AUTHENTIC', 'ORIGINAL',
];

const STREET_TYPES = [
  'ST', 'AVE', 'BLVD', 'RD', 'DR', 'LN', 'CT', 'PL', 'WAY', 'ROW',
];

const NEON_WORDS = [
  'OPEN', 'WELCOME', 'ENTER', 'EXIT', 'OPEN 24/7', 'NOW HIRING',
  'NO VACANCY', 'VACANCY', 'FULL', 'CLOSED', 'COMING SOON',
  'SALE', 'SALE 50%', 'CASH ONLY', 'NO SMOKING', 'NO PARKING',
  'STOP', 'YIELD', 'SLOW', 'CAUTION', 'DANGER', 'WARNING',
  'POLICE', 'NO EXIT', 'EMERGENCY', 'FIRE EXIT', 'PUSH',
  'EAT', 'DRINK', 'DINE', 'LOUNGE', 'CLUB', 'BAR',
  'PIZZA', 'SUSHI', 'CAFE', 'GRILL', 'DINER', 'KITCHEN',
  '24H', '24/7', '24 7', 'OPEN NOW', 'WELCOME',
  '★ STAR ★', '☕ COFFEE', '🍕 PIZZA', '🍺 BEER',
];

const NEON_COLORS = [
  '#ff3366', '#33ff99', '#3399ff', '#ffcc00', '#ff6633', 
  '#cc33ff', '#ff33cc', '#33ffcc', '#ff00ff', '#00ffff',
  '#ff9900', '#00ff66', '#ff0066', '#6600ff',
];

const SYMBOLS = [
  '$', '%', '!', '?', '#', '@', '&', '*', '+', '★', '☆',
  '☕', '🍕', '🎰', '🎲', '🎯', '🎨', '🎬', '🎵',
];

/**
 * Seeded random for reproducible results
 */
function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

/**
 * Generate business sign text
 */
export function generateBusinessText(seed: number): string {
  const random = seededRandom(seed);
  const type = random();
  
  if (type < 0.4) {
    const name = BUSINESS_NAMES[Math.floor(random() * BUSINESS_NAMES.length)];
    const adj = Math.random() > 0.5 ? ADJECTIVES[Math.floor(random() * ADJECTIVES.length)] + ' ' : '';
    return adj + name;
  } else if (type < 0.7) {
    const name = BUSINESS_NAMES[Math.floor(random() * BUSINESS_NAMES.length)];
    const symbol = SYMBOLS[Math.floor(random() * SYMBOLS.length)];
    return name + ' ' + symbol;
  } else {
    return BUSINESS_NAMES[Math.floor(random() * BUSINESS_NAMES.length)];
  }
}

/**
 * Generate street sign text (street name)
 */
export function generateStreetText(seed: number): string {
  const random = seededRandom(seed);
  const type = random();
  
  if (type < 0.5) {
    const adj = Math.random() > 0.6 ? ADJECTIVES[Math.floor(random() * ADJECTIVES.length)] + ' ' : '';
    const streetNames = ['Main', 'Oak', 'Park', 'Elm', 'Maple', 'Cedar', 'Pine', 'Lake', 'River', 'Hill', 'Forest', 'Spring'];
    const street = streetNames[Math.floor(random() * streetNames.length)];
    const suffix = STREET_TYPES[Math.floor(random() * STREET_TYPES.length)];
    return adj + street + ' ' + suffix;
  } else {
    const num = Math.floor(random() * 999) + 1;
    const dirs = ['N', 'S', 'E', 'W', 'NE', 'NW', 'SE', 'SW'];
    const dir = dirs[Math.floor(random() * dirs.length)];
    return num + ' ' + dir;
  }
}

/**
 * Generate neon sign text
 */
export function generateNeonText(seed: number): string {
  const random = seededRandom(seed);
  return NEON_WORDS[Math.floor(random() * NEON_WORDS.length)];
}

/**
 * Determine if sign should be neon (light emitting)
 */
export function shouldBeNeon(seed: number): boolean {
  const random = seededRandom(seed);
  return random() < 0.15;
}

/**
 * Generate sign color for neon effect
 */
export function getNeonColor(seed: number): string {
  const random = seededRandom(seed);
  const colors = ['#ff3366', '#33ff99', '#3399ff', '#ffcc00', '#ff6633', '#cc33ff', '#ff33cc', '#33ffcc'];
  return colors[Math.floor(random() * colors.length)];
}