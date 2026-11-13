import "server-only";
import { connectToDatabase } from "@/lib/db/mongoose";
import type { SessionUser } from "@/lib/auth/types";
import { AuditLog } from "@/models/engagement";

/** Records an important administrator action. Never throws: a logging problem must not block the action. */
export async function recordAudit(
  actor: SessionUser,
  action: string,
  entity: string,
  entityId: string,
  summary = "",
): Promise<void> {
  try {
    await connectToDatabase();
    await AuditLog.create({ actor: actor.id, actorEmail: actor.email, action, entity, entityId, summary: summary.slice(0, 300) });
  } catch (error) {
    console.error("[audit] failed to record", action, error);
  }
}
