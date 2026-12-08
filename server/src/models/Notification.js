import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = [
  'potential_match',
  'verification_requested',
  'verification_result',
  'staff_update',
  'handover_update',
  'recovery_confirmed',
];

const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    relatedMatchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      default: null,
    },
    relatedReportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ItemReport',
      default: null,
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
    dedupeKey: {
      type: String,
      trim: true,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ recipientId: 1, read: 1, createdAt: -1 });
notificationSchema.index(
  { recipientId: 1, dedupeKey: 1 },
  { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } }
);

export const Notification = mongoose.model('Notification', notificationSchema);
