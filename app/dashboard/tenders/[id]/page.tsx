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

  return <TenderDetailTabs tender={tender} />;
}
