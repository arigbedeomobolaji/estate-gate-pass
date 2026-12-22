import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export const maxDuration = 300;

type RowResult = { row: number; name: string; error: string };

export async function POST(req: Request) {
  const u = await getSession();
  if (!u || u.role !== "ADMIN")
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file)
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const name = file.name.toLowerCase();

  let rows: Record<string, string>[] = [];

  if (name.endsWith(".csv")) {
    rows = parseCSV(buffer.toString("utf-8"));
  } else if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
    const XLSX = await import("xlsx");
    const wb = XLSX.read(buffer, { type: "buffer" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    rows = XLSX.utils.sheet_to_json(ws, { defval: "" }) as Record<
      string,
      string
    >[];
  } else {
    return NextResponse.json(
      { error: "Only CSV or Excel (.xlsx/.xls) files are supported" },
      { status: 400 }
    );
  }

  if (rows.length === 0)
    return NextResponse.json(
      { error: "File is empty or has no data rows" },
      { status: 400 }
    );
  if (rows.length > 500)
    return NextResponse.json(
      { error: "Maximum 500 rows per import" },
      { status: 400 }
    );

  const { prisma } = await import("@/lib/prisma");
  const bcrypt = (await import("bcryptjs")).default;

  const created: {
    name: string;
    email: string;
    login: string;
    tempPassword: string;
  }[] = [];
  const failed: RowResult[] = [];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const rowNum = i + 2; // 1-indexed + header row

    const fullName = String(
      r.fullName || r["Full Name"] || r.name || ""
    ).trim();
    const email = String(r.email || r.Email || "")
      .trim()
      .toLowerCase();
    const houseNumber = String(
      r.houseNumber || r["House Number"] || r.house || ""
    ).trim();
    const phone = String(r.phone || r.Phone || "").trim();
    const userType = String(r.userType || r["User Type"] || "PERSONNEL")
      .trim()
      .toUpperCase();
    const serviceNumber =
      String(r.serviceNumber || r["Service Number"] || "").trim() || null;
    const rawMarital = String(r.maritalStatus || r["Marital Status"] || "").trim().toUpperCase();
    const maritalStatus = ["SINGLE","MARRIED","DIVORCED","WIDOWED"].includes(rawMarital) ? rawMarital as "SINGLE"|"MARRIED"|"DIVORCED"|"WIDOWED" : null;
    const numDependants = parseInt(String(r.numDependants || r["No of Dependants"] || "")) || null;

    if (!fullName) {
      failed.push({
        row: rowNum,
        name: fullName || `Row ${rowNum}`,
        error: "fullName is required",
      });
      continue;
    }
    if (email && !email.includes("@")) {
      failed.push({ row: rowNum, name: fullName, error: "Invalid email format" });
      continue;
    }
    if (!email && userType === "CIVILIAN") {
      failed.push({ row: rowNum, name: fullName, error: "Email is required for CIVILIAN users" });
      continue;
    }
    if (!houseNumber) {
      failed.push({
        row: rowNum,
        name: fullName,
        error: "houseNumber is required",
      });
      continue;
    }
    // phone is optional — residents can add it themselves later
    if (!["PERSONNEL", "CIVILIAN"].includes(userType)) {
      failed.push({
        row: rowNum,
        name: fullName,
        error: `userType must be PERSONNEL or CIVILIAN, got "${userType}"`,
      });
      continue;
    }
    if (userType === "PERSONNEL" && !serviceNumber) {
      failed.push({
        row: rowNum,
        name: fullName,
        error: "serviceNumber is required for PERSONNEL",
      });
      continue;
    }

    const tempPassword = serviceNumber ? serviceNumber : email.split("@")[0];

    try {
      await prisma.user.create({
        data: {
          email: email || null,
          passwordHash: await bcrypt.hash(tempPassword, 8),
          role: "RESIDENT",
          fullName,
          userType: userType as "PERSONNEL" | "CIVILIAN",
          serviceNumber,
          mustChangePassword: true,
          resident: { create: { houseNumber, phone, maritalStatus, numDependants } },
        },
      });
      created.push({
        name: fullName,
        email,
        login: serviceNumber || email,
        tempPassword,
      });
    } catch (e: any) {
      const isUnique = e?.code === "P2002";
      const field = e?.meta?.target?.[0];
      failed.push({
        row: rowNum,
        name: fullName,
        error: isUnique
          ? `${
              field === "serviceNumber" ? "Service number" : "Email"
            } already exists`
          : "Database error  skipped",
      });
    }
  }

  if (created.length > 0) {
    await prisma.auditLog.create({
      data: {
        userId: u.id,
        action: "BULK_CREATE_USERS",
        targetType: "User",
        targetId: u.id,
        metadata: { count: created.length, skipped: failed.length },
      },
    });
  }

  return NextResponse.json({
    created: created.length,
    failed,
    credentials: created,
  });
}

function parseCSV(text: string): Record<string, string>[] {
  const lines = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .filter((l) => l.trim());
  if (lines.length < 2) return [];
  const headers = splitCSVLine(lines[0]).map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const vals = splitCSVLine(line);
    return Object.fromEntries(
      headers.map((h, i) => [h, (vals[i] ?? "").trim()])
    );
  });
}

function splitCSVLine(line: string): string[] {
  const cols: string[] = [];
  let cur = "";
  let inQuote = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      inQuote = !inQuote;
      continue;
    }
    if (c === "," && !inQuote) {
      cols.push(cur);
      cur = "";
      continue;
    }
    cur += c;
  }
  cols.push(cur);
  return cols;
}
