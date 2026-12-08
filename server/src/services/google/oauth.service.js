import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';

const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const VALID_ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

let cachedKeys = null;
let cacheExpiresAt = 0;
let customVerifier = null;

/**
 * Allows automated tests to supply a deterministic token verifier without network calls.
 */
export function setGoogleVerifierForTests(fn) {
  customVerifier = fn;
}

export function getGoogleClientId() {
  return process.env.GOOGLE_CLIENT_ID?.trim() || env.googleClientId || '';
}

async function fetchGooglePublicKeys() {
  const now = Date.now();
  if (cachedKeys && now < cacheExpiresAt) {
    return cachedKeys;
  }

  const response = await fetch(GOOGLE_JWKS_URL, {
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) {
    throw new Error(`Unable to fetch Google JWKS (${response.status})`);
  }

  const body = await response.json();
  if (!Array.isArray(body.keys)) {
    throw new Error('Invalid Google JWKS payload');
  }

  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;

  cachedKeys = body.keys;
  cacheExpiresAt = now + ttlMs;
  return cachedKeys;
}

/**
 * Cryptographically verifies a Google Identity Services ID token against Google's JWKS.
 */
export async function verifyGoogleIdToken(idToken) {
  const clientId = getGoogleClientId();
  if (!clientId) {
    const err = new Error(
      'Google Sign-In is not configured on this server. Set GOOGLE_CLIENT_ID in server/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  if (!idToken || typeof idToken !== 'string') {
    const err = new Error('Google credential token is required.');
    err.statusCode = 400;
    throw err;
  }

  if (customVerifier) {
    return customVerifier(idToken, clientId);
  }

  const decodedComplete = jwt.decode(idToken, { complete: true });
  if (!decodedComplete || !decodedComplete.header?.kid) {
    const err = new Error('Malformed Google ID token.');
    err.statusCode = 401;
    throw err;
  }

  const keys = await fetchGooglePublicKeys();
  const jwk = keys.find((k) => k.kid === decodedComplete.header.kid);
  if (!jwk) {
    const err = new Error('Google signing key not found. Please retry sign-in.');
    err.statusCode = 401;
    throw err;
  }

  const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const payload = jwt.verify(idToken, publicKey, {
    algorithms: ['RS256'],
    audience: clientId,
    issuer: VALID_ISSUERS,
  });

  if (!payload.email || payload.email_verified !== true) {
    const err = new Error('Google account email must be verified to sign in.');
    err.statusCode = 401;
    throw err;
  }

  return {
    googleId: payload.sub,
    email: String(payload.email).toLowerCase(),
    name: payload.name || payload.email.split('@')[0],
    avatarUrl: payload.picture || '',
  };
}
