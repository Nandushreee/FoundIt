import { Notification } from '../models/Notification.js';
import { isValidObjectId } from '../utils/validators.js';

export async function listNotifications(req, res, next) {
  try {
    const filter = { recipientId: req.user._id };
    if (req.query.unreadOnly === 'true') {
      filter.read = false;
    }

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).limit(50),
      Notification.countDocuments({ recipientId: req.user._id, read: false }),
    ]);

    return res.status(200).json({
      success: true,
      unreadCount,
      notifications: notifications.map((n) => ({
        id: n._id.toString(),
        title: n.title,
        message: n.message,
        type: n.type,
        read: n.read,
        relatedMatchId: n.relatedMatchId?.toString() || null,
        relatedReportId: n.relatedReportId?.toString() || null,
        createdAt: n.createdAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
    }

    const updated = await Notification.findOneAndUpdate(
      { _id: id, recipientId: req.user._id },
      { $set: { read: true } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    return res.status(200).json({
      success: true,
      notification: {
        id: updated._id.toString(),
        read: updated.read,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany(
      { recipientId: req.user._id, read: false },
      { $set: { read: true } }
    );

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
    });
  } catch (error) {
    return next(error);
  }
}
