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

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [pending, autoApprovedToday, escalatedToday, totalToday, recentActivity] =
    await Promise.all([
      prisma.decision.count({
        where: { orgId, status: "PENDING" },
      }),
      prisma.decision.count({
        where: {
          orgId,
          status: "AUTO_APPROVED",
          createdAt: { gte: today },
        },
      }),
      prisma.decision.count({
        where: {
          orgId,
          action: "ESCALATE",
          createdAt: { gte: today },
        },
      }),
      prisma.decision.count({
        where: {
          orgId,
          createdAt: { gte: today },
        },
      }),
      // Scope recent activity to org actors
      prisma.user
        .findMany({ where: { orgId }, select: { id: true } })
        .then(async (users) => {
          const agentIds = await prisma.agent.findMany({
            where: { orgId },
            select: { id: true },
          });
          const actorIds = [
            ...users.map((u) => u.id),
            ...agentIds.map((a) => a.id),
            "system",
          ];
          return prisma.auditLog.findMany({
            where: { actor: { in: actorIds } },
            orderBy: { createdAt: "desc" },
            take: 20,
          });
        }),
    ]);

  return NextResponse.json({
    data: {
      pending,
      autoApprovedToday,
      escalatedToday,
      totalToday,
      recentActivity,
    },
  });
}
