/**
 * Work Logger API integration smoke/security tests.
 *
 * Save as: backend/tests/api.integration.test.mjs
 * Run from repository root:
 *   node --test backend/tests/api.integration.test.mjs
 *
 * These tests deliberately do not authenticate with Google or use a live
 * database. They verify HTTP -> Express router -> authentication middleware.
 * They are a first layer, not a replacement for authenticated CRUD tests.
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';

import groupRoutes from '../src/routes/groupRoutes.js';
import workLogRoutes from '../src/routes/workLogRoutes.js';
import reportRoutes from '../src/routes/reportRoutes.js';
import scheduledItemRoutes from '../src/routes/scheduledItemRoutes.js';

const app = express();
app.use(express.json());
app.use('/api/groups', groupRoutes);
app.use('/api/worklogs', workLogRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/scheduled-items', scheduledItemRoutes);

const server = app.listen(0, '127.0.0.1');
await new Promise((resolve, reject) => {
  if (server.listening) return resolve();
  server.once('listening', resolve);
  server.once('error', reject);
});
const baseUrl = `http://127.0.0.1:${server.address().port}`;
after(() => new Promise((resolve, reject) => {
  server.close(error => error ? reject(error) : resolve());
}));

async function expectUnauthorized(path, options = {}, expectedMessage = 'Authentication required') {
  const response = await fetch(`${baseUrl}${path}`, options);
  assert.equal(response.status, 401, `Expected 401 from ${path}; received ${response.status}`);
  const body = await response.json();
  assert.equal(body.error, expectedMessage);
}

test('Integration 1: groups cannot be listed without a token', async () => {
  await expectUnauthorized('/api/groups');
});

test('Integration 2: groups cannot be created without a token', async () => {
  await expectUnauthorized('/api/groups', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ group_type: 'course', group_name: 'Test course' }),
  });
});

test('Integration 3: work logs cannot be accessed without a token', async () => {
  await expectUnauthorized('/api/worklogs');
});

test('Integration 4: reports cannot be accessed without a token', async () => {
  await expectUnauthorized('/api/reports/monthly?year=2026&month=12');
});

test('Integration 5: scheduled tasks cannot be accessed without a token', async () => {
  await expectUnauthorized('/api/scheduled-items');
});

test('Integration 6: malformed bearer token is rejected', async () => {
  await expectUnauthorized('/api/groups', {
    headers: { Authorization: 'Bearer not-a-valid-jwt' },
  }, 'Invalid or expired token');
});
