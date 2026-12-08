import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const LOCAL_UPLOADS_DIR = path.resolve(__dirname, '../../../uploads');

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

/**
 * Uploads an image buffer to Firebase Storage when configured, or falls back to
 * safe local disk storage inside server/uploads with randomized filenames.
 */
export async function saveItemImage(file) {
  if (!file) {
    return { imageUrl: null, provider: 'none' };
  }

  const ext = MIME_TO_EXT[file.mimetype] || '.jpg';
  const safeName = `${crypto.randomUUID()}${ext}`;

  if (env.services.firebaseStorageConfigured) {
    // Firebase Storage REST / Admin integration point.
    // If Firebase Admin SDK is not installed or fails, fall back cleanly to local storage.
    try {
      const firebaseUrl = await tryUploadToFirebaseStorage(file, safeName);
      if (firebaseUrl) {
        return { imageUrl: firebaseUrl, provider: 'firebase' };
      }
    } catch (err) {
      if (env.nodeEnv !== 'test') {
        console.warn(`[Storage] Firebase upload failed (${err.message}); falling back to local.`);
      }
    }
  }

  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
  const destination = path.join(LOCAL_UPLOADS_DIR, safeName);
  await fs.writeFile(destination, file.buffer);

  return {
    imageUrl: `/api/uploads/${safeName}`,
    provider: 'local',
  };
}

async function tryUploadToFirebaseStorage(file, safeName) {
  const bucket = process.env.FIREBASE_STORAGE_BUCKET?.trim();
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!bucket || !projectId || !clientEmail || !privateKey) {
    return null;
  }

  // Create OAuth2 JWT assertion for Google Cloud Storage JSON API without extra heavy SDKs
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const claim = Buffer.from(
    JSON.stringify({
      iss: clientEmail,
      scope: 'https://www.googleapis.com/auth/devstorage.read_write',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    })
  ).toString('base64url');

  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${claim}`);
  const signature = signer.sign(privateKey, 'base64url');
  const assertion = `${header}.${claim}.${signature}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  if (!tokenRes.ok) {
    throw new Error(`OAuth token exchange failed (${tokenRes.status})`);
  }

  const { access_token: accessToken } = await tokenRes.json();
  const objectName = `items/${safeName}`;
  const uploadUrl = `https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(
    bucket
  )}/o?uploadType=media&name=${encodeURIComponent(objectName)}`;

  const uploadRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': file.mimetype,
    },
    body: file.buffer,
  });

  if (!uploadRes.ok) {
    throw new Error(`Firebase Storage upload failed (${uploadRes.status})`);
  }

  return `https://storage.googleapis.com/${bucket}/${objectName}`;
}

export function isSafeUploadFilename(filename) {
  return /^[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$/i.test(filename);
}
