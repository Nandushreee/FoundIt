import { generateVerificationQuestionsWithGemini, evaluateVerificationWithGemini } from '../services/google/gemini.service.js';
import { computeTokenSimilarity, extractNormalizedTokens } from '../utils/textNormalizer.js';

/**
 * Agent 4: Ownership Verification Agent
 * Generates non-revealing questions from private found-item attributes and evaluates
 * claimant responses against those private facts. Escalates uncertain cases to staff.
 */
export async function generateVerificationQuestions({ lostReport, foundReport }) {
  const privateText = foundReport.privateCharacteristics || '';

  try {
    const aiQuestions = await generateVerificationQuestionsWithGemini({
      itemName: foundReport.itemName,
      category: foundReport.category,
      publicDescription: foundReport.description,
      privateCharacteristics: privateText,
      colour: foundReport.colour,
      brand: foundReport.brand,
    });

    if (aiQuestions && Array.isArray(aiQuestions.questions) && aiQuestions.questions.length >= 2) {
      return aiQuestions.questions.slice(0, 4).map((q, idx) => ({
        id: q.id || `q_${idx + 1}`,
        prompt: String(q.prompt),
        focus: q.focus || 'ownership_detail',
      }));
    }
  } catch {
    // Fall back to deterministic non-revealing question templates
  }

  const questions = [
    {
      id: 'q_distinguishing',
      prompt: `What unique distinguishing mark, sticker, engraving, or hidden characteristic does this ${foundReport.category.toLowerCase()} item have?`,
      focus: 'private_characteristics',
    },
    {
      id: 'q_brand_colour',
      prompt: 'What is the exact brand, model, or specific shade/material of the item?',
      focus: 'brand_colour',
    },
    {
      id: 'q_contents_context',
      prompt:
        'Can you describe any accessories, pouch contents, lockscreen, or where/when you last had it on campus?',
      focus: 'context_and_details',
    },
  ];

  if (privateText.length > 0 && /id|card|number|name|initial/i.test(privateText)) {
    questions.push({
      id: 'q_identifier',
      prompt:
        'If there is a name, initials, or partial identifier on the item, what is printed on it?',
      focus: 'identifier',
    });
  } else if (lostReport?.location?.zone) {
    questions.push({
      id: 'q_location_detail',
      prompt: 'Which specific building area or spot did you last see this item in?',
      focus: 'location',
    });
  }

  return questions;
}

export async function evaluateVerificationResponses({
  questions,
  responses,
  foundReport,
}) {
  const privateText = foundReport.privateCharacteristics || '';
  const foundFactsText = [
    privateText,
    foundReport.brand,
    foundReport.colour,
    foundReport.description,
    foundReport.location?.zone,
    foundReport.location?.details,
  ]
    .filter(Boolean)
    .join(' ');

  try {
    const aiEval = await evaluateVerificationWithGemini({
      questions,
      responses,
      privateCharacteristics: privateText,
      foundDetails: `Brand: ${foundReport.brand}, Colour: ${foundReport.colour}, Location: ${foundReport.location?.zone} ${foundReport.location?.details}`,
    });

    if (aiEval && typeof aiEval.score === 'number') {
      return {
        source: 'gemini',
        score: Math.min(100, Math.max(0, Math.round(aiEval.score))),
        recommendation: aiEval.recommendation || 'needs_staff_review',
        summary: aiEval.summary || 'AI evaluation complete. Ready for confirmation or staff review.',
      };
    }
  } catch {
    // Fall back to deterministic token comparison
  }

  const answerText = responses.map((r) => r.answer || '').join(' ');
  const answerTokens = extractNormalizedTokens(answerText);
  const privateTokens = extractNormalizedTokens(privateText);
  const allFoundTokens = extractNormalizedTokens(foundFactsText);

  const nonEmptyAnswers = responses.filter((r) => (r.answer || '').trim().length >= 2).length;
  if (nonEmptyAnswers < 2 || answerTokens.length === 0) {
    return {
      source: 'deterministic',
      score: 15,
      recommendation: 'inconsistent',
      summary: 'Insufficient detail provided across verification questions.',
    };
  }

  const privateSim = privateTokens.length
    ? computeTokenSimilarity(answerTokens, privateTokens)
    : { score: 0.45, shared: [] };
  const generalSim = computeTokenSimilarity(answerTokens, allFoundTokens);

  const combined = Math.min(1, 0.7 * privateSim.score + 0.3 * generalSim.score);
  const score = Math.round(combined * 100);

  if (score >= 45) {
    return {
      source: 'deterministic',
      score,
      recommendation: 'likely_consistent',
      summary:
        'Submitted answers align with recorded item details. Proceed with handover coordination or staff confirmation.',
    };
  }

  if (score >= 24) {
    return {
      source: 'deterministic',
      score,
      recommendation: 'needs_staff_review',
      summary:
        'Partial alignment detected. Escalated for campus staff verification before handover.',
    };
  }

  return {
    source: 'deterministic',
    score,
    recommendation: 'inconsistent',
    summary:
      'Responses did not sufficiently match the private characteristics on file. Staff review is available if needed.',
  };
}
