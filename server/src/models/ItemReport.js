import mongoose from 'mongoose';
import { ITEM_CATEGORIES, REPORT_STATUSES } from '../config/categories.js';

const itemReportSchema = new mongoose.Schema(
  {
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reportType: {
      type: String,
      enum: ['lost', 'found'],
      required: true,
      index: true,
    },
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      minlength: [2, 'Item name must be at least 2 characters'],
      maxlength: [120, 'Item name cannot exceed 120 characters'],
    },
    category: {
      type: String,
      enum: ITEM_CATEGORIES,
      required: [true, 'Category is required'],
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [1500, 'Description cannot exceed 1500 characters'],
    },
    colour: {
      type: String,
      trim: true,
      maxlength: [60, 'Colour cannot exceed 60 characters'],
      default: '',
    },
    brand: {
      type: String,
      trim: true,
      maxlength: [80, 'Brand cannot exceed 80 characters'],
      default: '',
    },
    imageUrl: {
      type: String,
      default: null,
    },
    imageStorageProvider: {
      type: String,
      enum: ['none', 'local', 'firebase'],
      default: 'none',
    },
    imageAnalysis: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    textAnalysis: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    location: {
      zone: {
        type: String,
        required: [true, 'Campus location is required'],
        trim: true,
        maxlength: [100, 'Location zone cannot exceed 100 characters'],
      },
      details: {
        type: String,
        trim: true,
        maxlength: [200, 'Location details cannot exceed 200 characters'],
        default: '',
      },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number },
      },
    },
    eventDate: {
      type: Date,
      required: [true, 'Approximate date/time is required'],
      index: true,
    },
    privateCharacteristics: {
      type: String,
      trim: true,
      maxlength: [1000, 'Private characteristics cannot exceed 1000 characters'],
      default: '',
      select: false,
    },
    status: {
      type: String,
      enum: REPORT_STATUSES,
      default: 'open',
      index: true,
    },
    isSuspicious: {
      type: Boolean,
      default: false,
      index: true,
    },
    flaggedReason: {
      type: String,
      trim: true,
      maxlength: [300, 'Flag reason cannot exceed 300 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

itemReportSchema.index({ reportType: 1, status: 1, category: 1, eventDate: -1 });
itemReportSchema.index({ reporterId: 1, createdAt: -1 });
itemReportSchema.index({
  itemName: 'text',
  description: 'text',
  brand: 'text',
  colour: 'text',
  'location.zone': 'text',
});

itemReportSchema.methods.toSafeObject = function toSafeObject({ includePrivate = false } = {}) {
  const safe = {
    id: this._id.toString(),
    reporterId:
      typeof this.reporterId === 'object' && this.reporterId?._id
        ? this.reporterId._id.toString()
        : this.reporterId?.toString(),
    reportType: this.reportType,
    itemName: this.itemName,
    category: this.category,
    description: this.description,
    colour: this.colour,
    brand: this.brand,
    imageUrl: this.imageUrl,
    imageAnalysis: this.imageAnalysis,
    location: this.location,
    eventDate: this.eventDate,
    status: this.status,
    isSuspicious: this.isSuspicious,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };

  if (includePrivate) {
    safe.privateCharacteristics = this.privateCharacteristics || '';
    if (this.flaggedReason) {
      safe.flaggedReason = this.flaggedReason;
    }
  }

  return safe;
};

export const ItemReport = mongoose.model('ItemReport', itemReportSchema);
