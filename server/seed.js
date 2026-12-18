import { pathToFileURL } from "node:url";
import { faker } from "@faker-js/faker";
import mongoose from "mongoose";
import { connect } from "./db.js";
import { Product, searchable } from "./models/Product.js";
import { categories } from "../shared.js";
const catalogue = [
  [
    "Wireless Headphones",
    "Laptop Pro",
    "USB Audio Interface",
    "Bluetooth Speaker",
    "Monitor",
    "Laptop Stand",
    "Audio Mixer",
    "Wireless Mouse",
  ],
  [
    "Mesh Office Chair",
    "Standing Desk",
    "Oak Bookshelf",
    "Folding Table",
    "Storage Cabinet",
    "Bedside Table",
  ],
  [
    "Crew Tee",
    "Fleece Jacket",
    "Cotton Hoodie",
    "Running Shorts",
    "Work Shirt",
  ],
  ["Ceramic Bowl", "Linen Set", "Desk Lamp", "Steel Kettle", "Storage Bin"],
  [
    "Trail Backpack",
    "Yoga Mat",
    "Foam Roller",
    "Tennis Racket",
    "Sports Bottle",
  ],
  ["Desk Organizer", "Notebook", "Printer Paper", "Marker Set", "Ring Binder"],
];
const brands = [
  "Arden",
  "Summit",
  "Axis",
  "Nova",
  "Cove",
  "Meridian",
  "Field",
  "Atlas",
  "Forma",
  "Ridge",
];
const now = Date.now();
function make(i) {
  const c = i % categories.length;
  const title = catalogue[c][Math.floor(i / 6) % catalogue[c].length];
  const price = faker.number.int({
    min: 500,
    max: [35000, 28000, 11500, 12400, 15500, 7300][c],
  });
  const stockQuantity =
    i < 10
      ? [0, 0, 2, 3, 4, 6, 7, 9, 11, 12][i]
      : faker.number.int({ min: 13, max: 450 });
  return searchable({
    sku: "AUR-" + String(i + 1).padStart(6, "0"),
    productName:
      brands[i % 10] + " " + title + " " + (101 + Math.floor(i / 10)),
    category: categories[c],
    price: price / 100,
    cost: Math.floor(price * 0.64) / 100,
    stockQuantity,
    reorderLevel: faker.number.int({ min: 15, max: 45 }),
    lastUpdated: new Date(now - faker.number.int({ min: 0, max: 2592000000 })),
  });
}
// Deterministic SKUs let an interrupted load resume without replacing edits.
export async function seed() {
  faker.seed(1800);
  let inserted = 0;
  for (let offset = 0; offset < 50000; offset += 1000) {
    const products = Array.from({ length: 1000 }, (_, n) => make(offset + n));
    const result = await Product.bulkWrite(
      products.map((p) => ({
        updateOne: {
          filter: { sku: p.sku },
          update: { $setOnInsert: p },
          upsert: true,
        },
      })),
      { ordered: false },
    );
    inserted += result.upsertedCount;
  }
  console.log(
    "Inserted",
    inserted,
    "products. Total:",
    await Product.countDocuments(),
  );
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await connect();
    await seed();
  } catch (e) {
    console.error("Seed failed", e.name, e.code);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
