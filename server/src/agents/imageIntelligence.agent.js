import { analyzeImageWithGemini } from '../services/google/gemini.service.js';
import { extractNormalizedTokens } from '../utils/textNormalizer.js';

const OWNERSHIP_DISCLAIMER =
  'Visual attribute extraction assists matching only and cannot determine rightful ownership.';

/**
 * Agent 1: Image Intelligence Agent
 * Extracts structured visual attributes from uploaded item photos using Gemini Vision
 * when configured, with deterministic metadata fallback.
 */
export async function runImageIntelligenceAgent({ report, imageBuffer = null, mimeType = null }) {
  // Reuse cached image analysis if unchanged
  if (report.imageAnalysis && report.imageAnalysis.source) {
    return report.imageAnalysis;
  }

  if (!report.imageUrl && !imageBuffer) {
    return {
      source: 'no-image',
      detectedCategory: report.category,
      primaryColours: report.colour ? extractNormalizedTokens(report.colour) : [],
      brandOrModel: report.brand || 'unknown',
      shapeAndMaterial: '',
      distinguishingFeatures: [],
      imageQuality: 'none',
      disclaimer: OWNERSHIP_DISCLAIMER,
    };
  }

  try {
    const geminiResult = await analyzeImageWithGemini({
      buffer: imageBuffer,
      mimeType,
      itemName: report.itemName,
      category: report.category,
    });

    if (geminiResult) {
      return {
        source: 'gemini-vision',
        detectedCategory: geminiResult.detectedCategory || report.category,
        primaryColours: Array.isArray(geminiResult.primaryColours)
          ? geminiResult.primaryColours.map((c) => String(c).toLowerCase())
          : [],
        brandOrModel: geminiResult.brandOrModel || report.brand || 'unknown',
        shapeAndMaterial: geminiResult.shapeAndMaterial || '',
        distinguishingFeatures: Array.isArray(geminiResult.distinguishingFeatures)
          ? geminiResult.distinguishingFeatures.slice(0, 6)
          : [],
        imageQuality: geminiResult.imageQuality || 'moderate',
        disclaimer: OWNERSHIP_DISCLAIMER,
      };
    }
  } catch (err) {
    return {
      source: 'fallback',
      detectedCategory: report.category,
      primaryColours: report.colour ? extractNormalizedTokens(report.colour) : [],
      brandOrModel: report.brand || 'unknown',
      shapeAndMaterial: '',
      distinguishingFeatures: [],
      imageQuality: 'fallback',
      fallbackReason: err.message,
      disclaimer: OWNERSHIP_DISCLAIMER,
    };
  }

  return {
    source: 'fallback',
    detectedCategory: report.category,
    primaryColours: report.colour ? extractNormalizedTokens(report.colour) : [],
    brandOrModel: report.brand || 'unknown',
    shapeAndMaterial: '',
    distinguishingFeatures: extractNormalizedTokens(`${report.itemName} ${report.description}`).slice(0, 6),
    imageQuality: 'uploaded',
    disclaimer: OWNERSHIP_DISCLAIMER,
  };
}
