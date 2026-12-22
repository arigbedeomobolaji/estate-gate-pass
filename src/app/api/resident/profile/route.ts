import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";

const schema = z.object({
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
    const data: Record<string, unknown> = {};
    if (body.phone !== undefined) data.phone = body.phone;
    if (body.maritalStatus !== undefined) data.maritalStatus = body.maritalStatus;
    if (body.numDependants !== undefined) data.numDependants = body.numDependants;

    const resident = await prisma.resident.update({
      where: { id: u.resident.id },
      data,
      select: { id: true, phone: true, maritalStatus: true, numDependants: true },
    });
    return NextResponse.json({ resident });
  } catch (e: any) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Update failed" },
      { status: 400 }
    );
  }
}
