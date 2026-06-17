import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/rbac";
import { errorResponse, handleApiError } from "@/lib/errors/ApiError";
import { isDatabaseConnectionError, prisma } from "@/lib/prisma";
import { leadUpdateSchema } from "@/lib/validators/lead";
import { AuditLogService } from "@/services/AuditLogService";

type Params = { params: { id: string } };

export async function GET(_request: Request, { params }: Params) {
  try {
    await requirePermission("lead:read");

    const lead = await prisma.lead.findUnique({
      where: { id: params.id },
      include: {
        event: true,
        enrichment: true,
        interactions: { orderBy: { createdAt: "desc" } },
        decisions: { orderBy: { createdAt: "desc" } },
        meetings: { orderBy: { createdAt: "desc" } }
      }
    });

    if (!lead) {
      return errorResponse("Lead nao encontrado.", 404, "NOT_FOUND");
    }

    const logs = await prisma.auditLog.findMany({
      where: { entityType: "Lead", entityId: params.id },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json({ lead, logs });
  } catch (error) {
    return handleApiError(error, `/api/leads/${params.id}`, "GET");
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const session = await requirePermission("lead:update");

    const body = await request.json();
    const parsed = leadUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("Dados invalidos para atualizacao.", 400, "VALIDATION_ERROR");
    }

    const existingLead = await prisma.lead.findUnique({ where: { id: params.id } });
    if (!existingLead) {
      return errorResponse("Lead nao encontrado.", 404, "NOT_FOUND");
    }

    const lead = await prisma.lead.update({
      where: { id: params.id },
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone === "" ? null : parsed.data.phone,
        jobTitle: parsed.data.jobTitle,
        companyName: parsed.data.companyName,
        linkedinUrl: parsed.data.linkedinUrl === "" ? null : parsed.data.linkedinUrl,
        interestArea: parsed.data.interestArea
      }
    });

    await AuditLogService.record({
      actor: session.email,
      action: "lead.updated",
      entityType: "Lead",
      entityId: lead.id,
      metadata: { fields: Object.keys(parsed.data) }
    });

    return NextResponse.json({ lead });
  } catch (error) {
    return handleApiError(error, `/api/leads/${params.id}`, "PATCH");
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    const session = await requirePermission("lead:delete");

    const existingLead = await prisma.lead.findUnique({ where: { id: params.id } });
    if (!existingLead) {
      return errorResponse("Lead nao encontrado.", 404, "NOT_FOUND");
    }

    await prisma.lead.delete({ where: { id: params.id } });

    await AuditLogService.record({
      actor: session.email,
      action: "lead.deleted",
      entityType: "Lead",
      entityId: params.id
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    if (isDatabaseConnectionError(error)) {
      return errorResponse("Falha na conexao com o banco.", 503, "DATABASE_ERROR");
    }
    return handleApiError(error, `/api/leads/${params.id}`, "DELETE");
  }
}
