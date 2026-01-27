// src/lib/permissions.ts

import { Role } from "@prisma/client";

export type PermissionAction =
  | "TENDER_CREATE"
  | "TENDER_UPDATE"
  | "TENDER_EVALUATE"
  | "TENDER_ARCHIVE"
  | "TENDER_UNARCHIVE"
  | "TENDER_DELETE"
  | "TENDER_GO_NO_GO"
  | "DOCUMENT_UPLOAD"
  | "AI_EVALUATE";

type PermissionMatrix = {
  [key in PermissionAction]: Role[];
};

export const PERMISSIONS: PermissionMatrix = {
  TENDER_CREATE: ["ANALYST", "DIRECTOR"],
  TENDER_UPDATE: ["ANALYST", "DIRECTOR"],
  TENDER_EVALUATE: ["ANALYST", "DIRECTOR"],
  TENDER_ARCHIVE: ["ANALYST", "DIRECTOR"],   // Analyst allowed
  TENDER_UNARCHIVE: ["DIRECTOR"],            // Director only
  TENDER_DELETE: ["DIRECTOR"],               // Director only
  TENDER_GO_NO_GO: ["DIRECTOR"],              // Director only
  DOCUMENT_UPLOAD: ["ANALYST", "DIRECTOR"],
  AI_EVALUATE: ["ANALYST", "DIRECTOR"],
};

export function hasPermission(
  role: Role | undefined,
  action: PermissionAction
): boolean {
  if (!role) return false;
  return PERMISSIONS[action].includes(role);
}
