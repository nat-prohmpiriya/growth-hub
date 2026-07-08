/**
 * Mongoose connection — lazy, hot-reload safe via globalThis cache.
 *
 * Next.js dev mode reloads modules on every request. Without a global cache
 * we'd open a new connection each time, exhausting the connection pool.
 *
 * Uses MONGODB_URI + MONGODB_DB_NAME (default "growth_hub"). growth-hub shares
 * the SG1 cluster but lives in its own database — never mubazi/mubazi_dev.
 */

import mongoose, { type Mongoose } from "mongoose";
import { logger } from "@/backend/lib/logger";

interface MongooseCache {
  conn: Mongoose | null;
  promise: Promise<Mongoose> | null;
}

const globalWithMongoose = globalThis as typeof globalThis & {
  _growthMongoose?: MongooseCache;
};

const cache: MongooseCache =
  globalWithMongoose._growthMongoose ?? { conn: null, promise: null };
globalWithMongoose._growthMongoose = cache;

export async function connectDB(): Promise<Mongoose> {
  if (cache.conn) return cache.conn;
  if (!cache.promise) {
    const mongodbUri = process.env.MONGODB_URI;
    if (!mongodbUri) {
      logger.error("MONGODB_URI is not set");
      throw new Error("MONGODB_URI is not set");
    }
    const dbName = process.env.MONGODB_DB_NAME || "growth_hub";
    logger.info({ dbName }, "connecting to mongodb");
    cache.promise = mongoose.connect(mongodbUri, {
      dbName,
      bufferCommands: false,
    });
  }
  try {
    cache.conn = await cache.promise;
    logger.info("mongodb connected");
  } catch (err) {
    cache.promise = null;
    logger.error({ err: (err as Error).message }, "mongodb connection failed");
    throw err;
  }
  return cache.conn;
}
