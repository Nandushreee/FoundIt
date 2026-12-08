import { runMatchingAgent } from '../agents/matching.agent.js';
import { notifyPotentialMatches, notifyUser } from '../agents/notificationCoordination.agent.js';
import { ItemReport } from '../models/ItemReport.js';
import { Match } from '../models/Match.js';
import { isValidObjectId, sanitizeString } from '../utils/validators.js';

function formatMatchForClient(matchDoc) {
  const lost = matchDoc.lostReportId;
  const found = matchDoc.foundReportId;

  return {
    id: matchDoc._id.toString(),
    similarityScore: matchDoc.similarityScore,
    scoreBreakdown: matchDoc.scoreBreakdown,
    matchingReasons: matchDoc.matchingReasons,
    status: matchDoc.status,
    staffRequested: matchDoc.staffRequested,
    notes: matchDoc.notes,
    createdAt: matchDoc.createdAt,
    updatedAt: matchDoc.updatedAt,
    lostReport: lost && typeof lost === 'object' && lost.toSafeObject ? lost.toSafeObject() : null,
    foundReport: found && typeof found === 'object' && found.toSafeObject ? found.toSafeObject() : null,
  };
}

function canAccessMatch(matchDoc, user) {
  if (!user) return false;
  if (user.role === 'staff' || user.role === 'admin') return true;
  const userId = user._id.toString();
  const lostOwner = matchDoc.lostReportId?.reporterId?.toString();
  const foundOwner = matchDoc.foundReportId?.reporterId?.toString();
  return lostOwner === userId || foundOwner === userId;
}

export async function listMatches(req, res, next) {
  try {
    const isPrivileged = req.user.role === 'staff' || req.user.role === 'admin';
    const filter = {};

    if (req.query.status && req.query.status !== 'all') {
      filter.status = req.query.status;
    }

    if (!isPrivileged) {
      const userReports = await ItemReport.find({ reporterId: req.user._id }).select('_id');
      const reportIds = userReports.map((r) => r._id);
      filter.$or = [
        { lostReportId: { $in: reportIds } },
        { foundReportId: { $in: reportIds } },
      ];
    }

    const matches = await Match.find(filter)
      .populate('lostReportId')
      .populate('foundReportId')
      .sort({ similarityScore: -1, createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      matches: matches.map(formatMatchForClient),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMatchById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid match ID.' });
    }

    const match = await Match.findById(id).populate('lostReportId').populate('foundReportId');
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }

    if (!canAccessMatch(match, req.user)) {
      return res.status(403).json({ success: false, message: 'Access denied to this match.' });
    }

    return res.status(200).json({
      success: true,
      match: formatMatchForClient(match),
    });
  } catch (error) {
    return next(error);
  }
}

export async function rejectMatch(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid match ID.' });
    }

    const match = await Match.findById(id).populate('lostReportId').populate('foundReportId');
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }

    if (!canAccessMatch(match, req.user)) {
      return res.status(403).json({ success: false, message: 'Access denied to this match.' });
    }

    match.status = 'rejected';
    match.rejectedBy = req.user._id;
    match.notes = sanitizeString(req.body.reason, 400) || 'Match marked as not a match.';
    await match.save();

    return res.status(200).json({
      success: true,
      message: 'Match rejected.',
      match: formatMatchForClient(match),
    });
  } catch (error) {
    return next(error);
  }
}

export async function requestStaffAssistance(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid match ID.' });
    }

    const match = await Match.findById(id).populate('lostReportId').populate('foundReportId');
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }

    if (!canAccessMatch(match, req.user)) {
      return res.status(403).json({ success: false, message: 'Access denied to this match.' });
    }

    match.staffRequested = true;
    if (match.status === 'pending' || match.status === 'verification_in_progress') {
      match.status = 'staff_review';
    }
    match.notes =
      sanitizeString(req.body.note, 400) || 'User requested campus staff assistance.';
    await match.save();

    await notifyUser({
      recipientId: match.lostReportId?.reporterId,
      title: 'Staff Assistance Requested',
      message: `Campus staff assistance has been requested for match on "${match.lostReportId?.itemName}".`,
      type: 'staff_update',
      relatedMatchId: match._id,
      dedupeKey: `staff-req:${match._id}:${Date.now()}`,
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Match escalated for campus staff assistance.',
      match: formatMatchForClient(match),
    });
  } catch (error) {
    return next(error);
  }
}

export async function recomputeMatchesForReport(req, res, next) {
  try {
    const { reportId } = req.params;
    if (!isValidObjectId(reportId)) {
      return res.status(400).json({ success: false, message: 'Invalid report ID.' });
    }

    const report = await ItemReport.findById(reportId);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found.' });
    }

    const isOwner = report.reporterId.toString() === req.user._id.toString();
    const isPrivileged = req.user.role === 'staff' || req.user.role === 'admin';
    if (!isOwner && !isPrivileged) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const saved = await runMatchingAgent(report);
    if (saved.length > 0) {
      await notifyPotentialMatches(saved).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      matchesFound: saved.length,
    });
  } catch (error) {
    return next(error);
  }
}
