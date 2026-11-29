const request = require('supertest');
const { startApp, stopApp, clearDb, makeUser, bearer, PASSWORD } = require('./helpers');

// Stop the real mailer from sending emails during tests
jest.mock('../config/mailer', () => ({
  sendVerificationEmail: jest.fn().mockResolvedValue(),
  sendPasswordResetEmail: jest.fn().mockResolvedValue(),
}));

let app;
beforeAll(async () => { app = await startApp(); });
afterAll(stopApp);
afterEach(clearDb);

describe('POST /api/users/create', () => {
  const body = {
    firstName: 'Test', lastName: 'Student',
    username: 'newstudent', password: PASSWORD, email: 'student@example.com',
  };

  it('creates an account (201) without exposing the password', async () => {
    const res = await request(app).post('/api/users/create').send(body);
    expect(res.status).toBe(201);
    expect(res.body.user.username).toBe('newstudent');
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.headers.location).toMatch(/^\/api\/users\//);
  });

  it('ignores a role sent by the client', async () => {
    const res = await request(app).post('/api/users/create').send({ ...body, role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('user');
  });

  it('returns 400 when username or password is missing', async () => {
    const res = await request(app).post('/api/users/create').send({ username: 'x' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for an invalid email', async () => {
    const res = await request(app).post('/api/users/create').send({ ...body, email: 'not-an-email' });
    expect(res.status).toBe(400);
  });

  it('returns 409 for a duplicate username', async () => {
    await request(app).post('/api/users/create').send(body);
    const res = await request(app)
      .post('/api/users/create')
      .send({ ...body, email: 'other@example.com' });
    expect(res.status).toBe(409);
  });
});

describe('POST /api/users/login', () => {
  it('returns 200, a token, and the user without the password', async () => {
    const { user, password } = await makeUser('user');
    const res = await request(app)
      .post('/api/users/login')
      .send({ username: user.username, password });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.username).toBe(user.username);
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('returns 401 for a wrong password', async () => {
    const { user } = await makeUser('user');
    const res = await request(app)
      .post('/api/users/login')
      .send({ username: user.username, password: 'WrongPassword1!' });
    expect(res.status).toBe(401);
  });

  it('returns 401 for an unknown username', async () => {
    const res = await request(app)
      .post('/api/users/login')
      .send({ username: 'nobody', password: PASSWORD });
    expect(res.status).toBe(401);
  });

  it('returns 400 when fields are missing', async () => {
    const res = await request(app).post('/api/users/login').send({});
    expect(res.status).toBe(400);
  });
});

describe('GET /api/users/:userId', () => {
  it('returns the logged-in user their own account', async () => {
    const { user, token } = await makeUser('user');
    const res = await request(app)
      .get(`/api/users/${user._id}`)
      .set('Authorization', bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.username).toBe(user.username);
  });

  it("returns 403 when asking for someone else's account", async () => {
    const { token } = await makeUser('user');
    const { user: other } = await makeUser('user');
    const res = await request(app)
      .get(`/api/users/${other._id}`)
      .set('Authorization', bearer(token));
    expect(res.status).toBe(403);
  });

  it('returns 401 without a token', async () => {
    const { user } = await makeUser('user');
    const res = await request(app).get(`/api/users/${user._id}`);
    expect(res.status).toBe(401);
  });

  it('rejects a malformed user id', async () => {
    const { token } = await makeUser('user');
    const res = await request(app)
      .get('/api/users/not-an-id')
      .set('Authorization', bearer(token));
    expect([400, 404]).toContain(res.status);
  });
});
