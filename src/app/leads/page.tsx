import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { LeadTable } from "@/components/dashboard/LeadTable";
import { PageHeader } from "@/components/layout/PageHeader";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function LeadsPage() {
  const leads = await prisma.lead.findMany({
    include: {
      enrichment: true,
      decisions: { orderBy: { createdAt: "desc" }, take: 1 }
    },
    orderBy: [{ leadScore: "desc" }, { noShowRisk: "desc" }, { createdAt: "desc" }]
  });

  return (
    <main className="page">
      <PageHeader
        title="Lista de Leads"
        description="Visão operacional para priorizar enriquecimento, confirmação, follow-up e reuniões."
        action={
          <Link className="button secondary" href="/dashboard">
            <BarChart3 size={16} /> Ver Dashboard
          </Link>
        }
      />
      <LeadTable leads={leads} />
    </main>
  );
}
