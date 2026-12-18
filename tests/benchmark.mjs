// Run against the dedicated demo only. Read-only checks do not create or change data.
import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://localhost:4000";
for (const path of [
  "analytics?fresh=1",
  "analytics?fresh=1",
  "analytics",
  "inventory?search=laptop&limit=5",
  "inventory?page=990&limit=50&sort=-price",
  "inventory?search=audio&category=electronics&sort=-price",
  "inventory/export",
]) {
  const start = performance.now();
  const res = await fetch(base + "/api/" + path);
  assert.equal(res.status, 200);
  const data = path.endsWith("export") ? await res.text() : await res.json();
  const elapsed = performance.now() - start;
  if (path.startsWith("analytics")) {
    assert.ok(data.totalSKUs >= 50000);
    assert.equal(data.priority.length, 10);
    assert.ok(
      data.priority.every(
        (p, i, a) => !i || a[i - 1].stockQuantity <= p.stockQuantity,
      ),
    );
    console.log(
      res.headers.get("x-analytics-cache"),
      data.totalSKUs,
      "SKUs",
      data.totalValue,
      "USD",
    );
    if (elapsed >= 500) process.exitCode = 1;
  } else if (typeof data === "string")
    assert.ok(data.trim().split("\r\n").length >= 50001);
  else {
    assert.equal(data.items.length, path.includes("laptop") ? 5 : 50);
    if (path.includes("price"))
      assert.ok(data.items.every((p, i, a) => !i || p.price <= a[i - 1].price));
  }
  console.log(path, elapsed.toFixed(1), "ms");
}
