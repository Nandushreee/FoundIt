import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { ItemReport } from '../src/models/ItemReport.js';
import { User } from '../src/models/User.js';
import { cleanupAndDisconnectTestDb, connectTestDb } from './testDbHelper.js';

const app = createApp();

// 1x1 transparent PNG
const SAMPLE_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

describe('Lost & Found Core Reports', () => {
  let studentToken;
  let otherStudentToken;

  before(async () => {
    const connected = await connectTestDb('reports');
    assert.equal(connected, true);
  });

  beforeEach(async () => {
    await Promise.all([ItemReport.deleteMany({}), User.deleteMany({})]);

    const reg1 = await request(app).post('/api/auth/register').send({
      name: 'Alice Student',
      email: 'alice@campus.edu',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });
    studentToken = reg1.body.token;

    const reg2 = await request(app).post('/api/auth/register').send({
      name: 'Bob Finder',
      email: 'bob@campus.edu',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });
    otherStudentToken = reg2.body.token;
  });

  after(async () => {
    await cleanupAndDisconnectTestDb();
  });

  test('submits lost and found reports, hides privateCharacteristics publicly, and supports search', async () => {
    const lostRes = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${studentToken}`)
      .field('reportType', 'lost')
      .field('itemName', 'Black Samsung Water Bottle')
      .field('category', 'Bottles and Containers')
      .field('description', 'Insulated matte black water bottle lost near central library')
      .field('colour', 'Black')
      .field('brand', 'Samsung')
      .field('locationZone', 'Central Library')
      .field('eventDate', new Date().toISOString())
      .field('privateCharacteristics', 'Initials AP scratched under the cap')
      .attach('image', SAMPLE_PNG, { filename: 'bottle.png', contentType: 'image/png' });

    assert.equal(lostRes.status, 201);
    assert.ok(lostRes.body.report.imageUrl);
    assert.equal(lostRes.body.report.privateCharacteristics, 'Initials AP scratched under the cap');

    const foundRes = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${otherStudentToken}`)
      .field('reportType', 'found')
      .field('itemName', 'Black Samsung Bottle')
      .field('category', 'Bottles and Containers')
      .field('description', 'Found black bottle with ID 20269876 inside pouch near library')
      .field('colour', 'Black')
      .field('brand', 'Samsung')
      .field('locationZone', 'Central Library')
      .field('eventDate', new Date().toISOString())
      .field('privateCharacteristics', 'Secret sticker inside lid and initials AP');

    assert.equal(foundRes.status, 201);
    const foundId = foundRes.body.report.id;

    // Public browse must NOT expose privateCharacteristics or raw long ID numbers
    const browseRes = await request(app).get('/api/reports?q=Samsung');
    assert.equal(browseRes.status, 200);
    assert.equal(browseRes.body.reports.length, 2);

    const publicFound = browseRes.body.reports.find((r) => r.id === foundId);
    assert.equal('privateCharacteristics' in publicFound, false);
    assert.equal(publicFound.description.includes('20269876'), false);

    // Other student viewing detail must NOT see privateCharacteristics
    const detailOther = await request(app)
      .get(`/api/reports/${foundId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(detailOther.status, 200);
    assert.equal('privateCharacteristics' in detailOther.body.report, false);
  });

  test('rejects unsupported image types and invalid report payloads', async () => {
    const badMime = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${studentToken}`)
      .field('reportType', 'lost')
      .field('itemName', 'Test Item')
      .field('category', 'Electronics')
      .field('description', 'Valid description text here')
      .field('locationZone', 'Central Library')
      .field('eventDate', new Date().toISOString())
      .attach('image', Buffer.from('not-an-image'), {
        filename: 'script.txt',
        contentType: 'text/plain',
      });

    assert.equal(badMime.status, 400);
    assert.match(badMime.body.message, /Unsupported image type/);

    const badPayload = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        reportType: 'lost',
        itemName: 'X',
        category: 'InvalidCategory',
        description: 'short',
      });

    assert.equal(badPayload.status, 400);
  });
});
