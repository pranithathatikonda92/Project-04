process.env.JWT_SECRET = 'test-only-secret-key-at-least-32-characters-long';process.env.JWT_SECRET = 'test-only-secret-key-at-least-32-characters-long';
const request = require('supertest');
jest.mock('../src/config/db', () => ({
  pool: {
    query: jest.fn(),
    getConnection: jest.fn(),
  },
  checkDbConnection: jest.fn().mockResolvedValue(true),
}));jest.mock('../src/config/db', () => ({
  pool: {
    query: jest.fn(),
    getConnection: jest.fn(),
  },
  checkDbConnection: jest.fn().mockResolvedValue(true),
}));

const app = require('../src/server');

describe('Blog API - Health and Monitoring', () => {
  test('GET /healthz should return 200 and healthy status', async () => {
    const response = await request(app).get('/healthz');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  test('GET /unknown should return 404', async () => {
    const response = await request(app).get('/unknown');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Route not found' });
  });

  test('GET /metrics should return Prometheus metrics', async () => {
    const response = await request(app).get('/metrics');

    expect(response.status).toBe(200);
    expect(response.text).toContain('http_request_duration_seconds');
  });
});

describe('Blog API - Authentication Validation', () => {
  test('POST /api/auth/register should reject invalid input', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'A',
        email: 'invalid-email',
        password: '123'
      });

    expect(response.status).toBe(400);
    expect(response.body.errors).toBeDefined();
  });

  test('POST /api/auth/login should reject invalid email', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'invalid-email',
        password: 'password123'
      });

    expect(response.status).toBe(400);
    expect(response.body.errors).toBeDefined();
  });
});

describe('Blog API - Post Validation', () => {
  test('POST /api/posts should reject invalid input without authentication', async () => {
    const response = await request(app)
      .post('/api/posts')
      .send({
        title: 'A',
        body: 'Too short'
      });

    expect(response.status).toBe(401);
  });
});

