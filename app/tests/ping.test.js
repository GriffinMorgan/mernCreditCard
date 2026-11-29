const request = require('supertest');
const { startApp, stopApp } = require('./helpers');

let app;
beforeAll(async () => { app = await startApp(); });
afterAll(stopApp);

describe('GET /api/ping', () => {
  it('returns 200 and the health-check message', async () => {
    const res = await request(app).get('/api/ping');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'Hello World' });
  });
});
