import { z } from "zod";
import { categories, pageSize } from "../shared.js";
const money = z.number().min(0).max(9999999).multipleOf(0.01);
const units = z
  .number()
  .int()
  .min(0, "Stock quantity cannot be negative")
  .max(1000000);
export const productInput = z
  .strictObject({
    productName: z
      .string()
      .trim()
      .min(1)
      .max(120)
      .regex(/^[^<>\p{Cc}]+$/u, "Remove markup and control characters"),
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .regex(
        /^[A-Z0-9][A-Z0-9_-]{0,39}$/,
        "Use letters, digits, underscores or hyphens",
      ),
    category: z.enum(categories),
    price: money,
    cost: money,
    stockQuantity: units,
    reorderLevel: z.number().int().min(0).max(1000000),
  })
  .refine((x) => x.price >= x.cost, {
    message: "Price cannot be lower than cost",
    path: ["price"],
  });
const sorts = [
  "sku",
  "price",
  "cost",
  "category",
  "productName",
  "stockQuantity",
  "reorderLevel",
  "lastUpdated",
];
const amount = z
  .string()
  .regex(/^\d+(\.\d{1,2})?$/)
  .pipe(z.coerce.number().max(9999999))
  .optional();
export const queryInput = z
  .strictObject({
    page: z.coerce.number().int().min(1).max(1000000).default(1),
    limit: z.coerce.number().int().min(1).max(pageSize).default(pageSize),
    search: z.string().trim().max(80).optional(),
    category: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(z.enum(categories.map((c) => c.toLowerCase())))
      .optional(),
    minPrice: amount,
    maxPrice: amount,
    stockBelow: z.coerce.number().int().min(1).max(1000001).optional(),
    sort: z.enum(sorts.flatMap((s) => [s, "-" + s])).default("sku"),
  })
  .refine(
    (x) =>
      x.minPrice === undefined ||
      x.maxPrice === undefined ||
      x.minPrice <= x.maxPrice,
    { message: "Minimum price exceeds maximum price", path: ["minPrice"] },
  );
export const validate =
  (schema, source = "body") =>
  (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success)
      return res
        .status(400)
        .json({
          message: result.error.issues[0].message,
          fields: z.flattenError(result.error).fieldErrors,
        });
    req.input = result.data;
    next();
  };
