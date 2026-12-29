import type { Prisma } from '@prisma/client';

/** Who did what. Only ids, stages and statuses go in: never names, contact details or free text. */
export const log = (tx: Prisma.TransactionClient, staffId: string, action: string, entityType: string, entityId: string,
  newValues?: Prisma.InputJsonObject, oldValues?: Prisma.InputJsonObject) =>
  tx.activity.create({ data: { staffId, action, entityType, entityId, newValues, oldValues } });
