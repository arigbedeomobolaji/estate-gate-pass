import { NextResponse } from "next/server";
import { getGateOrGuardActor } from "@/lib/auth";

export const revalidate = 0;

export async function GET() {
  const actor = await getGateOrGuardActor();
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { prisma } = await import("@/lib/prisma");

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);
  const todayDate = new Date(todayStr);
  const tomorrowDate = new Date(tomorrowStr);

  const permits = await prisma.permit.findMany({
    where: {
      status: "APPROVED",
      OR: [
        // permits starting today or tomorrow
        { visitDate: { gte: todayDate, lte: tomorrowDate } },
        // multi-day permits that started before today and end today or later
        { visitDate: { lt: todayDate }, visitEndDate: { gte: todayDate } },
      ],
    },
    select: {
      id: true,
      permitNumber: true,
      visitDate: true,
      visitEndDate: true,
      startTime: true,
      endTime: true,
      status: true,
      purpose: true,
      vehicleRegistration: true,
      vehicleType: true,
      visitorPhotoUrl: true,
      visitor: { select: { fullName: true, phone: true } },
      resident: {
        select: { houseNumber: true, user: { select: { fullName: true } } },
      },
      visit: { select: { status: true, entryAt: true, exitAt: true } },
    },
    orderBy: { visitDate: "asc" },
    take: 500,
  });

  const cachedAt = Date.now();
  return NextResponse.json({
    permits: permits.map((p) => ({
      token: p.permitNumber,
      permitId: p.id,
      visitDate: p.visitDate.toISOString().slice(0, 10),
      visitEndDate: p.visitEndDate?.toISOString().slice(0, 10) ?? null,
      startTime: p.startTime,
      endTime: p.endTime,
      permitStatus: p.status,
      purpose: p.purpose,
      vehicleRegistration: p.vehicleRegistration ?? null,
      vehicleType: p.vehicleType ?? null,
      visitorPhotoUrl: p.visitorPhotoUrl ?? null,
      visitor: { fullName: p.visitor.fullName, phone: p.visitor.phone },
      resident: {
        fullName: p.resident.user.fullName,
        houseNumber: p.resident.houseNumber,
      },
      visitStatus: p.visit?.status ?? null,
      entryAt: p.visit?.entryAt?.toISOString() ?? null,
      exitAt: p.visit?.exitAt?.toISOString() ?? null,
      cachedAt,
    })),
  });
}
