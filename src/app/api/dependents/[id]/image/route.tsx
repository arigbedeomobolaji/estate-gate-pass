import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import QRCode from "qrcode";

export const runtime = "nodejs";

const REL_LABEL: Record<string, string> = {
  SPOUSE: "Spouse",
  CHILD: "Child",
  SIBLING: "Sibling",
  PARENT: "Parent",
  DOMESTIC_STAFF: "Domestic Staff",
  OTHER: "Other",
};

function fmt(d: Date | null) {
  if (!d) return "–";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function field(label: string, value: string, mono = false) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1 }}>
      <div style={{ fontSize: 9, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1.5, display: "flex" }}>
        {label}
      </div>
      <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", fontFamily: mono ? "monospace" : "sans-serif", display: "flex" }}>
        {value}
      </div>
    </div>
  );
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const u = await getSession();
  if (!u || !["RESIDENT", "ADMIN", "GUARD"].includes(u.role)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { id } = await params;
  const { prisma } = await import("@/lib/prisma");

  const dep = await prisma.dependent.findUnique({
    where: { id },
    include: { resident: { include: { user: true } } },
  });

  if (!dep) return new Response("Not found", { status: 404 });
  if (u.role === "RESIDENT" && dep.resident.userId !== u.id) {
    return new Response("Forbidden", { status: 403 });
  }

  const qrDataUrl = await QRCode.toDataURL(dep.passNumber, {
    margin: 1,
    width: 220,
    color: { dark: "#1e3659", light: "#ffffff" },
  });

  let photoDataUrl: string | null = null;
  if (dep.photoUrl) {
    try {
      const r = await fetch(dep.photoUrl);
      const buf = await r.arrayBuffer();
      const mime = r.headers.get("content-type") ?? "image/jpeg";
      photoDataUrl = `data:${mime};base64,${Buffer.from(buf).toString("base64")}`;
    } catch { /* skip */ }
  }

  const validPeriod = `${fmt(dep.startDate)} – ${fmt(dep.endDate)}`;

  return new ImageResponse(
    (
      <div style={{ width: 420, height: 580, background: "#ffffff", fontFamily: "sans-serif", display: "flex", flexDirection: "column", overflow: "hidden" }}>

        {/* Navy header */}
        <div style={{ background: "#1e3659", padding: "18px 22px", display: "flex", alignItems: "center", gap: 14 }}>
          {photoDataUrl ? (
            <img src={photoDataUrl} width={60} height={60} style={{ borderRadius: 10, objectFit: "cover", border: "2px solid rgba(255,255,255,0.25)", flexShrink: 0 }} />
          ) : (
            <div style={{ width: 60, height: 60, borderRadius: 10, background: "rgba(255,255,255,0.08)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, border: "1.5px dashed rgba(255,255,255,0.2)" }}>
              <div style={{ fontSize: 22, color: "rgba(255,255,255,0.25)", display: "flex" }}>?</div>
            </div>
          )}
          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            <div style={{ color: "rgba(255,255,255,0.45)", fontSize: 9, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", display: "flex" }}>
              NAF Base Access Control
            </div>
            <div style={{ color: "#ffffff", fontSize: 19, fontWeight: 800, letterSpacing: -0.3, lineHeight: 1.2, marginTop: 4, display: "flex" }}>
              {dep.fullName}
            </div>
            <div style={{ color: "rgba(255,255,255,0.55)", fontSize: 12, marginTop: 3, display: "flex" }}>
              {REL_LABEL[dep.relationship] ?? dep.relationship}
            </div>
          </div>
          <div style={{
            background: dep.status === "ACTIVE" ? "#16a34a" : dep.status === "PENDING" ? "#d97706" : "#dc2626",
            color: "#ffffff", fontSize: 10, fontWeight: 700,
            padding: "4px 10px", borderRadius: 999,
            letterSpacing: 0.5, textTransform: "uppercase",
            alignSelf: "flex-start", display: "flex",
          }}>
            {dep.status}
          </div>
        </div>

        {/* Fields */}
        <div style={{ flex: 1, padding: "20px 22px", display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", gap: 20 }}>
            {field("Resident", dep.resident.user.fullName)}
            {field("House / Quarters", dep.resident.houseNumber)}
          </div>
          <div style={{ display: "flex", gap: 20 }}>
            {field("Pass No.", dep.passNumber, true)}
            {field("Relationship", REL_LABEL[dep.relationship] ?? dep.relationship)}
          </div>
          <div style={{ display: "flex", gap: 20 }}>
            {field("Valid period", validPeriod)}
          </div>
        </div>

        {/* QR section */}
        <div style={{ background: "#f8fafc", borderTop: "1px solid #e2e8f0", padding: "20px 22px", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
          <img src={qrDataUrl} width={160} height={160} style={{ borderRadius: 10, padding: 6, background: "#ffffff" }} />
          <div style={{ fontSize: 11, fontWeight: 600, color: "#64748b", display: "flex" }}>Scan at gate entry</div>
          <div style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", fontFamily: "monospace", display: "flex" }}>{dep.passNumber}</div>
        </div>

      </div>
    ),
    { width: 420, height: 580 }
  );
}
