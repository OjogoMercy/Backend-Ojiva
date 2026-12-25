const { api, testUser, signIn, addChild } = require("./helpers");

describe("vaccine dates", () => {
  const create = async (extra = {}) => {
    const { auth } = await signIn();
    const child = await addChild(auth);
    const res = await api()
      .post("/api/immunisations")
      .set(auth)
      .send({ childId: child.id, vaccineId: "bcg", dueDate: "2025-01-16", ...extra });
    return { auth, res };
  };

  it("stores, edits and clears the date given", async () => {
    const { auth, res } = await create({ administeredDate: "2025-01-20" });
    expect(res.body.immunisation.administeredDate).toBe("2025-01-20T00:00:00.000Z");
    const url = `/api/immunisations/${res.body.immunisation.id}`;

    const moved = await api()
      .patch(url)
      .set(auth)
      .send({ administeredDate: "2025-01-22", dueDate: "2025-01-18" })
      .expect(200);
    expect(moved.body.immunisation).toMatchObject({
      administeredDate: "2025-01-22T00:00:00.000Z",
      dueDate: "2025-01-18T00:00:00.000Z",
    });

    const undone = await api().patch(url).set(auth).send({ administered: false }).expect(200);
    expect(undone.body.immunisation.administeredDate).toBeNull();
    await api().patch(url).set(auth).send({ administeredDate: "2025-01-22" }).expect(400);
  });

  it("rejects a date on a vaccine that was not given", async () => {
    const { res } = await create({ administered: false, administeredDate: "2025-01-20" });
    expect(res.status).toBe(400);
  });
});

describe("edited details", () => {
  it("saves and clears a child's doctor and hospital", async () => {
    const { auth } = await signIn();
    const child = await addChild(auth, { doctor: "Dr A" });
    const url = `/api/children/${child.id}`;
    const res = await api().patch(url).set(auth).send({ hospital: "General", doctor: "" }).expect(200);
    expect(res.body.child).toMatchObject({ hospital: "General", doctor: null, name: "Ada" });
  });

  it("saves the parent's name and phone", async () => {
    const { auth } = await signIn();
    await api().patch("/api/profile").set(auth).send({ userName: "New Name", phone: "0800" }).expect(200);
    const res = await api().get("/api/profile").set(auth).expect(200);
    expect(res.body.profile).toMatchObject({ userName: "New Name", phone: "0800" });
  });

  it("changes the email only with the password, and not to a taken one", async () => {
    await signIn({ email: "taken@test.com" });
    const { auth } = await signIn();
    const patch = (body) => api().patch("/api/profile").set(auth).send(body);

    await patch({ email: "new@test.com" }).expect(403);
    await patch({ email: "TAKEN@test.com", password: testUser.password }).expect(409);
    await patch({ email: "new@test.com", password: testUser.password }).expect(200);
    await api().post("/api/login").send({ email: "new@test.com", password: testUser.password }).expect(200);
  });
});
