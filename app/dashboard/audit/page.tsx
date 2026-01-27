// src/app/dashboard/audit/page.tsx
import { prisma } from "@/lib/prisma";
import { requireAuthServer } from "@/lib/authorize-server";

export const metadata = {
  title: "Audit Log",
};

export default async function AuditPage() {
  await requireAuthServer();

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      changedBy: {
        select: { name: true, email: true },
      },
      tender: {
        select: { companyName: true, tenderNumber: true },
      },
    },
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold">Audit Log</h1>
        <p className="text-sm text-gray-500">System activity and tender changes</p>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="min-w-full table-auto">
          <thead className="bg-gray-50 text-xs uppercase text-gray-600 sticky top-0">
            <tr>
              <th className="px-4 py-3 text-left">Time</th>
              <th className="px-4 py-3 text-left">User</th>
              <th className="px-4 py-3 text-left">Action</th>
              <th className="px-4 py-3 text-left">Tender</th>
              <th className="px-4 py-3 text-left">Tender Number</th>
            </tr>
          </thead>

          <tbody className="text-sm divide-y">
            {logs.map((log) => {
              // Prefer joined tender; for deleted/old records fallback to oldData snapshot (support camelCase and snake_case)
              const companyName =
                log.tender?.companyName ??
                (log.oldData && (log.oldData.companyName ?? log.oldData.company_name)) ??
                "-";

              const tenderNumber =
                log.tender?.tenderNumber ??
                (log.oldData && (log.oldData.tenderNumber ?? log.oldData.tender_number)) ??
                "-";

              return (
                <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 whitespace-nowrap text-gray-600">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>

                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-800">
                      {log.changedBy?.name || "System"}
                    </div>
                    <div className="text-xs text-gray-500">{log.changedBy?.email || ""}</div>
                  </td>

                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold
                        ${
                          log.action === "CREATE"
                            ? "bg-emerald-100 text-emerald-700"
                            : log.action === "UPDATE"
                            ? "bg-blue-100 text-blue-700"
                            : log.action === "ARCHIVE"
                            ? "bg-yellow-100 text-yellow-700"
                            : log.action === "UNARCHIVE"
                            ? "bg-indigo-100 text-indigo-700"
                            : log.action === "DELETE"
                            ? "bg-red-100 text-red-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                    >
                      {log.action}
                    </span>
                  </td>

                  <td className="px-4 py-3 font-medium text-gray-800">{companyName}</td>

                  <td className="px-4 py-3 font-mono text-xs text-gray-600">{tenderNumber}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {logs.length === 0 && (
          <div className="p-6 text-sm text-gray-500 text-center">No audit records yet</div>
        )}
      </div>
    </div>
  );
}
