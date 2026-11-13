import "server-only";
import mongoose from "mongoose";

/**
 * Cached MongoDB connection.
 *
 * On Vercel (serverless) and in `next dev` (hot reload) modules are re-evaluated
 * often. Without caching, every reload would open a new connection and quickly
 * exhaust the Atlas connection limit. We keep the connection promise on
 * `globalThis` so it survives re-evaluation.
 */
type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as unknown as {
  _mongooseCache?: MongooseCache;
};

const cache: MongooseCache = (globalForMongoose._mongooseCache ??= {
  conn: null,
  promise: null,
});

export class MissingDatabaseConfigError extends Error {
  constructor() {
    super(
      "MONGODB_URI is not set. Copy .env.example to .env.local and add your MongoDB connection string.",
    );
    this.name = "MissingDatabaseConfigError";
  }
}

export async function connectToDatabase(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new MissingDatabaseConfigError();

  if (cache.conn) return cache.conn;

  cache.promise ??= mongoose.connect(uri, {
    bufferCommands: false,
    serverSelectionTimeoutMS: 8000,
    maxPoolSize: 10,
  });

  try {
    cache.conn = await cache.promise;
  } catch (error) {
    // Allow a retry on the next call instead of caching a failed promise.
    cache.promise = null;
    throw error;
  }
  return cache.conn;
}
