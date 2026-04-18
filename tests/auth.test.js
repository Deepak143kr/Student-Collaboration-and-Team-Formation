require('dotenv').config();
const request = require('supertest');
const app = require('../src/server'); // Assuming app is exported from server.js

describe('Auth API Checks', () => {
  it('should return 400 for invalid email on register', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'not-an-email', password: 'password123' });
    
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe('validation_error');
  });

  it('should return 400 for short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: 'short' });
    
    expect(res.statusCode).toBe(400);
  });
});
