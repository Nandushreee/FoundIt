import crypto from 'node:crypto';
import { env } from '../../config/env.js';

/**
 * Dispatches push notifications via Firebase Cloud Messaging when service account
 * credentials are configured. Always degrades gracefully to in-app-only notifications.
 */
export async function sendPushNotification({ fcmToken, title, body, data = {} }) {
  if (!env.services.firebaseConfigured || !fcmToken) {
    return { delivered: false, provider: 'in-app-only' };
  }

  try {
    const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const claim = Buffer.from(
      JSON.stringify({
        iss: clientEmail,
        scope: 'https://www.googleapis.com/auth/firebase.messaging',
        aud: 'https://oauth2.googleapis.com/token',
        exp: now + 3600,
        iat: now,
      })
    ).toString('base64url');

    const signer = crypto.createSign('RSA-SHA256');
    signer.update(`${header}.${claim}`);
    const assertion = `${header}.${claim}.${signer.sign(privateKey, 'base64url')}`;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
    });

    if (!tokenRes.ok) {
      throw new Error(`FCM OAuth token exchange failed (${tokenRes.status})`);
    }

    const { access_token: accessToken } = await tokenRes.json();
    const fcmUrl = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/messages:send`;

    const res = await fetch(fcmUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: {
          token: fcmToken,
          notification: { title, body },
          data: Object.fromEntries(
            Object.entries(data).map(([k, v]) => [k, String(v)])
          ),
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`FCM send failed (${res.status})`);
    }

    return { delivered: true, provider: 'fcm' };
  } catch (err) {
    if (env.nodeEnv !== 'test') {
      console.warn(`[FCM] Push delivery skipped (${err.message}); using in-app notification.`);
    }
    return { delivered: false, provider: 'in-app-only', error: err.message };
  }
}
