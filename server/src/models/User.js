import mongoose from 'mongoose';

export const USER_ROLES = ['student', 'staff', 'admin'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required() {
        return this.authProvider !== 'google';
      },
      select: false,
    },
    authProvider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local',
    },
    googleId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      select: false,
    },
    avatarUrl: {
      type: String,
      trim: true,
      default: '',
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'student',
      index: true,
    },
    studentIdentifier: {
      type: String,
      trim: true,
      maxlength: [50, 'Student ID cannot exceed 50 characters'],
      select: false,
    },
    fcmToken: {
      type: String,
      trim: true,
      select: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.toSafeObject = function toSafeObject({ includePrivate = false } = {}) {
  const safe = {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    authProvider: this.authProvider || 'local',
    avatarUrl: this.avatarUrl || '',
    isActive: this.isActive,
    createdAt: this.createdAt,
  };

  if (includePrivate && this.studentIdentifier) {
    safe.studentIdentifier = this.studentIdentifier;
  }

  return safe;
};

export const User = mongoose.model('User', userSchema);
