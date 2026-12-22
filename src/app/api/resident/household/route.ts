import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";

const schema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().min(7).max(20),
  relationship: z.enum(["SPOUSE", "CHILD", "SIBLING", "PARENT", "OTHER"]),
});

export async function GET() {
  const u = await getSession();
  if (!u || u.role !== "RESIDENT" || !u.resident) {
    return NextResponse.json({ error: "Residents only" }, { status: 403 });
  }
  const { prisma } = await import("@/lib/prisma");
  const members = await prisma.resident.findMany({
    where: { linkedByResidentId: u.resident.id },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          active: true,
          mustChangePassword: true,
          createdAt: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ members });
}

export async function POST(req: Request) {
  const u = await getSession();
  if (!u || u.role !== "RESIDENT" || !u.resident) {
    return NextResponse.json({ error: "Residents only" }, { status: 403 });
  }
  try {
    const input = schema.parse(await req.json());
    const { prisma } = await import("@/lib/prisma");
    const bcrypt = (await import("bcryptjs")).default;
    const existing = await prisma.resident.count({ where: { linkedByResidentId: u.resident.id } });
    if (existing >= 4)
      return NextResponse.json({ error: "Maximum of 4 household member accounts allowed" }, { status: 400 });

    const normalizedEmail =
      input.email && input.email.trim() ? input.email.toLowerCase() : null;

    // const tempPassword = crypto.randomBytes(5).toString('hex').toUpperCase();
    const tempPassword = input.phone ? input.phone : "ChangeMe123!";
    const passwordHash = await bcrypt.hash(tempPassword, 12);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        role: "RESIDENT",
        fullName: input.fullName,
        userType: "CIVILIAN",
        mustChangePassword: true,
        resident: {
          create: {
            houseNumber: u.resident.houseNumber,
            phone: input.phone,
            linkedByResidentId: u.resident.id,
          },
        },
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        active: true,
        mustChangePassword: true,
        createdAt: true,
        resident: {
          select: {
            id: true,
            houseNumber: true,
            phone: true,
            linkedByResidentId: true,
          },
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: u.id,
        action: "CREATE_HOUSEHOLD_MEMBER",
        targetType: "User",
        targetId: user.id,
        metadata: {
          createdForResident: u.resident.id,
          houseNumber: u.resident.houseNumber,
          relationship: input.relationship,
        },
      },
    });

    return NextResponse.json({ user, tempPassword }, { status: 201 });
  } catch (e: any) {
    if (e?.code === "P2002") {
      return NextResponse.json(
        { error: "That email address is already registered" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to create account" },
      { status: 400 }
    );
  }
}
