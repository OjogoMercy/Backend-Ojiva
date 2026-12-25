const request = require("supertest");
const app = require("../../Server").default;

const testUser = {
  userName: "Test Parent",
  email: "parent@test.com",
  password: "password123",
};

const api = () => request(app);

/** Registers and signs in a user, returning the session and auth header. */
const signIn = async (overrides = {}) => {
  const user = { ...testUser, ...overrides };
  await api().post("/api/register").send(user).expect(201);
  const { body } = await api()
    .post("/api/login")
    .send({ email: user.email, password: user.password })
    .expect(200);
  return { ...body, auth: { Authorization: `Bearer ${body.token}` } };
};

const addChild = async (auth, overrides = {}) => {
  const { body } = await api()
    .post("/api/children")
    .set(auth)
    .send({ name: "Ada", dateOfBirth: "2025-01-15", gender: "Female", ...overrides })
    .expect(201);
  return body.child;
};

module.exports = { api, testUser, signIn, addChild };
