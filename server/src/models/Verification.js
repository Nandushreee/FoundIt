import mongoose from 'mongoose';

export const VERIFICATION_RESULTS = [
  'pending',
  'passed',
  'inconclusive',
  'failed',
  'staff_approved',
  'staff_rejected',
];

const verificationSchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: true,
      unique: true,
    },
    claimantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    questions: [
      {
        id: { type: String, required: true },
        prompt: { type: String, required: true },
        focus: { type: String, default: 'detail' },
      },
    ],
    responses: [
      {
        questionId: { type: String, required: true },
        answer: { type: String, required: true, maxlength: 1000 },
      },
    ],
    evaluation: {
      source: { type: String, default: '' },
      score: { type: Number, min: 0, max: 100 },
      recommendation: { type: String, default: '' },
      summary: { type: String, default: '' },
    },
    verificationResult: {
      type: String,
      enum: VERIFICATION_RESULTS,
      default: 'pending',
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    auditTrail: [
      {
        action: { type: String, required: true },
        actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        actorName: { type: String, default: '' },
        actorRole: { type: String, default: '' },
        note: { type: String, default: '' },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
  }
);

export const Verification = mongoose.model('Verification', verificationSchema);
