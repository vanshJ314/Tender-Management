-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ANALYST', 'DIRECTOR');

-- CreateEnum
CREATE TYPE "DirectorCode" AS ENUM ('GB', 'MS', 'PA', 'SM');

-- CreateEnum
CREATE TYPE "GoNoGoStatus" AS ENUM ('GO', 'NO_GO', 'MAYBE', 'EVALUATE', 'BIDDING', 'SUBMITTED');

-- CreateEnum
CREATE TYPE "QualificationStatus" AS ENUM ('QUALIFIED', 'QUALIFIED_JV', 'NOT_QUALIFIED');

-- CreateEnum
CREATE TYPE "TenderCategory" AS ENUM ('PORT', 'OIL_GAS', 'SHIPYARD', 'MARITIME_BOARD', 'EPC', 'RESEARCH_OCEAN_TECH', 'SHIPPING_COMPANY', 'GOVT_DEFENCE', 'INSURANCE');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "directorCode" "DirectorCode",
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tender" (
    "id" TEXT NOT NULL,
    "tenderPublishDate" TIMESTAMP(3),
    "searchDate" TIMESTAMP(3) NOT NULL,
    "submissionDeadline" TIMESTAMP(3) NOT NULL,
    "companyName" TEXT NOT NULL,
    "tenderSubject" TEXT NOT NULL,
    "tenderNumber" TEXT,
    "location" TEXT,
    "categories" "TenderCategory"[],
    "goNoGoStatus" "GoNoGoStatus" NOT NULL,
    "qualificationStatus" "QualificationStatus",
    "searchById" TEXT NOT NULL,
    "remarks1" TEXT,
    "remarks2" TEXT,
    "remarks3" TEXT,
    "remarks4" TEXT,
    "aiSummary" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "allottedDirectorCode" "DirectorCode" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "archivedAt" TIMESTAMP(3),
    "archivedById" TEXT,

    CONSTRAINT "Tender_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Document" (
    "id" TEXT NOT NULL,
    "tenderId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "oldData" JSONB,
    "newData" JSONB,
    "changedById" TEXT NOT NULL,
    "tenderId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_directorCode_key" ON "User"("directorCode");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_directorCode_idx" ON "User"("directorCode");

-- CreateIndex
CREATE INDEX "Tender_searchDate_idx" ON "Tender"("searchDate");

-- CreateIndex
CREATE INDEX "Tender_submissionDeadline_idx" ON "Tender"("submissionDeadline");

-- CreateIndex
CREATE INDEX "Tender_companyName_idx" ON "Tender"("companyName");

-- CreateIndex
CREATE INDEX "Tender_goNoGoStatus_idx" ON "Tender"("goNoGoStatus");

-- CreateIndex
CREATE INDEX "Tender_allottedDirectorCode_idx" ON "Tender"("allottedDirectorCode");

-- CreateIndex
CREATE INDEX "Tender_isActive_idx" ON "Tender"("isActive");

-- CreateIndex
CREATE INDEX "Document_tenderId_idx" ON "Document"("tenderId");

-- CreateIndex
CREATE INDEX "AuditLog_entity_entityId_idx" ON "AuditLog"("entity", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_changedById_idx" ON "AuditLog"("changedById");

-- AddForeignKey
ALTER TABLE "Tender" ADD CONSTRAINT "Tender_searchById_fkey" FOREIGN KEY ("searchById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tender" ADD CONSTRAINT "Tender_allottedDirectorCode_fkey" FOREIGN KEY ("allottedDirectorCode") REFERENCES "User"("directorCode") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tender" ADD CONSTRAINT "Tender_archivedById_fkey" FOREIGN KEY ("archivedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_tenderId_fkey" FOREIGN KEY ("tenderId") REFERENCES "Tender"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_tenderId_fkey" FOREIGN KEY ("tenderId") REFERENCES "Tender"("id") ON DELETE SET NULL ON UPDATE CASCADE;
