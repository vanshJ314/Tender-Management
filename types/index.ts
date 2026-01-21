// src/types/index.ts
export type Role = "ANALYST" | "DIRECTOR";

export type DirectorCode = "GB" | "MS" | "PA" | "SM";

export type GoNoGoStatus =
  | "GO"
  | "NO_GO"
  | "MAYBE"
  | "EVALUATE"
  | "BIDDING"
  | "SUBMITTED";

export type QualificationStatus = "QUALIFIED" | "QUALIFIED_JV" | "NOT_QUALIFIED";

export type Tender = {
  id: string;
  tenderPublishDate?: string | null;
  searchDate: string;
  submissionDeadline: string;
  companyName: string;
  tenderSubject: string;
  tenderNumber?: string | null;
  categories: string[];
  location?: string | null;
  searchBy?: { id: string; name: string } | null;
  allottedDirectorCode: DirectorCode;
  goNoGoStatus: GoNoGoStatus;
  qualificationStatus?: QualificationStatus | null;
  remarks1?: string | null;
  remarks2?: string | null;
  remarks3?: string | null;
  remarks4?: string | null;
  aiSummary?: string | null;
  createdAt: string;
  updatedAt: string;
  documents?: DocumentMeta[];
};

export type DocumentMeta = {
  id: string;
  fileName: string;
  fileUrl: string;
  uploadedById: string;
  uploadedAt: string;
};
