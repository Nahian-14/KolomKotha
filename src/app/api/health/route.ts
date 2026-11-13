import { NextResponse } from "next/server";
import {
  connectToDatabase,
  MissingDatabaseConfigError,
} from "@/lib/db/mongoose";

export const dynamic = "force-dynamic";

/**
 * GET /api/health
 * Reports whether the app is running and whether MongoDB is reachable.
 * Never returns the connection string or raw error details.
 */
export async function GET() {
  try {
    const conn = await connectToDatabase();
    await conn.connection.db?.admin().ping();
    return NextResponse.json({ status: "ok", database: "connected" });
  } catch (error) {
    if (error instanceof MissingDatabaseConfigError) {
      return NextResponse.json(
        { status: "ok", database: "not_configured" },
        { status: 200 },
      );
    }
    console.error("[health] database check failed", error);
    return NextResponse.json(
      { status: "degraded", database: "unreachable" },
      { status: 503 },
    );
  }
}
