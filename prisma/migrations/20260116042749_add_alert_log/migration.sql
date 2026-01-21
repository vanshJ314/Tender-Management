-- CreateEnum
CREATE TYPE "NotificationMethod" AS ENUM ('EMAIL', 'SLACK');

-- CreateTable
CREATE TABLE "AlertLog" (
    "id" TEXT NOT NULL,
    "tenderId" TEXT NOT NULL,
    "directorId" TEXT NOT NULL,
    "method" "NotificationMethod" NOT NULL,
    "alertedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "daysToDeadline" INTEGER NOT NULL,

    CONSTRAINT "AlertLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AlertLog_tenderId_idx" ON "AlertLog"("tenderId");

-- CreateIndex
CREATE INDEX "AlertLog_directorId_idx" ON "AlertLog"("directorId");

-- CreateIndex
CREATE INDEX "AlertLog_alertedAt_idx" ON "AlertLog"("alertedAt");

-- AddForeignKey
ALTER TABLE "AlertLog" ADD CONSTRAINT "AlertLog_tenderId_fkey" FOREIGN KEY ("tenderId") REFERENCES "Tender"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlertLog" ADD CONSTRAINT "AlertLog_directorId_fkey" FOREIGN KEY ("directorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
