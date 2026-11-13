/**
 * Where content comes from:
 *  - "database": MONGODB_URI is set. The real thing.
 *  - "sample":   USE_SAMPLE_DATA=true in development only. Serves the
 *                placeholder content without a database so the design can be
 *                reviewed. Ignored in production so fake content can never go live.
 *  - "none":     no database configured. Pages show friendly empty states.
 */
export type DataMode = "database" | "sample" | "none";

export function dataMode(): DataMode {
  if (
    process.env.USE_SAMPLE_DATA === "true" &&
    process.env.NODE_ENV !== "production"
  ) {
    return "sample";
  }
  return process.env.MONGODB_URI ? "database" : "none";
}
