import { test, after, before } from "node:test";
import { strict as assert } from "node:assert";
import { randomUUID } from "node:crypto";
import request from "supertest";
import mongoose from "mongoose";
import { app } from "../server/app.js";
import { Product, searchable } from "../server/models/Product.js";
import { productInput, queryInput } from "../server/validation.js";
import { filters } from "../server/controllers/inventory.js";
const item = {
  sku: "AUD-1",
  category: "Electronics",
  productName: "Wireless Headphones",
  price: 22.99,
  cost: 10,
  stockQuantity: 5,
  reorderLevel: 10,
};
test("reject invalid units, money and sort operators", () => {
  for (const patch of [
    { price: 9 },
    { cost: -1 },
    { stockQuantity: -1 },
    { stockQuantity: 0.5 },
    { price: 20.999 },
    { productName: "<b>" },
  ])
    assert.equal(productInput.safeParse({ ...item, ...patch }).success, false);
  for (const q of [
    { sort: "$where" },
    { page: "0" },
    { limit: "51" },
    { minPrice: "3", maxPrice: "1" },
  ])
    assert.equal(queryInput.safeParse(q).success, false);
});
test("prefix search removes regex operators and matches multiple terms", () => {
  const terms = searchable(item).terms;
  const regexes = filters({ search: "wire.* head" }).terms.$all;
  assert.equal(regexes.length, 2);
  assert.ok(regexes.every((r) => terms.some((t) => r.test(t))));
});
if (process.env.TEST_URI) {
  const db = "aura_test_" + randomUUID().replaceAll("-", "");
  before(async () => {
    process.env.ADMIN_KEY = randomUUID();
    await mongoose.connect(process.env.TEST_URI, { dbName: db });
    await Product.init();
  });
  after(async () => {
    if (mongoose.connection.name === db)
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const api = request(app);
  const write = (patch = {}, id) =>
    (id ? api.put("/api/inventory/" + id) : api.post("/api/inventory"))
      .set("Authorization", "Bearer " + process.env.ADMIN_KEY)
      .send({ ...item, ...patch });
  test("authenticated CRUD subset, duplicate SKU, filtered CSV and live totals", async () => {
    await api.post("/api/inventory").send(item).expect(401);
    const { body } = await write().expect(201);
    await write().expect(409);
    for (const patch of [{ price: 5 }, { stockQuantity: -2 }]) {
      await write(patch).expect(400);
      await write(patch, body._id).expect(400);
    }
    const a = await api.get("/api/analytics").expect(200);
    assert.equal(a.body.totalValue, 114.95);
    await write({ stockQuantity: 0 }, body._id).expect(200);
    assert.equal((await api.get("/api/analytics")).body.outOfStock, 1);
    await write({ sku: "AUD-2", price: 44, productName: "=Formula" }).expect(
      201,
    );
    const fresh = await api.get("/api/analytics?fresh=1").expect(200);
    assert.equal(fresh.body.totalValue, 220);
    assert.equal(fresh.body.totalSKUs, 2);
    assert.equal(fresh.body.distribution[0].count, 2);
    assert.equal(fresh.headers["x-analytics-cache"], "MISS");
    const q = await api
      .get("/api/inventory?category=electronics&limit=1&sort=-price")
      .expect(200);
    assert.equal(q.body.items[0].price, 44);
    assert.equal(q.body.hasNextPage, true);
    assert.equal(
      (
        await api.get(
          "/api/inventory?search=wireless%20headphones&stockBelow=1",
        )
      ).body.totalRecords,
      1,
    );
    const csv = await api.get("/api/inventory/export?minPrice=30").expect(200);
    assert.match(csv.text, /'=Formula/);
    assert.doesNotMatch(csv.text, /AUD-1/);
  });
}
