import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export class AuditLogService {
  static async record(input: {
    actor: string;
    action: string;
    entityType: string;
    entityId: string;
    metadata?: Prisma.InputJsonValue;
  }) {
    return prisma.auditLog.create({
      data: {
        actor: input.actor,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        metadata: input.metadata
      }
    });
  }
}
