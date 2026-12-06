import { NextResponse } from "next/server";
import { getGateOrGuardActor } from "@/lib/auth";
import { grantDemoEntry } from "@/lib/demo-store";
import { hashToken, validTimeWindow } from "@/lib/permit";
import { sendPushToUser } from "@/lib/push";

export async function POST(req: Request) {
  const actor = await getGateOrGuardActor();
  if (!actor) {
    return NextResponse.json({ error: "Guards only" }, { status: 403 });
  }
  const { permitId, token, gateId: reqGateId } = await req.json();

  if (process.env.DEMO_MODE === "true" && actor.type === "guard") {
    const { getSession } = await import("@/lib/auth");
    const u = await getSession();
    return NextResponse.json(grantDemoEntry(u!, permitId, reqGateId));
  }

  const { prisma } = await import("@/lib/prisma");
  const p = await prisma.permit.findFirst({
    where: {
      OR: [
        { id: permitId },
        { permitNumber: token },
        { qrTokenHash: token ? hashToken(token) : "__" },
      ],
    },
    include: { visit: true, resident: { include: { user: true } } },
  });

  if (!p)
    return NextResponse.json({ error: "Permit not found" }, { status: 404 });

  const code =
    p.status === "CANCELLED"
      ? "CANCELLED"
      : validTimeWindow(
          p.visitDate.toISOString().slice(0, 10),
          p.startTime,
          p.endTime,
          new Date(),
          p.visitEndDate?.toISOString().slice(0, 10)
        );

  // NOT_YET_VALID is allowed  guard has already seen the warning and chosen to override
  const allowedCode = code === "VALID" || code === "NOT_YET_VALID";
  if (!allowedCode || p.visit?.status !== "EXPECTED") {
    return NextResponse.json(
      { error: allowedCode ? "ALREADY_USED" : code },
      { status: 409 }
    );
  }

  const gate =
    actor.type === "gate"
      ? reqGateId || actor.gateId
      : reqGateId || actor.gateId;
  const gateRecord = gate
    ? await prisma.gate.findUnique({ where: { id: gate } })
    : null;

  const entryGuardId = actor.type === "guard" ? actor.guardId : null;

  const visit = await prisma.visit.update({
    where: { permitId: p.id },
    data: {
      status: "INSIDE",
      entryAt: new Date(),
      entryGateId: gate,
      entryGuardId,
    },
  });

  const notifTitle = "Visitor arrived";
  const notifBody = `Your visitor has arrived at ${
    gateRecord?.name ?? "the gate"
  }.`;

  await prisma.notification.create({
    data: {
      userId: p.resident.userId,
      type: "VISITOR_ARRIVAL",
      title: notifTitle,
      message: notifBody,
      metadata: { permitId: p.id, gateId: gate },
    },
  });

  // Fire-and-forget Web Push (non-blocking)
  sendPushToUser(prisma, p.resident.userId, {
    title: notifTitle,
    body: notifBody,
    tag: `visitor-arrival-${p.id}`,
    data: { url: `/resident/permits/${p.id}`, permitId: p.id },
  }).catch(() => {});

  await prisma.auditLog.create({
    data: {
      userId: actor.type === "guard" ? actor.userId : null,
      guardId: actor.type === "guard" ? actor.guardId : null,
      action: "GRANT_ENTRY",
      targetType: "Permit",
      targetId: p.id,
      gateId: gate,
    },
  });

  return NextResponse.json({ ok: true, visit });
}
