import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";

const schema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  email: z.string().email().optional().or(z.literal("")).optional(),
  phone: z.string().max(20).optional(),
  maritalStatus: z.enum(["SINGLE", "MARRIED", "DIVORCED", "WIDOWED"]).nullable().optional(),
  numDependants: z.number().int().min(0).max(99).nullable().optional(),
});

export async function PATCH(req: Request) {
  const u = await getSession();
  if (!u || u.role !== "RESIDENT" || !u.resident)
    return NextResponse.json({ error: "Residents only" }, { status: 403 });

  try {
    const body = schema.parse(await req.json());
    const { prisma } = await import("@/lib/prisma");

    const userUpdate: Record<string, unknown> = {};
    if (body.fullName) userUpdate.fullName = body.fullName;
    if (body.email !== undefined) userUpdate.email = body.email || null;

    const residentUpdate: Record<string, unknown> = {};
    if (body.phone !== undefined) residentUpdate.phone = body.phone;
    if (body.maritalStatus !== undefined) residentUpdate.maritalStatus = body.maritalStatus;
    if (body.numDependants !== undefined) residentUpdate.numDependants = body.numDependants;

    const [user, resident] = await Promise.all([
      Object.keys(userUpdate).length
        ? prisma.user.update({ where: { id: u.id }, data: userUpdate, select: { id: true, fullName: true, email: true } })
        : prisma.user.findUnique({ where: { id: u.id }, select: { id: true, fullName: true, email: true } }),
      Object.keys(residentUpdate).length
        ? prisma.resident.update({ where: { id: u.resident.id }, data: residentUpdate, select: { id: true, phone: true, maritalStatus: true, numDependants: true } })
        : prisma.resident.findUnique({ where: { id: u.resident.id }, select: { id: true, phone: true, maritalStatus: true, numDependants: true } }),
    ]);
    return NextResponse.json({ user, resident });
  } catch (e: any) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Update failed" },
      { status: 400 }
    );
  }
}
