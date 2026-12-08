import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreReportPair } from '../src/agents/matching.agent.js';
import {
  evaluateVerificationResponses,
  generateVerificationQuestions,
} from '../src/agents/ownershipVerification.agent.js';
import { computeTokenSimilarity, extractNormalizedTokens } from '../src/utils/textNormalizer.js';

describe('AI Matching & Verification Unit Tests (No Gemini Required)', () => {
  test('normalizes synonymous descriptions like bottle/flask and cap/lid', () => {
    const tokensA = extractNormalizedTokens('Blue bottle with a steel cap');
    const tokensB = extractNormalizedTokens('Light blue water flask with metallic lid');

    const sim = computeTokenSimilarity(tokensA, tokensB);
    assert.ok(sim.shared.includes('blue'));
    assert.ok(sim.shared.includes('bottle'));
    assert.ok(sim.shared.includes('metal'));
    assert.ok(sim.shared.includes('cap'));
    assert.ok(sim.score >= 0.65, `Expected high synonym similarity, got ${sim.score}`);
  });

  test('ranks stronger lost/found pair higher than unrelated item using weighted scoring', () => {
    const now = new Date();
    const lostBottle = {
      itemName: 'Black Samsung Water Bottle',
      category: 'Bottles and Containers',
      description: 'Black insulated bottle lost near central library',
      colour: 'Black',
      brand: 'Samsung',
      location: { zone: 'Central Library' },
      eventDate: now,
    };

    const matchingFoundBottle = {
      itemName: 'Black Samsung Bottle',
      category: 'Bottles and Containers',
      description: 'Found black insulated bottle near central library',
      colour: 'Black',
      brand: 'Samsung',
      location: { zone: 'Central Library' },
      eventDate: now,
    };

    const unrelatedWallet = {
      itemName: 'Brown Leather Wallet',
      category: 'Wallets and Money Holders',
      description: 'Small brown leather wallet found at sports complex',
      colour: 'Brown',
      brand: 'Fossil',
      location: { zone: 'Sports Complex' },
      eventDate: now,
    };

    const strongResult = scoreReportPair(lostBottle, matchingFoundBottle);
    const weakResult = scoreReportPair(lostBottle, unrelatedWallet);

    assert.ok(strongResult.similarityScore >= 75);
    assert.ok(weakResult.similarityScore < 35);
    assert.ok(strongResult.similarityScore > weakResult.similarityScore);
    assert.ok(strongResult.matchingReasons.some((r) => r.includes('Bottles and Containers')));
  });

  test('verification question generator never leaks privateCharacteristics', async () => {
    const foundReport = {
      itemName: 'Silver Laptop',
      category: 'Electronics',
      description: 'Silver laptop found in Engineering Block',
      colour: 'Silver',
      brand: 'Dell',
      privateCharacteristics: 'Has green NASA sticker and initials XK99 on underside',
    };

    const questions = await generateVerificationQuestions({
      lostReport: { location: { zone: 'Engineering Block' } },
      foundReport,
    });

    assert.ok(questions.length >= 3);
    for (const q of questions) {
      assert.equal(q.prompt.includes('NASA'), false);
      assert.equal(q.prompt.includes('XK99'), false);
    }
  });

  test('evaluates consistent verification answers higher than incorrect answers', async () => {
    const foundReport = {
      itemName: 'Blue Water Flask',
      category: 'Bottles and Containers',
      description: 'Blue insulated bottle with steel cap',
      colour: 'Blue',
      brand: 'Hydro Flask',
      location: { zone: 'Central Library', details: '2nd floor desk' },
      privateCharacteristics: 'Dented base with yellow smiley sticker and initials AR',
    };

    const questions = await generateVerificationQuestions({ foundReport });

    const correctEval = await evaluateVerificationResponses({
      questions,
      responses: [
        { questionId: questions[0].id, answer: 'Dented base with yellow smiley sticker and initials AR' },
        { questionId: questions[1].id, answer: 'Hydro Flask blue insulated bottle' },
        { questionId: questions[2].id, answer: 'Left on 2nd floor desk at Central Library' },
      ],
      foundReport,
    });

    const wrongEval = await evaluateVerificationResponses({
      questions,
      responses: [
        { questionId: questions[0].id, answer: 'Plain red plastic mug with no stickers' },
        { questionId: questions[1].id, answer: 'Contigo red' },
        { questionId: questions[2].id, answer: 'Left at sports field' },
      ],
      foundReport,
    });

    assert.equal(correctEval.recommendation, 'likely_consistent');
    assert.notEqual(wrongEval.recommendation, 'likely_consistent');
    assert.ok(correctEval.score > wrongEval.score);
  });
});
