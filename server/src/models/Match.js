import mongoose from 'mongoose';

export const MATCH_STATUSES = [
  'pending',
  'verification_in_progress',
  'verified',
  'rejected',
  'staff_review',
  'resolved',
];

const matchSchema = new mongoose.Schema(
  {
    lostReportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ItemReport',
      required: true,
      index: true,
    },
    foundReportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ItemReport',
      required: true,
      index: true,
    },
    similarityScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    scoreBreakdown: {
      category: { type: Number, default: 0 },
      description: { type: Number, default: 0 },
      image: { type: Number, default: 0 },
      colourBrand: { type: Number, default: 0 },
      location: { type: Number, default: 0 },
      time: { type: Number, default: 0 },
    },
    matchingReasons: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: MATCH_STATUSES,
      default: 'pending',
      index: true,
    },
    staffRequested: {
      type: Boolean,
      default: false,
    },
    rejectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate match records for the same lost/found pair
matchSchema.index({ lostReportId: 1, foundReportId: 1 }, { unique: true });

export const Match = mongoose.model('Match', matchSchema);
