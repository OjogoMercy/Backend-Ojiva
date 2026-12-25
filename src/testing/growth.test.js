const { api, signIn, addChild } = require("./helpers");

const setup = async () => {
  const { auth } = await signIn();
  const child = await addChild(auth);
  return { auth, child };
};

describe("growth records", () => {
  it("creates, lists, updates and deletes", async () => {
    const { auth, child } = await setup();
    const created = await api()
      .post("/api/growth-records")
      .set(auth)
      .send({ childId: child.id, height: "62.5", weight: 6.4 })
      .expect(201);
    const url = `/api/growth-records/${created.body.growthRecord.id}`;

    for (const path of ["growth-records", "growthRecords"]) {
      const list = await api()
        .get(`/api/children/${child.id}/${path}`)
        .set(auth)
        .expect(200);
      expect(list.body.records).toHaveLength(1);
    }

    await api().get(url).set(auth).expect(200);
    const updated = await api()
      .patch(url)
      .set(auth)
      .send({ weight: 7 })
      .expect(200);
    expect(updated.body.growthRecord).toMatchObject({ height: 62.5, weight: 7 });
    await api().delete(url).set(auth).expect(204);
  });

  it.each([0, -3, "12abc", null])("rejects a height of %p", async (height) => {
    const { auth, child } = await setup();
    await api()
      .post("/api/growth-records")
      .set(auth)
      .send({ childId: child.id, height, weight: 5 })
      .expect(400);
  });

  it("refuses another user's child", async () => {
    const { child } = await setup();
    const other = await signIn({ email: "other@test.com" });
    await api()
      .post("/api/growth-records")
      .set(other.auth)
      .send({ childId: child.id, height: 60, weight: 6 })
      .expect(403);
  });
});
