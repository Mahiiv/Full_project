import { Product } from "../models/Product.js";
// Work in integer cents. The top-ten query uses the compound stock index.
export const pipeline = [
  { $match: { stockQuantity: { $gte: 0 } } },
  {
    $group: {
      _id: "$category",
      count: { $sum: 1 },
      cents: {
        $sum: {
          $multiply: [
            { $round: [{ $multiply: ["$price", 100] }, 0] },
            "$stockQuantity",
          ],
        },
      },
      empty: { $sum: { $cond: [{ $eq: ["$stockQuantity", 0] }, 1, 0] } },
      low: {
        $sum: { $cond: [{ $lte: ["$stockQuantity", "$reorderLevel"] }, 1, 0] },
      },
      units: { $sum: "$stockQuantity" },
    },
  },
  { $sort: { cents: -1 } },
  {
    $group: {
      _id: null,
      totalSKUs: { $sum: "$count" },
      totalUnits: { $sum: "$units" },
      totalCents: { $sum: "$cents" },
      outOfStock: { $sum: "$empty" },
      lowStock: { $sum: "$low" },
      distribution: {
        $push: {
          category: "$_id",
          value: { $divide: ["$cents", 100] },
          count: "$count",
        },
      },
    },
  },
  {
    $project: {
      _id: 0,
      totalSKUs: 1,
      totalUnits: 1,
      totalValue: { $divide: ["$totalCents", 100] },
      outOfStock: 1,
      lowStock: 1,
      distribution: 1,
    },
  },
];
let cached,
  version = 0;
export function invalidate() {
  cached = null;
  version++;
}
async function calculate() {
  const [[summary], priority] = await Promise.all([
    Product.aggregate(pipeline),
    Product.find()
      .sort({ stockQuantity: 1, _id: 1 })
      .limit(10)
      .select("sku productName stockQuantity reorderLevel category")
      .lean(),
  ]);
  return {
    ...(summary || {
      totalSKUs: 0,
      totalUnits: 0,
      totalValue: 0,
      outOfStock: 0,
      lowStock: 0,
      distribution: [],
    }),
    priority,
    asOf: new Date().toISOString(),
  };
}
export async function analytics(req, res) {
  const hit = cached && cached.until > Date.now() && !req.query.fresh;
  if (!hit) {
    const current = ++version;
    cached = {
      until: Date.now() + 15000,
      promise: calculate().catch((err) => {
        if (current === version) invalidate();
        throw err;
      }),
    };
  }
  res.set("X-Analytics-Cache", hit ? "HIT" : "MISS").json(await cached.promise);
}
