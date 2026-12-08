import { notifyUser } from '../agents/notificationCoordination.agent.js';
import { ItemReport } from '../models/ItemReport.js';
import { Match } from '../models/Match.js';
import { HANDOVER_STATUSES, Recovery } from '../models/Recovery.js';
import { Verification } from '../models/Verification.js';
import { isValidObjectId, sanitizeString } from '../utils/validators.js';

export async function updateHandoverDetails(req, res, next) {
  try {
    const { matchId } = req.params;
    if (!isValidObjectId(matchId)) {
      return res.status(400).json({ success: false, message: 'Invalid match ID.' });
    }

    const match = await Match.findById(matchId)
      .populate('lostReportId')
      .populate('foundReportId');
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }

    const isPrivileged = req.user.role === 'staff' || req.user.role === 'admin';
    const isFoundOwner =
      match.foundReportId?.reporterId?.toString() === req.user._id.toString();

    if (!isPrivileged && !isFoundOwner) {
      return res.status(403).json({
        success: false,
        message: 'Only campus staff or the finder may update handover details.',
      });
    }

    const verification = await Verification.findOne({ matchId });
    if (
      !verification ||
      !['passed', 'staff_approved'].includes(verification.verificationResult)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Ownership verification must pass before scheduling handover.',
      });
    }

    const handoverStatus = sanitizeString(req.body.handoverStatus, 40) || 'ready_for_pickup';
    if (!HANDOVER_STATUSES.includes(handoverStatus) || handoverStatus === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Invalid handover status update.',
      });
    }

    const handoverLocation = sanitizeString(req.body.handoverLocation, 200);
    const handoverNotes = sanitizeString(req.body.handoverNotes, 500);

    const recovery = await Recovery.findOneAndUpdate(
      { matchId },
      {
        $set: {
          verificationId: verification._id,
          handoverStatus,
          ...(handoverLocation ? { handoverLocation } : {}),
          ...(handoverNotes ? { handoverNotes } : {}),
          ...(isPrivileged ? { verifiedBy: req.user._id } : {}),
        },
      },
      { upsert: true, new: true }
    );

    verification.auditTrail.push({
      action: 'handover_updated',
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      note: `Handover set to ${handoverStatus} at ${recovery.handoverLocation}.`,
    });
    await verification.save();

    await notifyUser({
      recipientId: match.lostReportId.reporterId,
      title: 'Handover Update',
      message: `Your item "${match.lostReportId.itemName}" handover status is now "${handoverStatus.replace(
        /_/g,
        ' '
      )}" at ${recovery.handoverLocation}.`,
      type: 'handover_update',
      relatedMatchId: match._id,
      dedupeKey: `handover:${match._id}:${handoverStatus}:${verification.auditTrail.length}`,
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      recovery,
    });
  } catch (error) {
    return next(error);
  }
}

export async function confirmRecovery(req, res, next) {
  try {
    const { matchId } = req.params;
    if (!isValidObjectId(matchId)) {
      return res.status(400).json({ success: false, message: 'Invalid match ID.' });
    }

    const match = await Match.findById(matchId)
      .populate('lostReportId')
      .populate('foundReportId');
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }

    const isPrivileged = req.user.role === 'staff' || req.user.role === 'admin';
    const isLostOwner =
      match.lostReportId?.reporterId?.toString() === req.user._id.toString();

    if (!isPrivileged && !isLostOwner) {
      return res.status(403).json({
        success: false,
        message: 'Only the item owner or campus staff may confirm recovery.',
      });
    }

    const verification = await Verification.findOne({ matchId });
    if (
      !verification ||
      !['passed', 'staff_approved'].includes(verification.verificationResult)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Cannot confirm recovery before ownership verification is approved.',
      });
    }

    const now = new Date();
    const recovery = await Recovery.findOneAndUpdate(
      { matchId },
      {
        $set: {
          verificationId: verification._id,
          handoverStatus: 'completed',
          recoveryConfirmed: true,
          confirmedBy: req.user._id,
          recoveredAt: now,
          ...(isPrivileged && !verification.reviewedBy ? { verifiedBy: req.user._id } : {}),
        },
      },
      { upsert: true, new: true }
    );

    match.status = 'resolved';
    await match.save();

    await ItemReport.updateMany(
      { _id: { $in: [match.lostReportId._id, match.foundReportId._id] } },
      { $set: { status: 'recovered' } }
    );

    verification.auditTrail.push({
      action: 'recovery_confirmed',
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      note: 'Item recovery confirmed and reports marked as recovered.',
      timestamp: now,
    });
    await verification.save();

    await Promise.all([
      notifyUser({
        recipientId: match.lostReportId.reporterId,
        title: 'Recovery Confirmed',
        message: `Recovery confirmed for "${match.lostReportId.itemName}". Thank you for using Found ID!`,
        type: 'recovery_confirmed',
        relatedMatchId: match._id,
        dedupeKey: `recovered:${match._id}:lost`,
      }),
      notifyUser({
        recipientId: match.foundReportId.reporterId,
        title: 'Item Returned to Owner',
        message: `The found "${match.foundReportId.itemName}" has been confirmed as recovered by its owner. Thank you!`,
        type: 'recovery_confirmed',
        relatedMatchId: match._id,
        dedupeKey: `recovered:${match._id}:found`,
      }),
    ]).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Recovery confirmed successfully.',
      recovery,
    });
  } catch (error) {
    return next(error);
  }
}
