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

  const batches = await prisma.batch.findMany({
    where: { orgId },
    include: {
      _count: { select: { decisions: true } },
      decisions: { select: { priority: true, status: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const data = batches.map((batch) => {
    const pendingCount = batch.decisions.filter(
      (d) => d.status === "PENDING"
    ).length;
    const criticalCount = batch.decisions.filter(
      (d) => d.priority === "CRITICAL"
    ).length;

    return {
      id: batch.id,
      domain: batch.domain,
      windowStart: batch.windowStart,
      windowEnd: batch.windowEnd,
      status: batch.status,
      decisionCount: batch._count.decisions,
      pendingCount,
      criticalCount,
    };
  });

  return NextResponse.json({ data });
}
