// src/lib/authorize-action.ts

import { hasPermission, PermissionAction } from "./permissions";
import { requireAuth } from "./authorize";

export async function requirePermission(action: PermissionAction) {
  const user = await requireAuth();

  if (!hasPermission(user.role, action)) {
    throw new Error("Forbidden: Insufficient permissions");
  }

  return user;
}
