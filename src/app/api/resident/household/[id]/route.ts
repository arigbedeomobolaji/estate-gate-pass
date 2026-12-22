import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("activate") }),
  z.object({ action: z.literal("deactivate") }),
  z.object({
    action: z.literal("update"),
    fullName: z.string().min(2).max(120),
    email: z.string().email().optional().or(z.literal("")),
    phone: z.string().min(7).max(20),
  }),
  z.object({ action: z.literal("reset-credentials") }),
]);

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const u = await getSession();
  if (!u || u.role !== "RESIDENT" || !u.resident) {
    return NextResponse.json({ error: "Residents only" }, { status: 403 });
  }
  const { id } = await params;
  try {
    const body = schema.parse(await req.json());
    const { prisma } = await import("@/lib/prisma");

    const member = await prisma.resident.findUnique({
      where: { id },
      select: {
        id: true,
        linkedByResidentId: true,
        phone: true,
        user: {
          select: {
            id: true,
            active: true,
            email: true,
            mustChangePassword: true,
          },
        },
      },
    });
    if (!member || member.linkedByResidentId !== u.resident.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (body.action === "activate" || body.action === "deactivate") {
      const active = body.action === "activate";
      await prisma.user.update({
        where: { id: member.user.id },
        data: { active },
      });
      await prisma.auditLog.create({
        data: {
          userId: u.id,
          action: "DEACTIVATE_HOUSEHOLD_MEMBER",
          targetType: "User",
          targetId: member.user.id,
          metadata: { action: body.action, managedByResident: u.resident.id },
        },
      });
      return NextResponse.json({ active });
    }

    if (body.action === "update") {
      const normalizedEmail =
        body.email && body.email.trim() ? body.email.toLowerCase() : null;
      const updated = await prisma.$transaction(async (tx) => {
        const updatedUser = await tx.user.update({
          where: { id: member.user.id },
          data: { email: normalizedEmail, fullName: body.fullName },
          select: {
            id: true,
            fullName: true,
            email: true,
            active: true,
            mustChangePassword: true,
            createdAt: true,
          },
        });
        const updatedResident = await tx.resident.update({
          where: { id },
          data: { phone: body.phone },
          select: {
            id: true,
            houseNumber: true,
            linkedByResidentId: true,
            phone: true,
          },
        });
        return { user: updatedUser, resident: updatedResident };
      });
      return NextResponse.json(updated);
    }

    if (body.action === "reset-credentials") {
      const crypto = (await import("node:crypto")).default;
      const bcrypt = (await import("bcryptjs")).default;
      // const tempPassword = crypto.randomBytes(5).toString('hex').toUpperCase();
      const tempPassword = member.phone ? member.phone : "ChangeMe123!";
      const passwordHash = await bcrypt.hash(tempPassword, 12);
      await prisma.user.update({
        where: { id: member.user.id },
        data: { passwordHash, mustChangePassword: true },
      });
      const loginId = member.user.email ?? member.phone;
      const loginLabel = member.user.email ? "Email" : "Phone";
      return NextResponse.json({ tempPassword, loginId, loginLabel });
    }
  } catch (e: any) {
    if (e?.code === "P2002") {
      return NextResponse.json(
        { error: "That email address is already registered" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Action failed" },
      { status: 400 }
    );
  }
}
