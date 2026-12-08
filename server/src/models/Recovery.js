import mongoose from 'mongoose';

export const HANDOVER_STATUSES = [
  'pending_schedule',
  'ready_for_pickup',
  'handed_over',
  'completed',
];

const recoverySchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: true,
      unique: true,
    },
    verificationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Verification',
      required: true,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    handoverStatus: {
      type: String,
      enum: HANDOVER_STATUSES,
      default: 'pending_schedule',
      index: true,
    },
    handoverLocation: {
      type: String,
      trim: true,
      maxlength: 200,
      default: 'Campus Lost & Found Desk (Student Union)',
    },
    handoverNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    recoveryConfirmed: {
      type: Boolean,
      default: false,
      index: true,
    },
    confirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    recoveredAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const Recovery = mongoose.model('Recovery', recoverySchema);
