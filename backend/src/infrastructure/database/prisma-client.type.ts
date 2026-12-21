import { Prisma, PrismaClient } from "../../../generated/prisma/client.js";

export type PrismaExecutor = 
  | PrismaClient
  | Prisma.TransactionClient