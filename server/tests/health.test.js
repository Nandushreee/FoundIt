import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

const app = createApp();

test('GET /api/health returns service status and integration modes without exposing secrets', async () => {
  const res = await request(app).get('/api/health');

  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.app, 'Found ID!');
  assert.equal(res.body.status, 'ok');
  assert.ok(['connected', 'disconnected', 'connecting', 'disconnecting', 'unknown'].includes(res.body.database));
  assert.ok(res.body.integrations);
  assert.equal('geminiApiKey' in res.body, false);
});

test('Unknown API route returns standardized 404 JSON response', async () => {
  const res = await request(app).get('/api/does-not-exist');

  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
  assert.match(res.body.message, /Route not found/);
});
