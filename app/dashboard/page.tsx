// src/app/dashboard/page.tsx
import React from "react";
import KpiCard from "@/components/kpi-card";
import ProgressBar from "@/components/progress-bar";
import StatusBadge from "@/components/status-badge";
import { prisma } from "@/lib/prisma";
import { requireAuthServer } from "@/lib/authorize-server";

export const metadata = {
  title: "Dashboard",
};

async function getDashboardData() {
  await requireAuthServer();

  const now = new Date();
  const in7Days = new Date();
  in7Days.setDate(in7Days.getDate() + 7);

  const [totalTenders, submittedCount, inProgressCount, urgentTenders, statusCounts, directorCounts, recentTenders] =
    await Promise.all([
      prisma.tender.count({ where: { isActive: true } }),

      prisma.tender.count({
        where: { goNoGoStatus: "SUBMITTED", isActive: true },
      }),

      prisma.tender.count({
        where: {
          goNoGoStatus: { in: ["GO", "MAYBE", "EVALUATE", "BIDDING"] },
          isActive: true,
        },
      }),

      prisma.tender.findMany({
        where: {
          submissionDeadline: { gte: now, lte: in7Days },
          goNoGoStatus: { not: "SUBMITTED" },
          isActive: true,
        },

        orderBy: { submissionDeadline: "asc" },
        take: 5,
        select: {
          id: true,
          companyName: true,
          tenderSubject: true,
          submissionDeadline: true,
        },
      }),
      prisma.tender.groupBy({
        by: ["goNoGoStatus"],
        where: { isActive: true },
        _count: { id: true },
      }),

      prisma.tender.groupBy({
        by: ["allottedDirectorCode"],
        where: {
          isActive: true,
          allottedDirectorCode: { not: null },
        },
        _count: { id: true },
      }),


      prisma.tender.findMany({
        where: { isActive: true },
        orderBy: { updatedAt: "desc" },
        take: 5,

        select: {
          id: true,
          companyName: true,
          tenderSubject: true,
          goNoGoStatus: true,
        },
      }),
    ]);

  return {
    totalTenders,
    submittedCount,
    inProgressCount,
    urgentTenders,
    statusCounts,
    directorCounts,
    recentTenders,
  };
}

export default async function DashboardPage() {
  const {
    totalTenders,
    submittedCount,
    inProgressCount,
    urgentTenders,
    statusCounts,
    directorCounts,
    recentTenders,
  } = await getDashboardData();

  const statusMap: Record<string, number> = {};
  statusCounts.forEach((s) => {
    statusMap[s.goNoGoStatus] = s._count.id;
  });

  const directorMap: Record<string, number> = {};
  directorCounts.forEach((d) => {
    directorMap[d.allottedDirectorCode || "N/A"] = d._count.id;
  });

  const max = Math.max(1, ...Object.values(statusMap), ...Object.values(directorMap));

  return (
    <div className="min-h-screen bg-gray-50">

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-gray-500">Tender management overview</p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard title="Total Tenders" value={totalTenders} subtitle="+ this month" />
          <KpiCard title="Urgent Deadlines" value={urgentTenders.length} subtitle="Due within 7 days" />
          <KpiCard title="Submitted" value={submittedCount} subtitle="Completed submissions" />
          <KpiCard title="In Progress" value={inProgressCount} subtitle="Active tenders" />
        </div>

        {/* Status + Director */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Status Distribution */}
          <div className="bg-white rounded-lg shadow-sm p-5">
            <h2 className="text-lg font-medium mb-4">Status Distribution</h2>
            <div className="space-y-3">
              <ProgressBar label="GO" value={statusMap.GO || 0} max={max} color="bg-green-400" pillColor="bg-green-100 text-green-700" />
              <ProgressBar label="NO-GO" value={statusMap.NO_GO || 0} max={max} color="bg-red-400" pillColor="bg-red-100 text-red-700" />
              <ProgressBar label="MAYBE" value={statusMap.MAYBE || 0} max={max} color="bg-yellow-400" pillColor="bg-yellow-100 text-yellow-700" />
              <ProgressBar label="EVALUATE" value={statusMap.EVALUATE || 0} max={max} color="bg-blue-500" pillColor="bg-blue-100 text-blue-700" />
              <ProgressBar label="BIDDING" value={statusMap.BIDDING || 0} max={max} color="bg-purple-400" pillColor="bg-purple-100 text-purple-700" />
              <ProgressBar label="SUBMITTED" value={statusMap.SUBMITTED || 0} max={max} color="bg-emerald-400" pillColor="bg-emerald-100 text-emerald-700" />
            </div>
          </div>

          {/* Director Allocation */}
          <div className="bg-white rounded-lg shadow-sm p-5">
            <h2 className="text-lg font-medium mb-4">Director Allocation</h2>
            <div className="space-y-3">
              <ProgressBar label="GB" value={directorMap.GB || 0} max={max} color="bg-indigo-400" pillColor="bg-indigo-100 text-indigo-700" />
              <ProgressBar label="MS" value={directorMap.MS || 0} max={max} color="bg-cyan-400" pillColor="bg-cyan-100 text-cyan-700" />
              <ProgressBar label="PA" value={directorMap.PA || 0} max={max} color="bg-orange-400" pillColor="bg-orange-100 text-orange-700" />
              <ProgressBar label="SM" value={directorMap.SM || 0} max={max} color="bg-pink-400" pillColor="bg-pink-100 text-pink-700" />
            </div>
          </div>
        </div>

        {/* Bottom panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Urgent Deadlines */}
          <div className="bg-white rounded-lg shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium">Urgent Deadlines</h3>
              <a href="/dashboard/tenders" className="text-sm text-gray-500 hover:underline">
                View All →
              </a>
            </div>

            <div className="divide-y">
              {urgentTenders.length === 0 && (
                <div className="py-4 text-sm text-gray-500">No urgent deadlines</div>
              )}

              {urgentTenders.map((t) => {
                const daysLeft = Math.ceil(
                  (new Date(t.submissionDeadline).getTime() - Date.now()) /
                    (1000 * 60 * 60 * 24)
                );

                return (
                  <div key={t.id} className="py-3 flex items-center justify-between">
                    <div>
                      <div className="font-medium">{t.companyName}</div>
                      <div className="text-sm text-gray-500">{t.tenderSubject}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold">{daysLeft}d left</div>
                      <div className="text-xs text-gray-400">
                        {new Date(t.submissionDeadline).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-white rounded-lg shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium">Recent Activity</h3>
              <a href="/dashboard/audit" className="text-sm text-gray-500 hover:underline">
                View All →
              </a>
            </div>

            <div className="divide-y">
              {recentTenders.map((t) => (
                <div key={t.id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium">{t.companyName}</div>
                    <div className="text-sm text-gray-500">{t.tenderSubject}</div>
                  </div>
                  <StatusBadge status={t.goNoGoStatus} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
