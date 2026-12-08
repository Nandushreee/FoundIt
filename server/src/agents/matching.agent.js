import { computeCampusProximityScore } from '../config/campusLocations.js';
import {
  DEFAULT_MATCHING_WEIGHTS,
  MAX_CANDIDATES_TO_EVALUATE,
  MAX_MATCHES_PER_REPORT,
  MIN_MATCH_SCORE,
} from '../config/matchingWeights.js';
import { ItemReport } from '../models/ItemReport.js';
import { Match } from '../models/Match.js';
import { computeTokenSimilarity, extractNormalizedTokens } from '../utils/textNormalizer.js';

function getReportTokens(report) {
  if (report.textAnalysis?.tokens?.length) {
    return report.textAnalysis.tokens;
  }
  return extractNormalizedTokens(
    `${report.itemName || ''} ${report.description || ''} ${report.location?.details || ''}`
  );
}

function getVisualTokens(report) {
  const analysis = report.imageAnalysis;
  if (!analysis) {
    return extractNormalizedTokens(`${report.colour || ''} ${report.brand || ''} ${report.itemName || ''}`);
  }
  return extractNormalizedTokens(
    [
      analysis.detectedCategory,
      ...(analysis.primaryColours || []),
      analysis.brandOrModel,
      analysis.shapeAndMaterial,
      ...(analysis.distinguishingFeatures || []),
    ]
      .filter(Boolean)
      .join(' ')
  );
}

function computeColourAndBrandScore(lostReport, foundReport) {
  const lostColour = extractNormalizedTokens(lostReport.colour || '');
  const foundColour = extractNormalizedTokens(foundReport.colour || '');
  const lostBrand = extractNormalizedTokens(lostReport.brand || '');
  const foundBrand = extractNormalizedTokens(foundReport.brand || '');

  let colourScore = 0.35; // neutral when unspecified
  if (lostColour.length && foundColour.length) {
    const sim = computeTokenSimilarity(lostColour, foundColour);
    colourScore = sim.score > 0 ? Math.max(0.75, sim.score) : 0.0;
  }

  let brandScore = 0.35;
  if (lostBrand.length && foundBrand.length) {
    const sim = computeTokenSimilarity(lostBrand, foundBrand);
    brandScore = sim.score > 0 ? Math.max(0.85, sim.score) : 0.0;
  }

  if (lostBrand.length && foundBrand.length && lostColour.length && foundColour.length) {
    return {
      score: 0.5 * colourScore + 0.5 * brandScore,
      colourMatched: colourScore >= 0.7,
      brandMatched: brandScore >= 0.7,
    };
  }

  if (lostColour.length && foundColour.length) {
    return { score: colourScore, colourMatched: colourScore >= 0.7, brandMatched: false };
  }

  if (lostBrand.length && foundBrand.length) {
    return { score: brandScore, colourMatched: false, brandMatched: brandScore >= 0.7 };
  }

  return { score: 0.3, colourMatched: false, brandMatched: false };
}

function computeTimeCompatibilityScore(lostDateRaw, foundDateRaw) {
  const lostTime = new Date(lostDateRaw).getTime();
  const foundTime = new Date(foundDateRaw).getTime();
  if (Number.isNaN(lostTime) || Number.isNaN(foundTime)) {
    return { score: 0.5, compatible: true };
  }

  const diffDays = (foundTime - lostTime) / (1000 * 60 * 60 * 24);
  // Found typically happens on or after lost; allow a small 1-day clock/estimate tolerance
  if (diffDays < -2) {
    return { score: 0.1, compatible: false };
  }
  const absDays = Math.abs(diffDays);
  if (absDays <= 1) return { score: 1.0, compatible: true };
  if (absDays <= 3) return { score: 0.85, compatible: true };
  if (absDays <= 7) return { score: 0.65, compatible: true };
  if (absDays <= 21) return { score: 0.4, compatible: true };
  return { score: 0.2, compatible: false };
}

/**
 * Pure, deterministic weighted scoring function between a lost and found report.
 */
