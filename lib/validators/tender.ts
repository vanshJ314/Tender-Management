import { z } from "zod";
import {
  TenderCategory,
  GoNoGoStatus,
  QualificationStatus,
  DirectorCode,
} from "@prisma/client";

export const createTenderSchema = z.object({
  tenderPublishDate: z.string().optional(),
  searchDate: z.string(),
  submissionDeadline: z.string(),

  companyName: z.string().min(1),
  tenderSubject: z.string().min(1),
  tenderNumber: z.string().optional(),

  location: z.string().optional(),

  categories: z.array(z.nativeEnum(TenderCategory)).min(1),

  
  allottedDirectorCode: z.nativeEnum(DirectorCode).optional(),
  goNoGoStatus: z.nativeEnum(GoNoGoStatus).optional(),
  qualificationStatus: z.nativeEnum(QualificationStatus).optional(),

  remarks1: z.string().optional(),
  remarks2: z.string().optional(),
  remarks3: z.string().optional(),
  remarks4: z.string().optional(),
});

export const updateTenderSchema = createTenderSchema.partial();
