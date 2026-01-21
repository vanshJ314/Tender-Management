import { prisma } from "@/lib/prisma";
import { GoNoGoStatus } from "@prisma/client";

type TenderInput = {
  tenderPublishDate?: Date | null;
  searchDate?: Date;
  submissionDeadline?: Date;
  goNoGoStatus?: GoNoGoStatus;
  qualificationStatus?: string | null;
  tenderNumber?: string | null;
};

export async function validateTenderBusinessRules(
  tenderId: string | null,
  data: TenderInput
) {
  const existing = tenderId
    ? await prisma.tender.findUnique({ where: { id: tenderId } })
    : null;

  const publishDate =
    data.tenderPublishDate ?? existing?.tenderPublishDate ?? null;
  const searchDate = data.searchDate ?? existing?.searchDate;
  const submissionDeadline =
    data.submissionDeadline ?? existing?.submissionDeadline;
  const status = data.goNoGoStatus ?? existing?.goNoGoStatus;
  const qualification =
    data.qualificationStatus ?? existing?.qualificationStatus;
  const tenderNumber = data.tenderNumber ?? existing?.tenderNumber;

  // --------------------
  // DATE LOGIC
  // --------------------

  if (publishDate && searchDate && searchDate < publishDate) {
    throw new Error("Search date cannot be before publish date");
  }

  if (searchDate && submissionDeadline && submissionDeadline <= searchDate) {
    throw new Error("Submission deadline must be after search date");
  }

  // --------------------
  // WORKFLOW LOGIC
  // --------------------

  if (status === "BIDDING" && !qualification) {
    throw new Error("Qualification status is required for BIDDING");
  }

  if (status === "SUBMITTED" && !tenderNumber) {
    throw new Error("Tender number is required for SUBMITTED");
  }

  if (status === "EVALUATE" || status === "SUBMITTED") {
    if (!tenderId) {
      throw new Error("Documents are required before evaluation or submission");
    }

    const docs = await prisma.document.count({
      where: { tenderId },
    });

    if (docs === 0) {
      throw new Error("At least one document is required");
    }
  }

  // --------------------
  // STATUS VALIDITY
  // --------------------

  if (status === "GO" || status === "NO_GO") {
    // Director enforcement already handled at API layer
    return;
  }

  if (
    !["GO", "NO_GO", "MAYBE", "EVALUATE", "BIDDING", "SUBMITTED"].includes(status!)
  ) {
    throw new Error("Invalid tender status");
  }
}
