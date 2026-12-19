import mongoose from "mongoose";
import { categories } from "../../shared.js";
const positive = { type: Number, min: 0, required: true };
const schema = new mongoose.Schema(
  {
    productName: { type: String, required: true, index: true },
    sku: { type: String, required: true, unique: true },
    category: { type: String, enum: categories, required: true, index: true },
    price: { ...positive, index: true },
    cost: positive,
    stockQuantity: { ...positive, validate: Number.isSafeInteger },
    reorderLevel: { ...positive, validate: Number.isSafeInteger },
    lastUpdated: { type: Date, default: Date.now, index: true },
    terms: { type: [String], select: false, index: true },
  },
  { versionKey: false },
);
schema.index({ price: 1, _id: 1 });
schema.index({ stockQuantity: 1, _id: 1 });
schema.index({ category: 1, price: 1, _id: 1 });
export function words(s) {
  return s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
}
export function searchable(p) {
  return {
    ...p,
    terms: [
      ...new Set([
        ...words(p.productName + " " + p.sku + " " + p.category),
        p.sku.toLowerCase(),
      ]),
    ],
  };
}
export const Product = mongoose.model("Product", schema);
