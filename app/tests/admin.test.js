const request = require('supertest');
const mongoose = require('mongoose');
const { startApp, stopApp, clearDb, makeUser, bearer, PASSWORD } = require('./helpers');

let app;
beforeAll(async () => { app = await startApp(); });
afterAll(stopApp);
afterEach(clearDb);

const newAccount = (username) => ({
  firstName: 'New', lastName: 'Person',
  username, password: PASSWORD, email: `${username}@example.com`,
});

describe('GET /api/admin', () => {
  it('lists all users for an admin', async () => {
    const { token } = await makeUser('admin');
    await makeUser('user');
    const res = await request(app).get('/api/admin').set('Authorization', bearer(token));
    expect(res.status).toBe(200);
    expect(res.body).toBeInstanceOf(Array);
    expect(res.body.length).toBe(2);
  });

  it('returns 403 for a non-admin', async () => {
    const { token } = await makeUser('user');
    const res = await request(app).get('/api/admin').set('Authorization', bearer(token));
    expect(res.status).toBe(403);
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/admin');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/admin/createAdmin', () => {
  it('creates an admin account (201)', async () => {
    const { token } = await makeUser('admin');
    const res = await request(app)
      .post('/api/admin/createAdmin')
      .set('Authorization', bearer(token))
      .send(newAccount('secondadmin'));
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('admin');
    expect(res.body.user).toHaveProperty('_id');
  });

  it('returns 409 for a duplicate username', async () => {
    const { token } = await makeUser('admin');
    const send = () => request(app)
      .post('/api/admin/createAdmin')
      .set('Authorization', bearer(token))
      .send(newAccount('dupadmin'));
    await send();
    const res = await send();
    expect(res.status).toBe(409);
  });

  it('returns 400 when required fields are missing', async () => {
    const { token } = await makeUser('admin');
    const res = await request(app)
      .post('/api/admin/createAdmin')
      .set('Authorization', bearer(token))
      .send({ username: 'onlyname' });
    expect(res.status).toBe(400);
  });

  it('returns 403 for a non-admin', async () => {
    const { token } = await makeUser('user');
    const res = await request(app)
      .post('/api/admin/createAdmin')
      .set('Authorization', bearer(token))
      .send(newAccount('sneaky'));
    expect(res.status).toBe(403);
  });
});

describe('POST /api/admin/createCompany', () => {
  it('creates a company account (201)', async () => {
    const { token } = await makeUser('admin');
    const res = await request(app)
      .post('/api/admin/createCompany')
      .set('Authorization', bearer(token))
      .send({ ...newAccount('acme'), companyName: 'Acme Corp' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('company');
  });

  it('returns 400 when required fields are missing', async () => {
    const { token } = await makeUser('admin');
    const res = await request(app)
      .post('/api/admin/createCompany')
      .set('Authorization', bearer(token))
      .send({});
    expect(res.status).toBe(400);
  });

  it('returns 403 for a non-admin', async () => {
    const { token } = await makeUser('company');
    const res = await request(app)
      .post('/api/admin/createCompany')
      .set('Authorization', bearer(token))
      .send(newAccount('nope'));
    expect(res.status).toBe(403);
  });
});

describe('POST /api/admin/users/:userId/password', () => {
  it('changes a user password so they can log in with the new one', async () => {
    const { token } = await makeUser('admin');
    const { user } = await makeUser('user');

    const res = await request(app)
      .post(`/api/admin/users/${user._id}/password`)
      .set('Authorization', bearer(token))
      .send({ password: 'BrandNewPass456!' });
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Password updated successfully');

    const login = await request(app)
      .post('/api/users/login')
      .send({ username: user.username, password: 'BrandNewPass456!' });
    expect(login.status).toBe(200);
  });

  it('returns 404 for a user that does not exist', async () => {
    const { token } = await makeUser('admin');
    const res = await request(app)
      .post(`/api/admin/users/${new mongoose.Types.ObjectId()}/password`)
      .set('Authorization', bearer(token))
      .send({ password: 'BrandNewPass456!' });
    expect(res.status).toBe(404);
  });

  it('returns 400 when no password is sent', async () => {
    const { token } = await makeUser('admin');
    const { user } = await makeUser('user');
    const res = await request(app)
      .post(`/api/admin/users/${user._id}/password`)
      .set('Authorization', bearer(token))
      .send({});
    expect(res.status).toBe(400);
  });

  it('rejects a malformed user id', async () => {
    const { token } = await makeUser('admin');
    const res = await request(app)
      .post('/api/admin/users/not-an-id/password')
      .set('Authorization', bearer(token))
      .send({ password: 'BrandNewPass456!' });
    expect([400, 404]).toContain(res.status);
  });
});
