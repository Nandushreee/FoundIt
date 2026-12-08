import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { setGoogleVerifierForTests } from '../src/services/google/oauth.service.js';
import { cleanupAndDisconnectTestDb, connectTestDb } from './testDbHelper.js';

const app = createApp();

describe('Authentication & RBAC', () => {
  before(async () => {
    const connected = await connectTestDb('auth');
    assert.equal(connected, true, 'Expected test MongoDB database to connect');
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  after(async () => {
    await cleanupAndDisconnectTestDb();
  });

  test('registers a student account, ignores client-supplied admin role, and hashes password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Maya Patel',
      email: 'maya@campus.edu',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      studentIdentifier: 'STU-9912',
      role: 'admin',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.user.role, 'student');
    assert.equal(res.body.user.studentIdentifier, 'STU-9912');
    assert.ok(res.body.token);
    assert.equal('passwordHash' in res.body.user, false);

    const dbUser = await User.findOne({ email: 'maya@campus.edu' }).select('+passwordHash');
    assert.ok(dbUser);
    assert.notEqual(dbUser.passwordHash, 'Password123!');
  });

  test('rejects duplicate email registration and mismatched passwords', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Maya Patel',
      email: 'maya@campus.edu',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Maya Two',
      email: 'maya@campus.edu',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });
    assert.equal(dupRes.status, 409);

    const mismatchRes = await request(app).post('/api/auth/register').send({
      name: 'Sam',
      email: 'sam@campus.edu',
      password: 'Password123!',
      confirmPassword: 'DifferentPassword!',
    });
    assert.equal(mismatchRes.status, 400);
  });

  test('logs in existing user, accesses /api/auth/me, and rejects invalid password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Jordan Lee',
      email: 'jordan@campus.edu',
      password: 'StrongPassword9',
      confirmPassword: 'StrongPassword9',
    });

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'jordan@campus.edu',
      password: 'WrongPassword',
    });
    assert.equal(badLogin.status, 401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'jordan@campus.edu',
      password: 'StrongPassword9',
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, 'jordan@campus.edu');

    const unauthRes = await request(app).get('/api/auth/me');
    assert.equal(unauthRes.status, 401);
  });

  test('authorize middleware enforces role-based access control', async () => {
    const { authorize } = await import('../src/middleware/auth.js');
    const middleware = authorize('staff', 'admin');

    let nextCalled = false;
    const reqStudent = { user: { _id: new mongoose.Types.ObjectId(), role: 'student' } };
    const resMock = {
      statusCode: 200,
      payload: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.payload = body;
        return this;
      },
    };

    middleware(reqStudent, resMock, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, false);
    assert.equal(resMock.statusCode, 403);

    const reqStaff = { user: { _id: new mongoose.Types.ObjectId(), role: 'staff' } };
    middleware(reqStaff, resMock, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
  });

  test('Google Sign-In reports 503 when unconfigured and authenticates verified tokens when configured', async () => {
    const prevClientId = process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_ID;

    const provDisabled = await request(app).get('/api/auth/providers');
    assert.equal(provDisabled.status, 200);
    assert.equal(provDisabled.body.providers.googleEnabled, false);

    const unconfiguredRes = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'fake-token' });
    assert.equal(unconfiguredRes.status, 503);

    process.env.GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';
    setGoogleVerifierForTests(async (token) => {
      assert.equal(token, 'valid-google-id-token');
      return {
        googleId: 'google-sub-123',
        email: 'google.student@campus.edu',
        name: 'Google Student',
        avatarUrl: 'https://example.com/avatar.png',
      };
    });

    try {
      const provEnabled = await request(app).get('/api/auth/providers');
      assert.equal(provEnabled.status, 200);
      assert.equal(provEnabled.body.providers.googleEnabled, true);

      const googleRes = await request(app)
        .post('/api/auth/google')
        .send({ credential: 'valid-google-id-token' });
      assert.equal(googleRes.status, 200);
      assert.equal(googleRes.body.user.email, 'google.student@campus.edu');
      assert.equal(googleRes.body.user.role, 'student');
      assert.equal(googleRes.body.user.authProvider, 'google');
      assert.ok(googleRes.body.token);

      // Password login on Google-only account returns clean 401 message
      const pwLoginRes = await request(app).post('/api/auth/login').send({
        email: 'google.student@campus.edu',
        password: 'SomePassword123!',
      });
      assert.equal(pwLoginRes.status, 401);
      assert.match(pwLoginRes.body.message, /Sign in with Google/);

      // /api/auth/me works with the issued Google session token
      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${googleRes.body.token}`);
      assert.equal(meRes.status, 200);
      assert.equal(meRes.body.user.email, 'google.student@campus.edu');
    } finally {
      setGoogleVerifierForTests(null);
      if (prevClientId === undefined) {
        delete process.env.GOOGLE_CLIENT_ID;
      } else {
        process.env.GOOGLE_CLIENT_ID = prevClientId;
      }
    }
  });
});
