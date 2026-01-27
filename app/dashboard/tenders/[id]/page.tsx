// src/app/dashboard/tenders/[id]/page.tsx

import { prisma } from "@/lib/prisma";
import { requireAuthServer } from "@/lib/authorize-server";
import TenderDetailTabs from "@/components/tender-detail-tabs";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function TenderDetailPage({ params }: PageProps) {
  await requireAuthServer();
  const { id } = await params;

  const tender = await prisma.tender.findUnique({
    where: { id },
    include: {
      documents: { orderBy: { uploadedAt: "desc" } },
    },
  });

  if (!tender) {
    return (
      <main className="max-w-6xl mx-auto p-6">
        <div className="bg-white p-6 rounded shadow">Tender not found</div>
      </main>
    );
  }

  const isArchived = !tender.isActive;

  return (
    <main className="max-w-6xl mx-auto p-6 space-y-4">
      {isArchived && (
        <div className="bg-yellow-50 border border-yellow-300 text-yellow-800 px-4 py-3 rounded">
          🔒 This tender is archived and is read-only.  
          Unarchive it to make changes.
        </div>
      )}

      <TenderDetailTabs tender={tender} readOnly={isArchived} />
    </main>
  );
}
