const { api, signIn, addChild } = require("./helpers");

const setup = async () => {
  const { auth } = await signIn();
  const child = await addChild(auth);
  const body = { childId: child.id, vaccineId: "bcg", dueDate: "2025-01-16" };
  return { auth, child, body };
};
const create = (auth, body) =>
  api().post("/api/immunisations").set(auth).send(body);

describe("immunisations", () => {
  it("records a given vaccine by default and can schedule one", async () => {
    const { auth, body } = await setup();
    const given = await create(auth, body).expect(201);
    expect(given.body.immunisation.administered).toBe(true);

    const planned = await create(auth, {
      ...body,
      vaccineId: "opv",
      administered: false,
    }).expect(201);
    expect(planned.body.immunisation.administered).toBe(false);
  });

  it("answers 409 for duplicates, including simultaneous ones", async () => {
    const { auth, body } = await setup();
    const results = await Promise.all([create(auth, body), create(auth, body)]);
    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
  });

  it("updates, lists and deletes, checking types and ownership", async () => {
    const { auth, child, body } = await setup();
    const { immunisation } = (await create(auth, body)).body;
    const url = `/api/immunisations/${immunisation.id}`;
    const other = await signIn({ email: "other@test.com" });

    await api().patch(url).set(auth).send({ administered: "false" }).expect(400);
    await api()
      .patch(url)
      .set(other.auth)
      .send({ administered: false })
      .expect(403);
    await api().patch(url).set(auth).send({ administered: false }).expect(200);

    const list = await api()
      .get(`/api/children/${child.id}/immunisations`)
      .set(auth)
      .expect(200);
    expect(list.body.immunisations).toHaveLength(1);

    await api().delete(url).set(other.auth).expect(403);
    await api().delete(url).set(auth).expect(204);
  });
});
