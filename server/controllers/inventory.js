import { Product, searchable, words } from "../models/Product.js";
import { invalidate } from "./analytics.js";
import { once } from "node:events";
export function filters(q) {
  const f = {};
  if (q.category)
    f.category = q.category[0].toUpperCase() + q.category.slice(1);
  if (q.stockBelow) f.stockQuantity = { $lt: q.stockBelow };
  if (q.minPrice != null || q.maxPrice != null) {
    f.price = {};
    if (q.minPrice != null) f.price.$gte = q.minPrice;
    if (q.maxPrice != null) f.price.$lte = q.maxPrice;
  }
  if (q.search) {
    const parts = words(q.search);
    if (!parts.length) return { _id: null };
    // Only Unicode letters and digits survive tokenization. No user regex syntax.
    f.terms = { $all: parts.map((p) => new RegExp("^" + p)) };
  }
  return f;
}
function sorted(q, f) {
  const descending = q.sort.startsWith("-");
  const field = descending ? q.sort.slice(1) : q.sort;
  const direction = descending ? -1 : 1;
  return Product.find(f)
    .sort(
      field === "sku"
        ? { sku: direction }
        : { [field]: direction, _id: direction },
    )
    .lean()
    .maxTimeMS(15000);
}
export async function list(req, res) {
  const q = req.input,
    f = filters(q);
  const [items, totalRecords] = await Promise.all([
    sorted(q, f)
      .skip((q.page - 1) * q.limit)
      .limit(q.limit),
    Product.countDocuments(f).maxTimeMS(15000),
  ]);
  const totalPages = Math.ceil(totalRecords / q.limit);
  res.json({
    items,
    totalRecords,
    totalPages,
    currentPage: q.page,
    hasNextPage: q.page < totalPages,
  });
}
export async function save(req, res) {
  const data = searchable({ ...req.input, lastUpdated: new Date() });
  const id = req.params.id;
  if (id && !/^[0-9a-f]{24}$/i.test(id))
    return res.status(400).json({ message: "Invalid product ID" });
  const filter = { _id: id };
  if (id && req.get("If-Unmodified-Since")) {
    const date = new Date(req.get("If-Unmodified-Since"));
    if (isNaN(date.getTime()))
      return res.status(400).json({ message: "Invalid update timestamp" });
    filter.lastUpdated = date;
  }
  const item = id
    ? await Product.findOneAndUpdate(
        filter,
        { $set: data },
        { new: true, runValidators: true },
      )
    : await Product.create(data);
  if (!item) {
    if (filter.lastUpdated && (await Product.exists({ _id: id })))
      return res
        .status(409)
        .json({ message: "Product changed. Refresh before editing." });
    return res.status(404).json({ message: "Product not found" });
  }
  invalidate();
  res.status(id ? 200 : 201).json(item.toObject({ useProjection: true }));
}
const columns = [
  "sku",
  "productName",
  "category",
  "price",
  "cost",
  "stockQuantity",
  "reorderLevel",
  "lastUpdated",
];
function cell(v) {
  const s = v instanceof Date ? v.toISOString() : String(v);
  return (
    '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"'
  );
}
export async function exportCSV(req, res) {
  const cursor = sorted(req.input, filters(req.input)).cursor({
    batchSize: 500,
  });
  res.attachment("aura-inventory.csv").type("text/csv");
  res.write(columns.join(",") + "\r\n");
  const ac = new AbortController();
  res.on("close", () => ac.abort());
  try {
    for await (const p of cursor) {
      if (res.destroyed) break;
      if (!res.write(columns.map((k) => cell(p[k])).join(",") + "\r\n"))
        await once(res, "drain", { signal: ac.signal });
    }
    res.end();
  } finally {
    await cursor.close();
  }
}
