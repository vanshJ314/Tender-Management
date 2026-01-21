-- DropForeignKey
ALTER TABLE "Tender" DROP CONSTRAINT "Tender_allottedDirectorCode_fkey";

-- AlterTable
ALTER TABLE "Tender" ALTER COLUMN "goNoGoStatus" DROP NOT NULL,
ALTER COLUMN "allottedDirectorCode" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "Tender" ADD CONSTRAINT "Tender_allottedDirectorCode_fkey" FOREIGN KEY ("allottedDirectorCode") REFERENCES "User"("directorCode") ON DELETE SET NULL ON UPDATE CASCADE;
