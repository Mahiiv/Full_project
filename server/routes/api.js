import { Router } from "express";
import { timingSafeEqual } from "node:crypto";
import { rateLimit } from "express-rate-limit";
import { analytics } from "../controllers/analytics.js";
import { list, save, exportCSV } from "../controllers/inventory.js";
import { validate, queryInput, productInput } from "../validation.js";
const router = Router();
const writeLimit = rateLimit({
  windowMs: 60000,
  limit: 40,
  message: { message: "Too many attempts. Retry in one minute." },
});
function authorize(req, res, next) {
  const key = process.env.ADMIN_KEY;
  if (!key || key.length < 24)
    return res
      .status(403)
      .json({
        message: "Manager writes disabled. Configure ADMIN_KEY on the server.",
      });
  const expected = Buffer.from("Bearer " + key),
    actual = Buffer.from(req.get("Authorization") || "");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    return res.status(401).json({ message: "Enter a valid manager key." });
  next();
}
const write = [writeLimit, authorize, validate(productInput), save];
router.get("/inventory", validate(queryInput, "query"), list);
router.get(
  "/inventory/export",
  rateLimit({ windowMs: 60000, limit: 10 }),
  validate(queryInput, "query"),
  exportCSV,
);
router.post("/inventory", ...write);
router.put("/inventory/:id", ...write);
router.get("/analytics", analytics);
export default router;