export function scoreReportPair(lostReport, foundReport, weights = DEFAULT_MATCHING_WEIGHTS) {
  const reasons = [];

  // 1. Category similarity (20%)
  const categoryMatch = lostReport.category === foundReport.category;
  const categorySub = categoryMatch ? 1.0 : 0.0;
  if (categoryMatch) {
    reasons.push(`Similar category (${lostReport.category})`);
  }

  // 2. Description & item name similarity (30%)
  const lostTokens = getReportTokens(lostReport);
  const foundTokens = getReportTokens(foundReport);
  const descSim = computeTokenSimilarity(lostTokens, foundTokens);
  const descriptionSub = descSim.score;
  if (descSim.shared.length >= 2) {
    reasons.push(`Matching description keywords (${descSim.shared.slice(0, 4).join(', ')})`);
  } else if (descSim.shared.length === 1) {
    reasons.push(`Shared keyword (${descSim.shared[0]})`);
  }

  // 3. Image / cross-modal visual similarity (20%)
  const lostVisual = getVisualTokens(lostReport);
  const foundVisual = getVisualTokens(foundReport);
  const visualSim = computeTokenSimilarity(
    lostVisual.length ? lostVisual : lostTokens,
    foundVisual.length ? foundVisual : foundTokens
  );
  const imageSub =
    lostReport.imageAnalysis?.source === 'gemini-vision' &&
    foundReport.imageAnalysis?.source === 'gemini-vision'
      ? visualSim.score
      : Math.max(visualSim.score, descriptionSub * 0.75);
  if (visualSim.score >= 0.45 && (lostReport.imageUrl || foundReport.imageUrl)) {
    reasons.push('Aligned visual attributes from photo and item metadata');
  }

  // 4. Colour & brand similarity (15%)
  const cb = computeColourAndBrandScore(lostReport, foundReport);
  if (cb.colourMatched) {
    reasons.push(`Similar colour (${foundReport.colour || lostReport.colour})`);
  }
  if (cb.brandMatched) {
    reasons.push(`Matching brand (${foundReport.brand || lostReport.brand})`);
  }

  // 5. Location proximity (10%)
  const locationSub = computeCampusProximityScore(lostReport.location, foundReport.location);
  if (locationSub >= 0.7) {
    reasons.push(
      `Nearby campus location (${lostReport.location?.zone} ↔ ${foundReport.location?.zone})`
    );
  }

  // 6. Time compatibility (5%)
  const timeResult = computeTimeCompatibilityScore(lostReport.eventDate, foundReport.eventDate);
  if (timeResult.compatible && timeResult.score >= 0.75) {
    reasons.push('Compatible reporting dates');
  }

  const totalWeighted =
    categorySub * weights.category +
    descriptionSub * weights.description +
    imageSub * weights.image +
    cb.score * weights.colourBrand +
    locationSub * weights.location +
    timeResult.score * weights.time;

  const similarityScore = Math.min(100, Math.max(0, Math.round(totalWeighted * 100)));

  return {
    similarityScore,
    scoreBreakdown: {
      category: Math.round(categorySub * 100),
      description: Math.round(descriptionSub * 100),
      image: Math.round(imageSub * 100),
      colourBrand: Math.round(cb.score * 100),
      location: Math.round(locationSub * 100),
      time: Math.round(timeResult.score * 100),
    },
    matchingReasons:
      reasons.length > 0 ? reasons : ['Partial attribute overlap detected'],
  };
}

/**
 * Agent 3: Matching Agent
 * Searches relevant opposite-type open reports, ranks matches, and persists unique Match records.
 */
export async function runMatchingAgent(report, { weights = DEFAULT_MATCHING_WEIGHTS, minScore = MIN_MATCH_SCORE } = {}) {
  const oppositeType = report.reportType === 'lost' ? 'found' : 'lost';

  const candidates = await ItemReport.find({
    reportType: oppositeType,
    status: { $in: ['open', 'matched', 'verification_pending'] },
    isSuspicious: false,
    reporterId: { $ne: report.reporterId },
  })
    .sort({ createdAt: -1 })
    .limit(MAX_CANDIDATES_TO_EVALUATE);

  const scored = [];
  for (const candidate of candidates) {
    const lostReport = report.reportType === 'lost' ? report : candidate;
    const foundReport = report.reportType === 'found' ? report : candidate;
    const evaluation = scoreReportPair(lostReport, foundReport, weights);

    if (evaluation.similarityScore >= minScore) {
      scored.push({
        lostReport,
        foundReport,
        ...evaluation,
      });
    }
  }

  scored.sort((a, b) => b.similarityScore - a.similarityScore);
  const topCandidates = scored.slice(0, MAX_MATCHES_PER_REPORT);

  const savedMatches = [];
  for (const item of topCandidates) {
    const filter = {
      lostReportId: item.lostReport._id,
      foundReportId: item.foundReport._id,
    };

    const existing = await Match.findOne(filter);
    if (existing) {
      // Preserve terminal/rejected/verification statuses while refreshing scores
      existing.similarityScore = item.similarityScore;
      existing.scoreBreakdown = item.scoreBreakdown;
      existing.matchingReasons = item.matchingReasons;
      await existing.save();
      savedMatches.push({ match: existing, isNew: false, lostReport: item.lostReport, foundReport: item.foundReport });
    } else {
      const created = await Match.create({
        ...filter,
        similarityScore: item.similarityScore,
        scoreBreakdown: item.scoreBreakdown,
        matchingReasons: item.matchingReasons,
        status: 'pending',
      });
      savedMatches.push({ match: created, isNew: true, lostReport: item.lostReport, foundReport: item.foundReport });
    }
  }

  return savedMatches;
}
