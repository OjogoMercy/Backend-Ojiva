const jwt = require("jsonwebtoken");
const { api, testUser, signIn, addChild } = require("./helpers");

describe("register", () => {
  it("creates a user", async () => {
    const res = await api().post("/api/register").send(testUser);
    expect(res.status).toBe(201);
  });

  it("rejects the same email in another case", async () => {
    await api().post("/api/register").send(testUser);
    const res = await api()
      .post("/api/register")
      .send({ ...testUser, email: "PARENT@test.com" });
    expect(res.status).toBe(409);
  });

  it.each([
    ["an empty body", {}],
    ["a bad email", { ...testUser, email: "nope" }],
    ["a short password", { ...testUser, password: "123" }],
    ["a numeric password", { ...testUser, password: 12345678 }],
  ])("rejects %s", async (_name, body) => {
    const res = await api().post("/api/register").send(body);
    expect(res.status).toBe(400);
  });
});

describe("login and sessions", () => {
  it("returns tokens", async () => {
    const session = await signIn();
    expect(session).toMatchObject({
      token: expect.any(String),
      refreshToken: expect.any(String),
      userName: testUser.userName,
    });
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    await signIn();
    const wrong = await api()
      .post("/api/login")
      .send({ email: testUser.email, password: "wrong-password" });
    const unknown = await api()
      .post("/api/login")
      .send({ email: "ghost@test.com", password: "wrong-password" });
    expect(wrong.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });

  it("returns 401 for missing, bad and expired tokens", async () => {
    const expired = jwt.sign(
      { userId: "x", exp: Math.floor(Date.now() / 1000) - 60 },
      process.env.JWT_SECRET,
    );
    for (const header of ["", "Bearer nope", `Bearer ${expired}`]) {
      const res = await api().get("/api/profile").set("Authorization", header);
      expect(res.status).toBe(401);
    }
  });

  it("rotates refresh tokens and revokes them on logout", async () => {
    const { refreshToken } = await signIn();
    const next = await api().post("/api/refresh").send({ refreshToken });
    expect(next.status).toBe(200);
    await api().post("/api/refresh").send({ refreshToken }).expect(401);

    await api()
      .post("/api/logout")
      .send({ refreshToken: next.body.refreshToken })
      .expect(204);
    await api()
      .post("/api/refresh")
      .send({ refreshToken: next.body.refreshToken })
      .expect(401);
  });

  it("deletes the account and its data only with the password", async () => {
    const { auth } = await signIn();
    await addChild(auth);
    await api()
      .delete("/api/profile")
      .set(auth)
      .send({ password: "wrong-password" })
      .expect(403);
    await api()
      .delete("/api/profile")
      .set(auth)
      .send({ password: testUser.password })
      .expect(204);
    await api().get("/api/profile").set(auth).expect(404);
  });
});

describe("error handling", () => {
  it("answers bad JSON with 400 and unknown routes with 404", async () => {
    await api()
      .post("/api/login")
      .set("Content-Type", "application/json")
      .send("{bad")
      .expect(400);
    await api().get("/api/nope").expect(404);
  });
});
