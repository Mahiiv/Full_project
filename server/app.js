import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import api from "./routes/api.js";
import { existsSync } from "node:fs";
export const app = express();
if (process.env.RENDER) app.set("trust proxy", 1);
app.use(
  helmet({ contentSecurityPolicy: { directives: { connectSrc: ["'self'"] } } }),
);
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "12kb" }));
app.get("/health", (_, res) =>
  res
    .status(mongoose.connection.readyState === 1 ? 200 : 503)
    .json({
      database:
        mongoose.connection.readyState === 1 ? "connected" : "unavailable",
    }),
);
app.use(
  "/api",
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (mongoose.connection.readyState !== 1)
      return res
        .status(503)
        .json({
          message:
            "Database unavailable. Check the server connection and retry.",
        });
    next();
  },
  api,
);
if (existsSync("dist/index.html")) app.use(express.static("dist"));
app.use((req, res) => res.status(404).json({ message: "Resource not found" }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.code === 11000)
    return res.status(409).json({ message: "SKU already exists" });
  if (err.status === 400 || err.status === 413)
    return res.status(err.status).json({ message: "Invalid request body" });
  console.error("Request failed", err.name, err.code);
  res
    .status(500)
    .json({ message: "Unable to complete request. Please retry." });
});
