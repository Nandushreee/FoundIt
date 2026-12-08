const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of',
  'with', 'by', 'from', 'near', 'around', 'is', 'was', 'are', 'were', 'it',
  'its', 'this', 'that', 'my', 'lost', 'found', 'item', 'thing', 'stuff',
  'very', 'some', 'has', 'have', 'had', 'there', 'inside', 'outside',
]);

// Canonical synonym groups so varying campus descriptions align cleanly
const SYNONYM_MAP = {
  flask: 'bottle',
  tumbler: 'bottle',
  thermos: 'bottle',
  canteen: 'bottle',
  hydroflask: 'bottle',
  lid: 'cap',
  top: 'cap',
  cover: 'case',
  metallic: 'metal',
  steel: 'metal',
  stainless: 'metal',
  aluminum: 'metal',
  aluminium: 'metal',
  mobile: 'phone',
  cellphone: 'phone',
  smartphone: 'phone',
  iphone: 'phone',
  notebook: 'laptop',
  macbook: 'laptop',
  ultrabook: 'laptop',
  chromebook: 'laptop',
  earphones: 'earbuds',
  airpods: 'earbuds',
  headphones: 'earbuds',
  headset: 'earbuds',
  purse: 'wallet',
  cardholder: 'wallet',
  billfold: 'wallet',
  pouch: 'bag',
  backpack: 'bag',
  rucksack: 'bag',
  knapsack: 'bag',
  tote: 'bag',
  specs: 'glasses',
  spectacles: 'glasses',
  eyewear: 'glasses',
  sunglasses: 'glasses',
  badge: 'idcard',
  pass: 'idcard',
  card: 'idcard',
  navy: 'blue',
  sky: 'blue',
  cobalt: 'blue',
  crimson: 'red',
  maroon: 'red',
  charcoal: 'black',
  dark: 'black',
  matte: 'matte',
  silver: 'grey',
  gray: 'grey',
  golden: 'gold',
  keys: 'key',
  keychain: 'key',
  keyring: 'key',
  fob: 'key',
  spectacle: 'glasses',
};

export function normalizeWord(word) {
  let clean = word.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!clean || clean.length < 2 || STOPWORDS.has(clean)) {
    return null;
  }
  if (clean.endsWith('ies') && clean.length > 4) {
    clean = `${clean.slice(0, -3)}y`;
  } else if (clean.endsWith('s') && !clean.endsWith('ss') && clean.length > 3) {
    clean = clean.slice(0, -1);
  }
  return SYNONYM_MAP[clean] || clean;
}

export function extractNormalizedTokens(text) {
  if (!text || typeof text !== 'string') {
    return [];
  }
  const rawWords = text.split(/[\s,.;:!?/\\()[\]{}"'-]+/);
  const tokens = [];
  const seen = new Set();

  for (const raw of rawWords) {
    const normalized = normalizeWord(raw);
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      tokens.push(normalized);
    }
  }
  return tokens;
}

/**
 * Computes token similarity in [0, 1] combining Jaccard and Szymkiewicz-Simpson overlap.
 */
export function computeTokenSimilarity(tokensA, tokensB) {
  if (!tokensA?.length || !tokensB?.length) {
    return { score: 0, shared: [] };
  }

  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  const shared = [];

  for (const token of setA) {
    if (setB.has(token)) {
      shared.push(token);
    }
  }

  if (shared.length === 0) {
    return { score: 0, shared: [] };
  }

  const unionSize = new Set([...setA, ...setB]).size;
  const minSize = Math.min(setA.size, setB.size);
  const jaccard = shared.length / unionSize;
  const overlap = shared.length / minSize;

  const combined = 0.45 * jaccard + 0.55 * overlap;
  return {
    score: Math.min(1, Number(combined.toFixed(4))),
    shared,
  };
}
