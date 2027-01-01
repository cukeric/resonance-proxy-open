import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@resonance-proxy/shared";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Not authenticated" } },
      { status: 401 }
    );
  }
  const orgId = (session.user as { orgId: string }).orgId;

  // Scope audit log to the authenticated user's org by filtering actors
  // that belong to the same organization (users + agents).
  const [orgUserIds, orgAgentIds] = await Promise.all([
    prisma.user.findMany({ where: { orgId }, select: { id: true } }),
    prisma.agent.findMany({ where: { orgId }, select: { id: true } }),
  ]);
  const orgActorIds = [
    ...orgUserIds.map((u) => u.id),
    ...orgAgentIds.map((a) => a.id),
    "system",
  ];

  const logs = await prisma.auditLog.findMany({
    where: { actor: { in: orgActorIds } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ data: logs });
}
