import "dotenv/config";
import mongoose from "mongoose";
import { Product } from "./models/Product.js";
export async function connect() {
  if (!process.env.MONGODB_URI) throw Error("Set MONGODB_URI");
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 12,
  });
  await Product.init();
}
