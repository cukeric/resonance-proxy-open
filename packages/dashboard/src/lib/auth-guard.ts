import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export async function requireAuth() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  return session;
}

export async function requireRole(roles: string[]) {
  const session = await requireAuth();
  const role = (session.user as { role: string }).role;
  if (!roles.includes(role)) {
    redirect("/overview");
  }
  return session;
}
