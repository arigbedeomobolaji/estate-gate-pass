import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export const maxDuration = 300;

type RowResult = { row: number; name: string; error: string };
type ValidRow = {
  rowNum: number;
  fullName: string;
  email: string;
  houseNumber: string;
  phone: string;
  userType: "PERSONNEL" | "CIVILIAN";
  serviceNumber: string | null;
  maritalStatus: "SINGLE" | "MARRIED" | "DIVORCED" | "WIDOWED" | null;
  numDependants: number | null;
  tempPassword: string;
};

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
    rows = XLSX.utils.sheet_to_json(ws, { defval: "" }) as Record<string, string>[];
  } else {
    return NextResponse.json(
      { error: "Only CSV or Excel (.xlsx/.xls) files are supported" },
      { status: 400 }
    );
  }

  if (rows.length === 0)
    return NextResponse.json({ error: "File is empty or has no data rows" }, { status: 400 });
  if (rows.length > 500)
    return NextResponse.json({ error: "Maximum 500 rows per import" }, { status: 400 });

  // ── Phase 1: validate all rows (no DB, no hashing) ──────────────────────────
  const validRows: ValidRow[] = [];
  const failed: RowResult[] = [];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const rowNum = i + 2;

    const fullName = String(r.fullName || r["Full Name"] || r.name || "").trim();
    const email = String(r.email || r.Email || "").trim().toLowerCase();
    const houseNumber = String(r.houseNumber || r["House Number"] || r.house || "").trim();
    const phone = String(r.phone || r.Phone || "").trim();
    const userType = String(r.userType || r["User Type"] || "PERSONNEL").trim().toUpperCase();
    const serviceNumber = String(r.serviceNumber || r["Service Number"] || "").trim() || null;
    const rawMarital = String(r.maritalStatus || r["Marital Status"] || "").trim().toUpperCase();
    const maritalStatus = (["SINGLE", "MARRIED", "DIVORCED", "WIDOWED"].includes(rawMarital)
      ? rawMarital
      : null) as "SINGLE" | "MARRIED" | "DIVORCED" | "WIDOWED" | null;
    const numDependants = parseInt(String(r.numDependants || r["No of Dependants"] || "")) || null;

    if (!fullName) {
      failed.push({ row: rowNum, name: `Row ${rowNum}`, error: "fullName is required" });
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
      failed.push({ row: rowNum, name: fullName, error: "houseNumber is required" });
      continue;
    }
    if (!["PERSONNEL", "CIVILIAN"].includes(userType)) {
      failed.push({ row: rowNum, name: fullName, error: `userType must be PERSONNEL or CIVILIAN, got "${userType}"` });
      continue;
    }
    if (userType === "PERSONNEL" && !serviceNumber) {
      failed.push({ row: rowNum, name: fullName, error: "serviceNumber is required for PERSONNEL" });
      continue;
    }

    validRows.push({
      rowNum,
      fullName,
      email,
      houseNumber,
      phone,
      userType: userType as "PERSONNEL" | "CIVILIAN",
      serviceNumber,
      maritalStatus,
      numDependants,
      tempPassword: serviceNumber ?? email.split("@")[0],
    });
  }

  if (validRows.length === 0) {
    return NextResponse.json({ created: 0, failed, credentials: [] });
  }

  const { prisma } = await import("@/lib/prisma");
  const bcrypt = (await import("bcryptjs")).default;

  // ── Phase 2: pre-check duplicates in 2 queries ───────────────────────────────
  const svcNos = validRows.map((r) => r.serviceNumber).filter(Boolean) as string[];
  const emails = validRows.map((r) => r.email).filter(Boolean);

  const [existingSvc, existingEmail] = await Promise.all([
    svcNos.length
      ? prisma.user.findMany({ where: { serviceNumber: { in: svcNos } }, select: { serviceNumber: true } })
      : Promise.resolve([]),
    emails.length
      ? prisma.user.findMany({ where: { email: { in: emails } }, select: { email: true } })
      : Promise.resolve([]),
  ]);

  const takenSvc = new Set(existingSvc.map((u) => u.serviceNumber!));
  const takenEmail = new Set(existingEmail.map((u) => u.email!));

  const cleanRows: ValidRow[] = [];
  for (const row of validRows) {
    if (row.serviceNumber && takenSvc.has(row.serviceNumber)) {
      failed.push({ row: row.rowNum, name: row.fullName, error: "Service number already exists" });
    } else if (row.email && takenEmail.has(row.email)) {
      failed.push({ row: row.rowNum, name: row.fullName, error: "Email already exists" });
    } else {
      cleanRows.push(row);
    }
  }

  if (cleanRows.length === 0) {
    return NextResponse.json({ created: 0, failed, credentials: [] });
  }

  // ── Phase 3: hash all passwords in parallel ───────────────────────────────────
  const hashes = await Promise.all(cleanRows.map((r) => bcrypt.hash(r.tempPassword, 6)));

  // ── Phase 4: insert all in one transaction ───────────────────────────────────
  await prisma.$transaction(
    cleanRows.map((row, i) =>
      prisma.user.create({
        data: {
          email: row.email || null,
          passwordHash: hashes[i],
          role: "RESIDENT",
          fullName: row.fullName,
          userType: row.userType,
          serviceNumber: row.serviceNumber,
          mustChangePassword: true,
          resident: {
            create: {
              houseNumber: row.houseNumber,
              phone: row.phone,
              maritalStatus: row.maritalStatus,
              numDependants: row.numDependants,
            },
          },
        },
      })
    ),
  );

  const credentials = cleanRows.map((row) => ({
    name: row.fullName,
    email: row.email,
    login: row.serviceNumber || row.email,
    tempPassword: row.tempPassword,
  }));

  await prisma.auditLog.create({
    data: {
      userId: u.id,
      action: "BULK_CREATE_USERS",
      targetType: "User",
      targetId: u.id,
      metadata: { count: cleanRows.length, skipped: failed.length },
    },
  });

  return NextResponse.json({ created: cleanRows.length, failed, credentials });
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
    return Object.fromEntries(headers.map((h, i) => [h, (vals[i] ?? "").trim()]));
  });
}

function splitCSVLine(line: string): string[] {
  const cols: string[] = [];
  let cur = "";
  let inQuote = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { inQuote = !inQuote; continue; }
    if (c === "," && !inQuote) { cols.push(cur); cur = ""; continue; }
    cur += c;
  }
  cols.push(cur);
  return cols;
}
