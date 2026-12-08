import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { ItemReport } from '../src/models/ItemReport.js';
import { Match } from '../src/models/Match.js';
import { Notification } from '../src/models/Notification.js';
import { Recovery } from '../src/models/Recovery.js';
import { User } from '../src/models/User.js';
import { Verification } from '../src/models/Verification.js';
import { cleanupAndDisconnectTestDb, connectTestDb } from './testDbHelper.js';

const app = createApp();

describe('End-to-End AI Matching, Verification, Notifications, Recovery & Admin Workflow', () => {
  let lostUserToken;
  let foundUserToken;
  let outsiderToken;
  let staffToken;
  let adminToken;

  before(async () => {
    const connected = await connectTestDb('workflow');
    assert.equal(connected, true);
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      ItemReport.deleteMany({}),
      Match.deleteMany({}),
      Verification.deleteMany({}),
      Recovery.deleteMany({}),
      Notification.deleteMany({}),
    ]);

    const regLost = await request(app).post('/api/auth/register').send({
      name: 'Lost Owner',
      email: 'owner@campus.edu',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });
    lostUserToken = regLost.body.token;

    const regFound = await request(app).post('/api/auth/register').send({
      name: 'Finder Student',
      email: 'finder@campus.edu',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });
    foundUserToken = regFound.body.token;

    const regOutsider = await request(app).post('/api/auth/register').send({
      name: 'Outsider Student',
      email: 'outsider@campus.edu',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });
    outsiderToken = regOutsider.body.token;

    const passwordHash = await bcrypt.hash('StaffPass123!', 10);
    await User.create([
      {
        name: 'Campus Staff',
        email: 'staff@campus.edu',
        passwordHash,
        role: 'staff',
      },
      {
        name: 'Platform Admin',
        email: 'admin@campus.edu',
        passwordHash,
        role: 'admin',
      },
    ]);

    const staffLogin = await request(app).post('/api/auth/login').send({
      email: 'staff@campus.edu',
      password: 'StaffPass123!',
    });
    staffToken = staffLogin.body.token;

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@campus.edu',
      password: 'StaffPass123!',
    });
    adminToken = adminLogin.body.token;
  });

  after(async () => {
    await cleanupAndDisconnectTestDb();
  });

  test('executes matching -> duplicate prevention -> verification failure -> staff approval -> recovery -> dashboards', async () => {
    const nowIso = new Date().toISOString();

    // 1. Submit Lost Report
    const lostRes = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${lostUserToken}`)
      .send({
        reportType: 'lost',
        itemName: 'Blue Water Bottle',
        category: 'Bottles and Containers',
        description: 'Blue insulated bottle with steel cap lost near Central Library',
        colour: 'Blue',
        brand: 'Hydro Flask',
        locationZone: 'Central Library',
        eventDate: nowIso,
        privateCharacteristics: 'Yellow smiley sticker on base and initials LR',
      });
    assert.equal(lostRes.status, 201);
    const lostReportId = lostRes.body.report.id;

    // 2. Submit Found Report (synonyms: flask + metallic lid)
    const foundRes = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${foundUserToken}`)
      .send({
        reportType: 'found',
        itemName: 'Light Blue Water Flask',
        category: 'Bottles and Containers',
        description: 'Light blue water flask with metallic lid found at Central Library lobby',
        colour: 'Blue',
        brand: 'Hydro Flask',
        locationZone: 'Central Library',
        eventDate: nowIso,
        privateCharacteristics: 'Yellow smiley sticker on base and initials LR',
      });
    assert.equal(foundRes.status, 201);
    assert.ok(foundRes.body.aiWorkflow.matchesFound >= 1);

    // 3. Recompute matches should NOT create duplicate Match or duplicate Notification
    const recomputeRes = await request(app)
      .post(`/api/matches/recompute/${lostReportId}`)
      .set('Authorization', `Bearer ${lostUserToken}`);
    assert.equal(recomputeRes.status, 200);

    const matchCount = await Match.countDocuments({});
    assert.equal(matchCount, 1);

    // 4. Lost user sees match and notifications
    const matchesRes = await request(app)
      .get('/api/matches')
      .set('Authorization', `Bearer ${lostUserToken}`);
    assert.equal(matchesRes.status, 200);
    assert.equal(matchesRes.body.matches.length, 1);
    const matchId = matchesRes.body.matches[0].id;
    assert.ok(matchesRes.body.matches[0].similarityScore >= 60);

    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${lostUserToken}`);
    assert.equal(notifRes.status, 200);
    assert.equal(notifRes.body.notifications.length, 1);

    // 5. Outsider cannot access match or verification
    const outsiderMatchRes = await request(app)
      .get(`/api/matches/${matchId}`)
      .set('Authorization', `Bearer ${outsiderToken}`);
    assert.equal(outsiderMatchRes.status, 403);

    const outsiderVerifyRes = await request(app)
      .post(`/api/verifications/start/${matchId}`)
      .set('Authorization', `Bearer ${outsiderToken}`);
    assert.equal(outsiderVerifyRes.status, 403);

    // 6. Start verification and check private characteristics are NOT leaked in questions
    const startVerifyRes = await request(app)
      .post(`/api/verifications/start/${matchId}`)
      .set('Authorization', `Bearer ${lostUserToken}`);
    assert.equal(startVerifyRes.status, 200);
    const verification = startVerifyRes.body.verification;
    assert.ok(verification.questions.length >= 3);
    for (const q of verification.questions) {
      assert.equal(q.prompt.includes('smiley'), false);
    }

    // 7. Submit INCORRECT verification answers -> escalates to staff_review, NOT recovered
    const wrongSubmit = await request(app)
      .post(`/api/verifications/${verification._id}/submit`)
      .set('Authorization', `Bearer ${lostUserToken}`)
      .send({
        responses: [
          { questionId: verification.questions[0].id, answer: 'Plain red mug no sticker' },
          { questionId: verification.questions[1].id, answer: 'Unknown brand green' },
        ],
      });
    assert.equal(wrongSubmit.status, 200);
    assert.equal(wrongSubmit.body.verification.verificationResult, 'failed');
    assert.equal(wrongSubmit.body.match.status, 'staff_review');

    // Cannot confirm recovery before verification passes
    const prematureConfirm = await request(app)
      .post(`/api/recoveries/${matchId}/confirm`)
      .set('Authorization', `Bearer ${lostUserToken}`);
    assert.equal(prematureConfirm.status, 400);

    // 8. Staff manually reviews & approves verification
    const studentStaffAttempt = await request(app)
      .post(`/api/verifications/${verification._id}/staff-review`)
      .set('Authorization', `Bearer ${lostUserToken}`)
      .send({ decision: 'approve' });
    assert.equal(studentStaffAttempt.status, 403);

    const staffApprove = await request(app)
      .post(`/api/verifications/${verification._id}/staff-review`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ decision: 'approve', note: 'Owner verified sticker and ID at desk' });
    assert.equal(staffApprove.status, 200);
    assert.equal(staffApprove.body.verification.verificationResult, 'staff_approved');
    assert.equal(staffApprove.body.match.status, 'verified');

    // 9. Staff schedules handover & owner confirms recovery
    const handoverRes = await request(app)
      .post(`/api/recoveries/${matchId}/handover`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        handoverStatus: 'ready_for_pickup',
        handoverLocation: 'Central Library Desk',
        handoverNotes: 'Bring student ID card',
      });
    assert.equal(handoverRes.status, 200);
    assert.equal(handoverRes.body.recovery.handoverStatus, 'ready_for_pickup');

    const confirmRes = await request(app)
      .post(`/api/recoveries/${matchId}/confirm`)
      .set('Authorization', `Bearer ${lostUserToken}`);
    assert.equal(confirmRes.status, 200);
    assert.equal(confirmRes.body.recovery.recoveryConfirmed, true);

    const updatedLostReport = await ItemReport.findById(lostReportId);
    assert.equal(updatedLostReport.status, 'recovered');

    // 10. Dashboards & RBAC checks
    const studentDash = await request(app)
      .get('/api/dashboard/student')
      .set('Authorization', `Bearer ${lostUserToken}`);
    assert.equal(studentDash.status, 200);
    assert.equal(studentDash.body.stats.recoveredItems, 1);

    const forbiddenAdmin = await request(app)
      .get('/api/dashboard/admin')
      .set('Authorization', `Bearer ${lostUserToken}`);
    assert.equal(forbiddenAdmin.status, 403);

    const adminDash = await request(app)
      .get('/api/dashboard/admin')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminDash.status, 200);
    assert.equal(adminDash.body.metrics.recoveredItems, 1);
    assert.equal(adminDash.body.metrics.recoveryRate, 100);
  });
});
