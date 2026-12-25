const { api } = require("./helpers");
const { env } = require("../config/env");

const KEY = "a-shared-key-that-is-long-enough-to-use";
const LIMIT = 30;

// An empty body is refused after it has been counted.
const attempt = (headers = {}, path = "/api/login") =>
  api().post(path).set(headers).send({});
const visitor = (ip, key = KEY) => ({ "X-Site-Key": key, "X-Visitor-IP": ip });
const useUp = async (headers) => {
  for (let i = 0; i < LIMIT; i++) await attempt(headers).expect(400);
  await attempt(headers).expect(429);
};

beforeAll(() => {
  process.env.TEST_RATE_LIMIT = "true";
  env.siteKey = KEY;
});
afterAll(() => {
  delete process.env.TEST_RATE_LIMIT;
  env.siteKey = "";
});

it("counts each website visitor separately", async () => {
  await useUp(visitor("203.0.113.1"));
  await attempt(visitor("203.0.113.2")).expect(400);
});

it("treats one IPv6 network as one visitor", async () => {
  await useUp(visitor("2001:db8:1:1::1"));
  await attempt(visitor("2001:db8:1:1::2")).expect(429);
});

it("keeps renewals apart from login attempts", async () => {
  await useUp(visitor("203.0.113.3"));
  await attempt(visitor("203.0.113.3"), "/api/refresh").expect(400);
});

it("ignores an address without the right key", async () => {
  await useUp();
  await attempt(visitor("203.0.113.4", "wrong")).expect(429);
  await attempt({ "X-Visitor-IP": "203.0.113.4" }).expect(429);
  await attempt(visitor("not an address")).expect(429);
  env.siteKey = "";
  await attempt(visitor("203.0.113.4", "")).expect(429);
});
