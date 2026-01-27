import { prisma } from "@/lib/prisma";

export async function logAudit(
  entity: string,
  entityId: string,
  action: string,
  oldData: any,
  newData: any,
  userId: string,

  tenderId?: string   // ✅ add this
) {
  try {
    const safeOld = oldData ? JSON.parse(JSON.stringify(oldData)) : null;
    const safeNew = newData ? JSON.parse(JSON.stringify(newData)) : null;

    await prisma.auditLog.create({
      data: {
        entity,
        entityId,
        action,
        oldData: safeOld,
        newData: safeNew,
        changedById: userId,
        tenderId: tenderId ?? null,
      },
    });
  } catch (err) {
    // IMPORTANT: do not rethrow — log and move on.
    console.error("logAudit error (non-fatal):", err);
  }
}