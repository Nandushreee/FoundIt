import { ItemReport } from '../models/ItemReport.js';
import { runDescriptionUnderstandingAgent } from './descriptionUnderstanding.agent.js';
import { runImageIntelligenceAgent } from './imageIntelligence.agent.js';
import { runMatchingAgent } from './matching.agent.js';
import { notifyPotentialMatches } from './notificationCoordination.agent.js';

async function withRetry(fn, { retries = 1, label = 'AgentStep' } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 150 * (attempt + 1)));
      } else {
        console.warn(`[Orchestrator] ${label} failed after retries: ${err.message}`);
      }
    }
  }
  throw lastError;
}

/**
 * Central Agent Orchestrator
 * Coordinates Image Intelligence -> Description Understanding -> Matching -> Notifications.
 */
export async function runReportOrchestration(report, imageBuffer = null, mimeType = null) {
  const [imageAnalysis, textAnalysis] = await Promise.all([
    withRetry(
      () => runImageIntelligenceAgent({ report, imageBuffer, mimeType }),
      { retries: 1, label: 'ImageIntelligenceAgent' }
    ).catch(() => null),
    withRetry(
      () => runDescriptionUnderstandingAgent({ report }),
      { retries: 1, label: 'DescriptionUnderstandingAgent' }
    ).catch(() => null),
  ]);

  if (imageAnalysis) report.imageAnalysis = imageAnalysis;
  if (textAnalysis) report.textAnalysis = textAnalysis;
  await report.save();

  const savedMatches = await withRetry(
    () => runMatchingAgent(report),
    { retries: 1, label: 'MatchingAgent' }
  );

  if (savedMatches.length > 0) {
    const involvedIds = new Set();
    for (const m of savedMatches) {
      involvedIds.add(m.lostReport._id.toString());
      involvedIds.add(m.foundReport._id.toString());
    }
    await ItemReport.updateMany(
      { _id: { $in: Array.from(involvedIds) }, status: 'open' },
      { $set: { status: 'matched' } }
    );

    await notifyPotentialMatches(savedMatches).catch(() => {});
  }

  return {
    status: 'completed',
    imageAnalysisSource: imageAnalysis?.source || 'none',
    textAnalysisSource: textAnalysis?.source || 'none',
    matchesFound: savedMatches.length,
  };
}
