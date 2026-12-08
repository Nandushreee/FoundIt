export const DEFAULT_MATCHING_WEIGHTS = {
  category: 0.2,
  description: 0.3,
  image: 0.2,
  colourBrand: 0.15,
  location: 0.1,
  time: 0.05,
};

export const MIN_MATCH_SCORE = 38; // 0-100 threshold for surfacing a potential match
export const MAX_CANDIDATES_TO_EVALUATE = 100;
export const MAX_MATCHES_PER_REPORT = 10;
