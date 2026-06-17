import { PrismaClient } from "@prisma/client";
import { PrismaClientInitializationError } from "@prisma/client/runtime/library";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"]
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export function isDatabaseConnectionError(error: unknown) {
  return (
    error instanceof PrismaClientInitializationError ||
    (error instanceof Error &&
      (error.message.includes("Can't reach database server") ||
        error.message.includes("ECONNREFUSED") ||
        error.message.includes("P1001")))
  );
}

export function getDatabaseErrorMessage(error: unknown) {
  if (isDatabaseConnectionError(error)) {
    return "Database connection failed. Check DATABASE_URL and confirm PostgreSQL is running.";
  }

  return error instanceof Error ? error.message : "Unexpected database error.";
}

export async function assertDatabaseConnection() {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    throw new Error(getDatabaseErrorMessage(error), { cause: error });
  }
}
