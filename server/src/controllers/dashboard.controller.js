import { ItemReport } from '../models/ItemReport.js';
import { Match } from '../models/Match.js';
import { Notification } from '../models/Notification.js';
import { Recovery } from '../models/Recovery.js';
import { User, USER_ROLES } from '../models/User.js';
import { Verification } from '../models/Verification.js';
import { isValidObjectId, sanitizeString } from '../utils/validators.js';

export async function getStudentDashboard(req, res, next) {
  try {
    const userId = req.user._id;
    const userReports = await ItemReport.find({ reporterId: userId }).sort({ createdAt: -1 });
    const reportIds = userReports.map((r) => r._id);

    const [potentialMatches, recentNotifications] = await Promise.all([
      Match.countDocuments({
        $or: [{ lostReportId: { $in: reportIds } }, { foundReportId: { $in: reportIds } }],
        status: { $in: ['pending', 'verification_in_progress', 'staff_review', 'verified'] },
      }),
      Notification.find({ recipientId: userId }).sort({ createdAt: -1 }).limit(5),
    ]);

    const totalLost = userReports.filter((r) => r.reportType === 'lost').length;
    const totalFound = userReports.filter((r) => r.reportType === 'found').length;
    const recoveredItems = userReports.filter((r) => r.status === 'recovered').length;

    return res.status(200).json({
      success: true,
      stats: {
        totalLost,
        totalFound,
        potentialMatches,
        recoveredItems,
      },
      recentReports: userReports.slice(0, 5).map((r) => r.toSafeObject()),
      recentNotifications: recentNotifications.map((n) => ({
        id: n._id.toString(),
        title: n.title,
        message: n.message,
        type: n.type,
        read: n.read,
        relatedMatchId: n.relatedMatchId?.toString() || null,
        createdAt: n.createdAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getStaffDashboard(req, res, next) {
  try {
    const search = sanitizeString(req.query.q, 100);
    const reportFilter = search
      ? {
          $or: [
            { itemName: { $regex: search, $options: 'i' } },
            { description: { $regex: search, $options: 'i' } },
            { 'location.zone': { $regex: search, $options: 'i' } },
          ],
        }
      : {};

    const [verifications, matches, recoveries, reports] = await Promise.all([
      Verification.find({
        verificationResult: { $in: ['pending', 'inconclusive', 'failed'] },
      })
        .populate({
          path: 'matchId',
          populate: [{ path: 'lostReportId' }, { path: 'foundReportId' }],
        })
        .sort({ updatedAt: -1 })
        .limit(20),
      Match.find({
        status: { $in: ['pending', 'verification_in_progress', 'staff_review', 'verified'] },
      })
        .populate('lostReportId')
        .populate('foundReportId')
        .sort({ updatedAt: -1 })
        .limit(25),
      Recovery.find({})
        .populate({
          path: 'matchId',
          populate: [{ path: 'lostReportId' }, { path: 'foundReportId' }],
        })
        .sort({ updatedAt: -1 })
        .limit(20),
      ItemReport.find(reportFilter).sort({ createdAt: -1 }).limit(20),
    ]);

    return res.status(200).json({
      success: true,
      pendingVerifications: verifications.map((v) => ({
        id: v._id.toString(),
        matchId: v.matchId?._id?.toString(),
        verificationResult: v.verificationResult,
        evaluation: v.evaluation,
        lostItemName: v.matchId?.lostReportId?.itemName || 'Item',
        foundItemName: v.matchId?.foundReportId?.itemName || 'Item',
        updatedAt: v.updatedAt,
      })),
      matches: matches.map((m) => ({
        id: m._id.toString(),
        similarityScore: m.similarityScore,
        status: m.status,
        staffRequested: m.staffRequested,
        lostItemName: m.lostReportId?.itemName || 'Unknown',
        foundItemName: m.foundReportId?.itemName || 'Unknown',
        updatedAt: m.updatedAt,
      })),
      handovers: recoveries.map((r) => ({
        id: r._id.toString(),
        matchId: r.matchId?._id?.toString(),
        handoverStatus: r.handoverStatus,
        handoverLocation: r.handoverLocation,
        recoveryConfirmed: r.recoveryConfirmed,
        recoveredAt: r.recoveredAt,
        itemName: r.matchId?.lostReportId?.itemName || 'Item',
      })),
      reports: reports.map((r) => r.toSafeObject()),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAdminDashboard(_req, res, next) {
  try {
    const [
      totalUsers,
      totalLostReports,
      totalFoundReports,
      totalMatches,
      pendingVerifications,
      recoveredItems,
      categoryBreakdown,
      statusBreakdown,
      recentReports,
      matchQueue,
      users,
      recentRecoveries,
    ] = await Promise.all([
      User.countDocuments({}),
      ItemReport.countDocuments({ reportType: 'lost' }),
      ItemReport.countDocuments({ reportType: 'found' }),
      Match.countDocuments({}),
      Verification.countDocuments({
        verificationResult: { $in: ['pending', 'inconclusive', 'failed'] },
      }),
      Recovery.countDocuments({ recoveryConfirmed: true }),
      ItemReport.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      ItemReport.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      ItemReport.find({}).sort({ createdAt: -1 }).limit(15),
      Match.find({ status: { $ne: 'resolved' } })
        .populate('lostReportId')
        .populate('foundReportId')
        .sort({ createdAt: -1 })
        .limit(15),
      User.find({}).sort({ createdAt: -1 }).limit(30),
      Recovery.find({ recoveryConfirmed: true })
        .populate({
          path: 'matchId',
          populate: [{ path: 'lostReportId' }],
        })
        .sort({ recoveredAt: -1 })
        .limit(10),
    ]);

    const denominator = Math.max(1, totalLostReports);
    const recoveryRate = Math.min(100, Math.round((recoveredItems / denominator) * 100));

    return res.status(200).json({
      success: true,
      metrics: {
        totalUsers,
        totalLostReports,
        totalFoundReports,
        totalMatches,
        pendingVerifications,
        recoveredItems,
        recoveryRate: totalLostReports === 0 ? 0 : recoveryRate,
      },
      charts: {
        byCategory: categoryBreakdown.map((c) => ({ label: c._id, count: c.count })),
        byStatus: statusBreakdown.map((s) => ({ label: s._id, count: s.count })),
      },
      recentReports: recentReports.map((r) => r.toSafeObject({ includePrivate: true })),
      matchQueue: matchQueue.map((m) => ({
        id: m._id.toString(),
        similarityScore: m.similarityScore,
        status: m.status,
        staffRequested: m.staffRequested,
        lostItemName: m.lostReportId?.itemName || 'Item',
        foundItemName: m.foundReportId?.itemName || 'Item',
      })),
      users: users.map((u) => u.toSafeObject()),
      recentRecoveries: recentRecoveries.map((rec) => ({
        id: rec._id.toString(),
        itemName: rec.matchId?.lostReportId?.itemName || 'Item',
        handoverLocation: rec.handoverLocation,
        recoveredAt: rec.recoveredAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
}

export async function adminUpdateUserRole(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    }

    const updates = {};
    if (req.body.role !== undefined) {
      if (!USER_ROLES.includes(req.body.role)) {
        return res.status(400).json({ success: false, message: 'Invalid user role.' });
      }
      updates.role = req.body.role;
    }
    if (typeof req.body.isActive === 'boolean') {
      if (id === req.user._id.toString() && !req.body.isActive) {
        return res.status(400).json({
          success: false,
          message: 'Administrators cannot deactivate their own account.',
        });
      }
      updates.isActive = req.body.isActive;
    }

    const updated = await User.findByIdAndUpdate(id, { $set: updates }, { new: true });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    return res.status(200).json({
      success: true,
      user: updated.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function adminFlagReport(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid report ID.' });
    }

    const isSuspicious = Boolean(req.body.isSuspicious);
    const flaggedReason = sanitizeString(req.body.flaggedReason, 300);

    const updated = await ItemReport.findByIdAndUpdate(
      id,
      {
        $set: {
          isSuspicious,
          flaggedReason: isSuspicious ? flaggedReason || 'Flagged by administrator' : '',
          status: isSuspicious ? 'flagged' : 'open',
        },
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Report not found.' });
    }

    return res.status(200).json({
      success: true,
      report: updated.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function adminResolveMatch(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid match ID.' });
    }

    const action = sanitizeString(req.body.action, 30);
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ success: false, message: 'action must be approve or reject.' });
    }

    const match = await Match.findById(id);
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }

    match.status = action === 'approve' ? 'verified' : 'rejected';
    match.reviewedBy = req.user._id;
    match.notes = sanitizeString(req.body.note, 400) || `Admin ${action}d match.`;
    await match.save();

    return res.status(200).json({
      success: true,
      match: { id: match._id.toString(), status: match.status },
    });
  } catch (error) {
    return next(error);
  }
}
