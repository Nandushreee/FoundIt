import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { AUTH_COOKIE_NAME, signAuthToken } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { getGoogleClientId, verifyGoogleIdToken } from '../services/google/oauth.service.js';
import { isValidEmail, isValidPassword, sanitizeString } from '../utils/validators.js';

const SALT_ROUNDS = 10;

function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export async function register(req, res, next) {
  try {
    const name = sanitizeString(req.body.name, 100);
    const email = sanitizeString(req.body.email, 150).toLowerCase();
    const password = req.body.password;
    const confirmPassword = req.body.confirmPassword;
    const studentIdentifier = sanitizeString(req.body.studentIdentifier, 50);

    if (!name || name.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Full name must be at least 2 characters.',
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid college email address.',
      });
    }

    if (!isValidPassword(password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be between 8 and 128 characters.',
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.',
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Role is always forced to 'student' on public registration (never trust client-submitted roles)
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: 'student',
      studentIdentifier: studentIdentifier || undefined,
    });

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: user.toSafeObject({ includePrivate: true }),
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const email = sanitizeString(req.body.email, 150).toLowerCase();
    const password = req.body.password;

    if (!isValidEmail(email) || typeof password !== 'string' || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const user = await User.findOne({ email }).select('+passwordHash +studentIdentifier');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This account has been deactivated. Contact campus administration.',
      });
    }

    if (!user.passwordHash) {
      return res.status(401).json({
        success: false,
        message: 'This account uses Sign in with Google. Please continue with Google.',
      });
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: user.toSafeObject({ includePrivate: true }),
    });
  } catch (error) {
    return next(error);
  }
}

export function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
  });

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

export function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user.toSafeObject({ includePrivate: true }),
  });
}

export async function updateFcmToken(req, res, next) {
  try {
    const fcmToken = sanitizeString(req.body.fcmToken, 500);
    if (!fcmToken) {
      return res.status(400).json({
        success: false,
        message: 'fcmToken is required.',
      });
    }

    await User.findByIdAndUpdate(req.user._id, { fcmToken });
    return res.status(200).json({
      success: true,
      message: 'Push notification token updated.',
    });
  } catch (error) {
    return next(error);
  }
}

export function getAuthProviders(_req, res) {
  const googleClientId = getGoogleClientId();
  return res.status(200).json({
    success: true,
    providers: {
      googleEnabled: Boolean(googleClientId),
      googleClientId: googleClientId || null,
    },
  });
}

export async function googleSignIn(req, res, next) {
  try {
    const credential = req.body.credential || req.body.idToken;
    const googleProfile = await verifyGoogleIdToken(credential);

    let user = await User.findOne({
      $or: [{ googleId: googleProfile.googleId }, { email: googleProfile.email }],
    }).select('+studentIdentifier +googleId');

    if (user) {
      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          message: 'This account has been deactivated. Contact campus administration.',
        });
      }
      if (!user.googleId) {
        user.googleId = googleProfile.googleId;
      }
      if (!user.avatarUrl && googleProfile.avatarUrl) {
        user.avatarUrl = googleProfile.avatarUrl;
      }
      await user.save();
    } else {
      // Role is always forced to 'student' on public Google registration
      user = await User.create({
        name: sanitizeString(googleProfile.name, 100) || 'Campus Student',
        email: googleProfile.email,
        authProvider: 'google',
        googleId: googleProfile.googleId,
        avatarUrl: sanitizeString(googleProfile.avatarUrl, 500),
        role: 'student',
      });
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: 'Signed in with Google successfully.',
      token,
      user: user.toSafeObject({ includePrivate: true }),
    });
  } catch (error) {
    return next(error);
  }
}
