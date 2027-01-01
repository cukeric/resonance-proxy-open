import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@resonance-proxy/shared";

const reviewBodySchema = z.object({
  action: z.enum(["APPROVED", "REJECTED", "DEFERRED"]),
  note: z.string().max(500).optional(),
});

// Map review action to decision status
const ACTION_TO_STATUS: Record<string, string> = {
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  DEFERRED: "DEFERRED",
};

export async function POST(
  req: Request,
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
  const userId = session.user.id;
  const role = (session.user as { role: string }).role;

  // VIEWER cannot review decisions
  if (role === "VIEWER") {
    return NextResponse.json(
      {
        error: {
          code: "FORBIDDEN",
          message: "Viewers cannot review decisions",
        },
      },
      { status: 403 }
    );
  }

  const { id } = await params;

  // Validate request body
  let body: z.infer<typeof reviewBodySchema>;
  try {
    const raw = await req.json();
    body = reviewBodySchema.parse(raw);
  } catch {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body" } },
      { status: 400 }
    );
  }

  // Fetch the decision
  const decision = await prisma.decision.findUnique({
    where: { id },
  });

  if (!decision || decision.orgId !== orgId) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Decision not found" } },
      { status: 404 }
    );
  }

  // Check decision is still PENDING
  if (decision.status !== "PENDING") {
    return NextResponse.json(
      {
        error: {
          code: "CONFLICT",
          message: "Decision has already been reviewed",
        },
      },
      { status: 409 }
    );
  }

  const newStatus = ACTION_TO_STATUS[body.action];

  // Atomic transaction: optimistic lock update + review record + audit log
  // All three must succeed together to maintain data integrity.
  try {
    const review = await prisma.$transaction(async (tx) => {
      const updateResult = await tx.decision.updateMany({
        where: { id, version: decision.version },
        data: {
          status: newStatus,
          resolvedAt: new Date(),
          version: { increment: 1 },
        },
      });

      if (updateResult.count === 0) {
        throw new Error("OPTIMISTIC_LOCK_CONFLICT");
      }

      const [created] = await Promise.all([
        tx.review.create({
          data: {
            decisionId: id,
            userId: userId!,
            action: body.action,
            note: body.note ?? null,
          },
        }),
        tx.auditLog.create({
          data: {
            correlationId: decision.correlationId,
            eventType: "decision.reviewed",
            actor: userId!,
            details: JSON.stringify({
              decisionId: id,
              action: body.action,
              note: body.note ?? null,
              previousStatus: decision.status,
              newStatus,
            }),
          },
        }),
      ]);

      return created;
    });

    return NextResponse.json({ data: { review } });
  } catch (err) {
    if (err instanceof Error && err.message === "OPTIMISTIC_LOCK_CONFLICT") {
      return NextResponse.json(
        {
          error: {
            code: "CONFLICT",
            message:
              "Decision was modified by another reviewer — please refresh",
          },
        },
        { status: 409 },
      );
    }
    throw err;
  }
}
