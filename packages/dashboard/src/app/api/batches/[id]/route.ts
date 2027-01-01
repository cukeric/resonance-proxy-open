import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@resonance-proxy/shared";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Not authenticated" } },
      { status: 401 }
    );
  }
  const orgId = (session.user as { orgId: string }).orgId;

  const { id } = await params;

  const batch = await prisma.batch.findUnique({
    where: { id },
    include: {
      decisions: {
        include: {
          agent: { select: { name: true, agentType: true } },
          reviews: {
            include: { user: { select: { name: true } } },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
      },
    },
  });

  if (!batch || batch.orgId !== orgId) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Batch not found" } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: batch });
}
