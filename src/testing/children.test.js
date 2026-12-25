const { api, signIn, addChild } = require("./helpers");

describe("children", () => {
  it("creates, reads, updates and deletes a child", async () => {
    const { auth } = await signIn();
    const child = await addChild(auth, { gender: "female" });
    expect(child.gender).toBe("Female");

    const list = await api().get("/api/children").set(auth).expect(200);
    expect(list.body.children).toHaveLength(1);

    const updated = await api()
      .patch(`/api/children/${child.id}`)
      .set(auth)
      .send({ name: "Grace" })
      .expect(200);
    expect(updated.body.child.name).toBe("Grace");

    await api().delete(`/api/children/${child.id}`).set(auth).expect(204);
    await api().get(`/api/children/${child.id}`).set(auth).expect(404);
  });

  it("rejects duplicates, including simultaneous ones", async () => {
    const { auth } = await signIn();
    const body = { name: "Ada", dateOfBirth: "2025-01-15", gender: "Female" };
    const results = await Promise.all(
      ["Ada", "ADA"].map((name) =>
        api().post("/api/children").set(auth).send({ ...body, name }),
      ),
    );
    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
  });

  it.each([
    ["a non-text name", { name: 5 }],
    ["an unknown gender", { gender: "Ada" }],
    ["a future birth date", { dateOfBirth: "2999-01-01" }],
    ["a bad date", { dateOfBirth: "soon" }],
  ])("rejects %s", async (_name, change) => {
    const { auth } = await signIn();
    await api()
      .post("/api/children")
      .set(auth)
      .send({ name: "Ada", dateOfBirth: "2025-01-15", gender: "Female", ...change })
      .expect(400);
  });

  it("hides a child from other users", async () => {
    const owner = await signIn();
    const other = await signIn({ email: "other@test.com" });
    const child = await addChild(owner.auth);
    const url = `/api/children/${child.id}`;

    await api().get(url).set(other.auth).expect(404);
    await api().patch(url).set(other.auth).send({ name: "X" }).expect(404);
    await api().delete(url).set(other.auth).expect(404);
    await api().get(`${url}/growth-records`).set(other.auth).expect(404);
  });

  it("pages the list when a limit is given", async () => {
    const { auth } = await signIn();
    await addChild(auth, { name: "Ada" });
    await addChild(auth, { name: "Bola", dateOfBirth: "2025-02-01" });
    const res = await api().get("/api/children?limit=1&page=2").set(auth);
    expect(res.body.children.map((c) => c.name)).toEqual(["Bola"]);
  });
});
