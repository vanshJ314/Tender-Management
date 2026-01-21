import { prisma } from "@/lib/prisma";

export async function logAudit(
  entity: string,
  entityId: string,
  action: string,
  oldData: any,
  newData: any,
  userId: string
) {
  await prisma.auditLog.create({
    data: {
      entity,
      entityId,
      action,
      oldData,
      newData,
      changedById: userId,
    },
  });
}
