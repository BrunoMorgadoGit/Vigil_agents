import { execSync } from "node:child_process";
import { afterAll, beforeAll, beforeEach, vi } from "vitest";

vi.mock("@/lib/auth/session", async () => {
  const actual = await vi.importActual<any>("@/lib/auth/session");
  return {
    ...actual,
    getSession: async () => {
      return {
        userId: "test-admin-id",
        email: "admin@vigil.ai",
        name: "Test Admin",
        role: "ADMIN"
      };
    }
  };
});

process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgresql://vigil:vigil@localhost:5434/vigil_agent_os?schema=test";
process.env.LLM_PROVIDER = "mock";
process.env.OPENAI_API_KEY = "";
process.env.ANTHROPIC_API_KEY = "";

import { prisma } from "@/lib/prisma";

async function resetDatabase() {
  await prisma.auditLog.deleteMany();
  await prisma.meeting.deleteMany();
  await prisma.agentDecision.deleteMany();
  await prisma.interaction.deleteMany();
  await prisma.leadEnrichment.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.event.deleteMany();
}

beforeAll(() => {
  execSync("npx prisma db push --force-reset --skip-generate", {
    stdio: "pipe",
    env: {
      ...process.env,
      DATABASE_URL: process.env.DATABASE_URL
    }
  });
});

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await resetDatabase();
  await prisma.$disconnect();
});
