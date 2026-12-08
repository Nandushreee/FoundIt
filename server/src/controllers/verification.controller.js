import { notifyUser } from '../agents/notificationCoordination.agent.js';
import {
  evaluateVerificationResponses,
  generateVerificationQuestions,
} from '../agents/ownershipVerification.agent.js';
import { ItemReport } from '../models/ItemReport.js';
import { Match } from '../models/Match.js';
import { Recovery } from '../models/Recovery.js';
import { Verification } from '../models/Verification.js';
import { isValidObjectId, sanitizeString } from '../utils/validators.js';

async function loadAuthorizedMatch(matchId, user) {
  const match = await Match.findById(matchId)
    .populate({ path: 'lostReportId', select: '+privateCharacteristics' })
    .populate({ path: 'foundReportId', select: '+privateCharacteristics' });

  if (!match) {
    return { errorStatus: 404, errorMessage: 'Match not found.' };
  }

  const isPrivileged = user.role === 'staff' || user.role === 'admin';
  const userId = user._id.toString();
  const isLostOwner = match.lostReportId?.reporterId?.toString() === userId;
  const isFoundOwner = match.foundReportId?.reporterId?.toString() === userId;

  if (!isPrivileged && !isLostOwner && !isFoundOwner) {
    return { errorStatus: 403, errorMessage: 'You are not authorized to access this verification.' };
  }

  return { match, isPrivileged, isLostOwner, isFoundOwner };
}

function serializeMatchSafe(match) {
  return {
    id: match._id.toString(),
    similarityScore: match.similarityScore,
    scoreBreakdown: match.scoreBreakdown,
    matchingReasons: match.matchingReasons,
    status: match.status,
    staffRequested: match.staffRequested,
    lostReport: match.lostReportId?.toSafeObject(),
    foundReport: match.foundReportId?.toSafeObject(),
  };
}

