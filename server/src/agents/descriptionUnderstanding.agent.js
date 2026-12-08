import { analyzeDescriptionWithGemini } from '../services/google/gemini.service.js';
import { extractNormalizedTokens } from '../utils/textNormalizer.js';

/**
 * Agent 2: Description Understanding Agent
 * Extracts normalized keywords, colour/brand signals, and canonical concepts so
 * differently phrased descriptions ("Blue bottle with steel cap" vs
 * "Light blue water flask with metallic lid") match accurately.
 */
export async function runDescriptionUnderstandingAgent({ report }) {
  if (report.textAnalysis && Array.isArray(report.textAnalysis.tokens)) {
    return report.textAnalysis;
  }

  const combinedText = `${report.itemName || ''} ${report.description || ''} ${
    report.location?.details || ''
  }`;
  const baseTokens = extractNormalizedTokens(combinedText);
  const colourTokens = extractNormalizedTokens(report.colour || '');
  const brandTokens = extractNormalizedTokens(report.brand || '');

  let geminiKeywords = [];
  let source = 'deterministic-nlp';

  try {
    const aiResult = await analyzeDescriptionWithGemini({
      itemName: report.itemName,
      category: report.category,
      description: report.description,
      colour: report.colour,
      brand: report.brand,
    });

    if (aiResult && Array.isArray(aiResult.normalizedKeywords)) {
      source = 'gemini+nlp';
      geminiKeywords = aiResult.normalizedKeywords
        .flatMap((kw) => extractNormalizedTokens(String(kw)))
        .slice(0, 15);
    }
  } catch {
    source = 'deterministic-nlp-fallback';
  }

  const mergedTokens = Array.from(new Set([...baseTokens, ...geminiKeywords]));

  return {
    source,
    tokens: mergedTokens,
    colourTokens,
    brandTokens,
    analyzedAt: new Date().toISOString(),
  };
}
