import { prepareGroups } from "./controllers/analytics.js";
import { connect } from "./db.js";
import { app } from "./app.js";
import { seed } from "./seed.js";
import { Product } from "./models/Product.js";
import mongoose from "mongoose";
const server = app.listen(Number(process.env.PORT || 4000), () =>
  console.log("Aura Engine listening"),
);
async function start() {
  try {
    await connect();
    if (
      process.env.TEMPORARY_DEMO !== "true" &&
      process.env.SEED_DEMO === "true" &&
      mongoose.connection.name === "aura_demo" &&
      (await Product.estimatedDocumentCount()) < 50000
    )
      await seed();
    await prepareGroups();
  } catch (e) {
    console.error(
      "Database initialization failed. Verify access, URI and database permissions.",
      e.name,
      e.code,
    );
  }
}
start();
process.on("SIGTERM", () => server.close(() => mongoose.disconnect()));