export async function getVerificationContext(req, res, next) {
  try {
    const { matchId } = req.params;
    if (!isValidObjectId(matchId)) {
      return res.status(400).json({ success: false, message: 'Invalid match ID.' });
    }

    const auth = await loadAuthorizedMatch(matchId, req.user);
    if (auth.errorStatus) {
      return res.status(auth.errorStatus).json({ success: false, message: auth.errorMessage });
    }

    const [verification, recovery] = await Promise.all([
      Verification.findOne({ matchId }),
      Recovery.findOne({ matchId }),
    ]);

    return res.status(200).json({
      success: true,
      match: serializeMatchSafe(auth.match),
      verification,
      recovery,
      permissions: {
        canStartOrAnswer: auth.isLostOwner || auth.isPrivileged,
        canStaffReview: auth.isPrivileged,
        canCoordinateHandover: auth.isFoundOwner || auth.isPrivileged,
        canConfirmRecovery: auth.isLostOwner || auth.isPrivileged,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function startVerification(req, res, next) {
  try {
    const { matchId } = req.params;
    if (!isValidObjectId(matchId)) {
      return res.status(400).json({ success: false, message: 'Invalid match ID.' });
    }

    const auth = await loadAuthorizedMatch(matchId, req.user);
    if (auth.errorStatus) {
      return res.status(auth.errorStatus).json({ success: false, message: auth.errorMessage });
    }

    if (!auth.isLostOwner && !auth.isPrivileged) {
      return res.status(403).json({
        success: false,
        message: 'Only the lost-item reporter or campus staff may start verification.',
      });
    }

    if (auth.match.status === 'rejected') {
      return res.status(400).json({
        success: false,
        message: 'Cannot verify a rejected match.',
      });
    }

    let verification = await Verification.findOne({ matchId });
    if (!verification) {
      const questions = await generateVerificationQuestions({
        lostReport: auth.match.lostReportId,
        foundReport: auth.match.foundReportId,
      });

      verification = await Verification.create({
        matchId: auth.match._id,
        claimantId: auth.match.lostReportId.reporterId,
        questions,
        auditTrail: [
          {
            action: 'verification_started',
            actorId: req.user._id,
            actorName: req.user.name,
            actorRole: req.user.role,
            note: 'Ownership verification questions generated.',
          },
        ],
      });

      auth.match.status = 'verification_in_progress';
      await auth.match.save();

      await ItemReport.updateMany(
        {
          _id: { $in: [auth.match.lostReportId._id, auth.match.foundReportId._id] },
          status: { $in: ['open', 'matched'] },
        },
        { $set: { status: 'verification_pending' } }
      );

      await notifyUser({
        recipientId: auth.match.lostReportId.reporterId,
        title: 'Verification Questions Ready',
        message: `Ownership verification questions are ready for "${auth.match.lostReportId.itemName}".`,
        type: 'verification_requested',
        relatedMatchId: auth.match._id,
        dedupeKey: `verify-start:${auth.match._id}`,
      }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      verification,
    });
  } catch (error) {
    return next(error);
  }
}

export async function submitVerificationResponses(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid verification ID.' });
    }

    const verification = await Verification.findById(id);
    if (!verification) {
      return res.status(404).json({ success: false, message: 'Verification record not found.' });
    }

    const auth = await loadAuthorizedMatch(verification.matchId, req.user);
    if (auth.errorStatus) {
      return res.status(auth.errorStatus).json({ success: false, message: auth.errorMessage });
    }

    if (!auth.isLostOwner && !auth.isPrivileged) {
      return res.status(403).json({
        success: false,
        message: 'Only the claimant or campus staff may submit verification answers.',
      });
    }

    if (['passed', 'staff_approved'].includes(verification.verificationResult)) {
      return res.status(400).json({
        success: false,
        message: 'This verification has already been approved.',
      });
    }

    const rawResponses = Array.isArray(req.body.responses) ? req.body.responses : [];
    const cleanedResponses = rawResponses
      .map((r) => ({
        questionId: sanitizeString(r.questionId, 80),
        answer: sanitizeString(r.answer, 1000),
      }))
      .filter((r) => r.questionId && r.answer);

    if (cleanedResponses.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please answer at least two verification questions before submitting.',
      });
    }

    const evaluation = await evaluateVerificationResponses({
      questions: verification.questions,
      responses: cleanedResponses,
      foundReport: auth.match.foundReportId,
      lostReport: auth.match.lostReportId,
    });

    verification.responses = cleanedResponses;
    verification.evaluation = evaluation;

    let recovery = null;
    if (evaluation.recommendation === 'likely_consistent') {
      verification.verificationResult = 'passed';
      auth.match.status = 'verified';
      await ItemReport.updateMany(
        { _id: { $in: [auth.match.lostReportId._id, auth.match.foundReportId._id] } },
        { $set: { status: 'verified' } }
      );
      recovery = await Recovery.findOneAndUpdate(
        { matchId: auth.match._id },
        {
          $setOnInsert: {
            matchId: auth.match._id,
            verificationId: verification._id,
            handoverStatus: 'pending_schedule',
          },
        },
        { upsert: true, new: true }
      );
    } else if (evaluation.recommendation === 'needs_staff_review') {
      verification.verificationResult = 'inconclusive';
      auth.match.status = 'staff_review';
      auth.match.staffRequested = true;
    } else {
      verification.verificationResult = 'failed';
      auth.match.status = 'staff_review';
    }

    verification.auditTrail.push({
      action: 'responses_submitted',
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      note: `Verification evaluated: ${verification.verificationResult} (${evaluation.score}% consistency).`,
    });

    await Promise.all([verification.save(), auth.match.save()]);

    await Promise.all([
      notifyUser({
        recipientId: auth.match.lostReportId.reporterId,
        title:
          verification.verificationResult === 'passed'
            ? 'Ownership Verified'
            : 'Verification Update',
        message:
          verification.verificationResult === 'passed'
            ? `Ownership verification passed for "${auth.match.lostReportId.itemName}". You can now coordinate handover.`
            : `Your verification responses for "${auth.match.lostReportId.itemName}" require campus staff review.`,
        type: 'verification_result',
        relatedMatchId: auth.match._id,
        dedupeKey: `verify-res:${verification._id}:${verification.auditTrail.length}:lost`,
      }),
      notifyUser({
        recipientId: auth.match.foundReportId.reporterId,
        title: 'Claimant Verification Update',
        message:
          verification.verificationResult === 'passed'
            ? `The claimant passed ownership verification for "${auth.match.foundReportId.itemName}". Ready for handover coordination.`
            : `Verification for "${auth.match.foundReportId.itemName}" has been routed for campus staff review.`,
        type: 'verification_result',
        relatedMatchId: auth.match._id,
        dedupeKey: `verify-res:${verification._id}:${verification.auditTrail.length}:found`,
      }),
    ]).catch(() => {});

    return res.status(200).json({
      success: true,
      verification,
      match: serializeMatchSafe(auth.match),
      recovery,
    });
  } catch (error) {
    return next(error);
  }
}

export async function staffReviewVerification(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid verification ID.' });
    }

    const decision = sanitizeString(req.body.decision, 40).toLowerCase();
    const note = sanitizeString(req.body.note, 500);

    if (!['approve', 'reject'].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'decision must be either "approve" or "reject".',
      });
    }

    const verification = await Verification.findById(id);
    if (!verification) {
      return res.status(404).json({ success: false, message: 'Verification not found.' });
    }

    const match = await Match.findById(verification.matchId)
      .populate('lostReportId')
      .populate('foundReportId');
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }

    verification.reviewedBy = req.user._id;
    let recovery = null;

    if (decision === 'approve') {
      verification.verificationResult = 'staff_approved';
      match.status = 'verified';
      match.reviewedBy = req.user._id;

      await ItemReport.updateMany(
        { _id: { $in: [match.lostReportId._id, match.foundReportId._id] } },
        { $set: { status: 'verified' } }
      );

      recovery = await Recovery.findOneAndUpdate(
        { matchId: match._id },
        {
          $setOnInsert: {
            matchId: match._id,
            verificationId: verification._id,
            verifiedBy: req.user._id,
            handoverStatus: 'pending_schedule',
          },
        },
        { upsert: true, new: true }
      );
    } else {
      verification.verificationResult = 'staff_rejected';
      match.status = 'rejected';
      match.reviewedBy = req.user._id;

      await ItemReport.updateMany(
        { _id: { $in: [match.lostReportId._id, match.foundReportId._id] }, status: 'verification_pending' },
        { $set: { status: 'open' } }
      );
    }

    verification.auditTrail.push({
      action: decision === 'approve' ? 'staff_approved' : 'staff_rejected',
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      note: note || `Staff ${decision}d ownership verification.`,
    });

    await Promise.all([verification.save(), match.save()]);

    await notifyUser({
      recipientId: match.lostReportId.reporterId,
      title: decision === 'approve' ? 'Staff Approved Ownership' : 'Staff Verification Update',
      message:
        decision === 'approve'
          ? `Campus staff approved ownership verification for "${match.lostReportId.itemName}".`
          : `Campus staff could not confirm ownership for this match on "${match.lostReportId.itemName}".`,
      type: 'staff_update',
      relatedMatchId: match._id,
      dedupeKey: `staff-review:${verification._id}:${decision}:${verification.auditTrail.length}`,
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      verification,
      match: serializeMatchSafe(match),
      recovery,
    });
  } catch (error) {
    return next(error);
  }
}
