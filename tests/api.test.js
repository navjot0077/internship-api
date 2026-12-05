const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/server');

let server;
let baseUrl;
const uniqueEmail = `student-${Date.now()}@example.com`;

before(async () => {
  await new Promise((resolve) => {
    // Port 0 tells Node to pick any free temporary port
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

describe('Internship Board API Integration & Security Tests', () => {
  it('GET /api/internships returns 200 and seeded internships', async () => {
    const res = await fetch(`${baseUrl}/api/internships`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.status, 'success');
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length >= 5);
  });

  it('includes Helmet security headers and rate-limit headers', async () => {
    const res = await fetch(`${baseUrl}/api/health`);

    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(res.headers.get('ratelimit-limit'));
  });

  it('POST /api/internships/INT-101/apply accepts a valid application', async () => {
    const res = await fetch(`${baseUrl}/api/internships/INT-101/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        applicant_name: 'Test Student',
        applicant_email: uniqueEmail,
        portfolio_url: 'https://github.com/teststudent',
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 201);
    assert.equal(body.status, 'success');
    assert.equal(body.data.status, 'submitted');
  });

  it('POST /api/internships/INT-101/apply blocks duplicate applications with 409', async () => {
    const res = await fetch(`${baseUrl}/api/internships/INT-101/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        applicant_name: 'Test Student',
        applicant_email: uniqueEmail,
        portfolio_url: 'https://github.com/teststudent',
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 409);
    assert.equal(body.status, 'error');
  });

  it('POST /api/internships/INT-101/apply rejects invalid name, email, and unsafe URL with 400', async () => {
    const res = await fetch(`${baseUrl}/api/internships/INT-101/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        applicant_name: 'A',
        applicant_email: 'not-an-email',
        portfolio_url: 'javascript:alert(1)',
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.status, 'error');
    assert.equal(body.error.details.length, 3);
  });
});