// Pure date/permit logic  safe to import in both server and client components

export function validTimeWindow(
  date: string,
  start: string,
  end: string,
  now = new Date(),
  endDate?: string
): string {
  // Permit times are entered and interpreted in Nigeria time (WAT = UTC+1).
  // Vercel servers run UTC  using toISOString()/getHours() would be 1 h behind.
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  const today = `${get("year")}-${get("month")}-${get("day")}`;
  const m = parseInt(get("hour"), 10) * 60 + parseInt(get("minute"), 10);

  const rangeEnd = endDate || date;
  if (today < date) return "NOT_YET_VALID";
  if (today > rangeEnd) return "EXPIRED";

  const s = Number(start.slice(0, 2)) * 60 + Number(start.slice(3));
  const e = Number(end.slice(0, 2)) * 60 + Number(end.slice(3));

  // For multi-day permits, start-time only applies on the first day and
  // end-time only applies on the last day. Middle days are valid all day.
  const isFirstDay = today === date;
  const isLastDay = today === rangeEnd;
  if (isFirstDay && m < s) return "NOT_YET_VALID";
  if (isLastDay && m > e) return "EXPIRED";
  return "VALID";
}

/** Derives a single meaningful status from permit + visit state. */
export function permitDisplayStatus(
  permitStatus: string,
  visitStatus?: string | null
): string {
  if (permitStatus === "CANCELLED") return "CANCELLED";
  switch (visitStatus) {
    case "INSIDE":
      return "ACTIVE";
    case "EXITED":
      return "COMPLETED";
    case "DENIED":
      return "DENIED";
    default:
      return "EXPECTED";
  }
}

export function isOverstaying(
  visitDate: string,
  startTime: string,
  endTime: string,
  visitEndDate?: string | null,
  now = new Date()
): boolean {
  return (
    validTimeWindow(
      visitDate,
      startTime,
      endTime,
      now,
      visitEndDate ?? undefined
    ) === "EXPIRED"
  );
}

export function calcPermitCategory(
  visitDate: string,
  visitEndDate: string | null,
  maxFreeDays: number,
  chargePerDay: number
): { days: number; category: "STANDARD" | "EXTENDED"; chargeAmount: number } {
  const start = new Date(visitDate);
  const end = visitEndDate ? new Date(visitEndDate) : new Date(visitDate);
  const days =
    Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  if (days <= maxFreeDays)
    return { days, category: "STANDARD", chargeAmount: 0 };
  const excessDays = days - maxFreeDays;
  return {
    days,
    category: "EXTENDED",
    chargeAmount: excessDays * chargePerDay,
  };
}
