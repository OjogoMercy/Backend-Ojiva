const { api, testUser, signIn } = require("./helpers");
const { sendOtpEmail } = require("../services/MailService");
const { env } = require("../config/env");

const requestCode = async (email, type) => {
  await api().post("/api/requestOtp").send({ email, type }).expect(200);
  return sendOtpEmail.mock.calls.at(-1)[1];
};
const wrongCode = (code) => (code === "111111" ? "222222" : "111111");

beforeEach(() => sendOtpEmail.mockReset());
afterEach(() => {
  env.requireEmailVerification = false;
});

describe("requestOtp", () => {
  it("rejects a missing body with 400", async () => {
    await api().post("/api/requestOtp").expect(400);
  });

  it("enforces the cooldown, with or without an account", async () => {
    for (const email of ["new@test.com", "ghost@test.com"]) {
      const type = email.startsWith("new") ? "REGISTRATION" : "RESET_PASSWORD";
      await api().post("/api/requestOtp").send({ email, type }).expect(200);
      await api().post("/api/requestOtp").send({ email, type }).expect(429);
    }
    expect(sendOtpEmail).toHaveBeenCalledTimes(1);
  });

  it("answers 502 when the email fails, and allows a retry", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    sendOtpEmail.mockRejectedValueOnce(new Error("provider down"));
    const body = { email: "new@test.com", type: "REGISTRATION" };
    const res = await api().post("/api/requestOtp").send(body);
    expect(res.status).toBe(502);
    expect(res.body.message).not.toContain("provider down");
    await api().post("/api/requestOtp").send(body).expect(200);
    jest.restoreAllMocks();
  });
});

describe("verification", () => {
  it("locks a code after five wrong attempts", async () => {
    const email = "new@test.com";
    const type = "REGISTRATION";
    const code = await requestCode(email, type);
    for (let i = 0; i < 5; i++) {
      await api()
        .post("/api/verifyOtp")
        .send({ email, type, code: wrongCode(code) })
        .expect(400);
    }
    await api().post("/api/verifyOtp").send({ email, type, code }).expect(429);
  });

  it("requires a code to register when verification is on", async () => {
    env.requireEmailVerification = true;
    await api().post("/api/register").send(testUser).expect(400);

    const code = await requestCode(testUser.email, "REGISTRATION");
    await api()
      .post("/api/verifyOtp")
      .send({ email: testUser.email, type: "REGISTRATION", code })
      .expect(200);
    await api()
      .post("/api/register")
      .send({ ...testUser, code })
      .expect(201);
  });

  it("resets a password once per code and ends old sessions", async () => {
    const { refreshToken } = await signIn();
    const code = await requestCode(testUser.email, "RESET_PASSWORD");
    const body = { email: testUser.email, code, password: "new-password" };

    await api().post("/api/reset-password").send(body).expect(200);
    await api().post("/api/reset-password").send(body).expect(404);
    await api().post("/api/refresh").send({ refreshToken }).expect(401);
    await api()
      .post("/api/login")
      .send({ email: testUser.email, password: "new-password" })
      .expect(200);
  });
});
