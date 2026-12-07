const { after, test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("./server");
const { sequelize } = require("./db");

after(() => sequelize.close());

test("CRUD persists changes and enforces required names", async () => {
  const api = request(app);
  await api.get("/api/ready").expect(200);
  await api.post("/api/items").send({ description: "Missing name" }).expect(400);
  const { body: created } = await api.post("/api/items")
    .send({ name: "Lab item", description: "Original" }).expect(201);
  const url = "/api/items/" + created.id;
  try {
    const { body: list } = await api.get("/api/items").expect(200);
    assert.deepEqual(list.find(item => item.id === created.id), created);
    await api.put(url).send({ description: "Updated" }).expect(200);
    const { body: saved } = await api.get(url).expect(200);
    assert.equal(saved.name, "Lab item");
    assert.equal(saved.description, "Updated");
  } finally {
    await api.delete(url).expect(200);
  }
  await api.get(url).expect(404);
});
