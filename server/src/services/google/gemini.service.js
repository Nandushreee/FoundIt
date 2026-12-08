import { env } from '../../config/env.js';

const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

async function callGemini({ parts, timeoutMs = 9000 }) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }

  const url = `${GEMINI_ENDPOINT}/${encodeURIComponent(env.geminiModel)}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API returned status ${response.status}`);
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    return null;
  }

  return JSON.parse(rawText);
}

export async function analyzeImageWithGemini({ buffer, mimeType, itemName, category }) {
  if (!env.services.geminiConfigured || !buffer) {
    return null;
  }

  const prompt = [
    'Analyze this lost/found campus item image and return strict JSON.',
    `User-provided context (may be partial): itemName="${itemName}", category="${category}".`,
    'Return JSON with keys:',
    '- detectedCategory (string)',
    '- primaryColours (array of lowercase strings)',
    '- brandOrModel (string or "unknown")',
    '- shapeAndMaterial (string)',
    '- distinguishingFeatures (array of short strings)',
    '- imageQuality ("clear" | "moderate" | "unclear")',
    'Never claim to identify the item owner.',
  ].join('\n');

  return callGemini({
    parts: [
      { text: prompt },
      {
        inlineData: {
          mimeType,
          data: buffer.toString('base64'),
        },
      },
    ],
  });
}

export async function analyzeDescriptionWithGemini({ itemName, category, description, colour, brand }) {
  if (!env.services.geminiConfigured) {
    return null;
  }

  const prompt = [
    'Extract structured attributes from this campus lost/found report for similarity matching.',
    `Item: ${itemName}`,
    `Category: ${category}`,
    `Colour: ${colour || 'unspecified'}`,
    `Brand: ${brand || 'unspecified'}`,
    `Description: ${description}`,
    'Return strict JSON with keys:',
    '- normalizedKeywords (array of lowercase canonical single words)',
    '- inferredColour (string)',
    '- inferredBrand (string)',
    '- distinguishingTraits (array of short strings)',
  ].join('\n');

  return callGemini({ parts: [{ text: prompt }] });
}

export async function generateVerificationQuestionsWithGemini({
  itemName,
  category,
  publicDescription,
  privateCharacteristics,
  colour,
  brand,
}) {
  if (!env.services.geminiConfigured) {
    return null;
  }

  const prompt = [
    'Generate 3 concise ownership verification questions for a claimant of a lost campus item.',
    'IMPORTANT: Never reveal, hint at, or leak the expected answers in the question text.',
    `Item: ${itemName} (${category})`,
    `Public summary: ${publicDescription}`,
    `Known colour: ${colour || 'unspecified'}, Known brand: ${brand || 'unspecified'}`,
    `Private characteristics to test against: ${privateCharacteristics || 'none provided'}`,
    'Return strict JSON with key "questions": array of { "id": string, "prompt": string, "focus": string }.',
  ].join('\n');

  return callGemini({ parts: [{ text: prompt }] });
}

export async function evaluateVerificationWithGemini({
  questions,
  responses,
  privateCharacteristics,
  foundDetails,
}) {
  if (!env.services.geminiConfigured) {
    return null;
  }

  const prompt = [
    'Evaluate whether a claimant answers are consistent with the private characteristics of a found item.',
    `Found item facts (private): ${privateCharacteristics}`,
    `Found item metadata: ${foundDetails}`,
    `Questions: ${JSON.stringify(questions)}`,
    `Claimant Responses: ${JSON.stringify(responses)}`,
    'Return strict JSON with keys:',
    '- score (integer 0 to 100)',
    '- recommendation ("likely_consistent" | "needs_staff_review" | "inconsistent")',
    '- summary (short non-revealing explanation for staff and user)',
  ].join('\n');

  return callGemini({ parts: [{ text: prompt }] });
}
