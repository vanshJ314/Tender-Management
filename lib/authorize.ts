import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

/**
 * Require authenticated user
 */
export async function requireAuth() {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    throw new Error("Unauthorized");
  }

  return session.user;
}

/**
 * Require Director role
 */
export async function requireDirector() {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    throw new Error("Unauthorized");
  }

  if (session.user.role !== "DIRECTOR") {
    throw new Error("Forbidden: Director access only");
  }

  return session.user;
}
