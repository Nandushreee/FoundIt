import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { sendPushNotification } from '../services/google/fcm.service.js';

/**
 * Agent 5: Notification and Coordination Agent
 * Creates deduplicated in-app notifications and dispatches optional FCM push alerts.
 */
export async function notifyUser({
  recipientId,
  title,
  message,
  type,
  relatedMatchId = null,
  relatedReportId = null,
  dedupeKey = null,
}) {
  if (!recipientId) return null;

  try {
    let notification;
    if (dedupeKey) {
      const existing = await Notification.findOne({ recipientId, dedupeKey });
      if (existing) {
        return existing;
      }
    }

    notification = await Notification.create({
      recipientId,
      title,
      message,
      type,
      relatedMatchId,
      relatedReportId,
      dedupeKey,
    });

    const recipient = await User.findById(recipientId).select('+fcmToken');
    if (recipient?.fcmToken) {
      await sendPushNotification({
        fcmToken: recipient.fcmToken,
        title,
        body: message,
        data: {
          type,
          matchId: relatedMatchId || '',
          reportId: relatedReportId || '',
        },
      });
    }

    return notification;
  } catch (err) {
    // Handle duplicate key race condition gracefully
    if (err?.code === 11000) {
      return Notification.findOne({ recipientId, dedupeKey });
    }
    throw err;
  }
}

export async function notifyPotentialMatches(savedMatches) {
  const notifications = [];
  for (const item of savedMatches) {
    if (!item.isNew) continue;

    const { match, lostReport, foundReport } = item;
    const matchId = match._id.toString();

    const lostNotif = await notifyUser({
      recipientId: lostReport.reporterId,
      title: 'Potential Match Found',
      message: `AI detected a potential match (${match.similarityScore}% similarity) for your lost "${lostReport.itemName}". Complete ownership verification to proceed.`,
      type: 'potential_match',
      relatedMatchId: match._id,
      relatedReportId: lostReport._id,
      dedupeKey: `match:${matchId}:lost`,
    });

    const foundNotif = await notifyUser({
      recipientId: foundReport.reporterId,
      title: 'Possible Owner Match Detected',
      message: `Your found "${foundReport.itemName}" matched a lost report (${match.similarityScore}% similarity).`,
      type: 'potential_match',
      relatedMatchId: match._id,
      relatedReportId: foundReport._id,
      dedupeKey: `match:${matchId}:found`,
    });

    if (lostNotif) notifications.push(lostNotif);
    if (foundNotif) notifications.push(foundNotif);
  }
  return notifications;
}
